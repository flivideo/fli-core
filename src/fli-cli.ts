import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PRINCIPAL_HEADER, principalKind } from './capability.js';
import { readControlFile, type ControlFile, type ControlFileRead } from './control-file.js';
import { errorMessage } from './fs-utils.js';
import { MCP_STOP_ON_WORD, MCP_STOP_PERSON_ONLY } from './mcp-server.js';
import { callHeaders, newTraceId, RUN_ID } from './wire.js';

/**
 * `fli`: one command line for every Fli app. `fli <app> <family> <verb> --key value` calls a verb on a running app's
 * door; `fli apps` says which apps are running; `fli <app> help` prints the app's verbs.
 *
 * Nothing here knows an app or a verb. The app list is the control files the apps already publish
 * (`~/Library/Application Support/<app>/control.json`), and every verb name, flag, type and help line is read from the
 * running app's own manifest at the moment of the call (`rpc.discover`, or the `openrpc.json` served beside the door).
 * A call is one JSON-RPC `POST` to the route the manifest names, under the caller's principal, so the app's seam keeps
 * its fences and records the call: this is the same door FliCast's, FliEdit's and the MCP adapter's calls go through.
 */

/** Exit codes. */
export const FLI_EXIT = { ok: 0, appError: 1, usage: 2, notRunning: 3 } as const;

/** The routes tried, in order, before the manifest has said where the door is. */
export const FLI_RPC_ROUTES = ['/api/rpc', '/v1/rpc'] as const;
export const FLI_DEFAULT_PRINCIPAL = 'cli';
export const FLI_CALL_TIMEOUT_MS = 120_000;
const DISCOVER_TIMEOUT_MS = 10_000;

export type FliOptions = {
  /** Default `process.env`. Reads HOME, FLI_PRINCIPAL, FLI_RUN, FLI_APPS_ROOT, FLI_TIMEOUT_MS and `<APP>_HOME`. */
  env?: Readonly<Record<string, string | undefined>>;
  out?: (line: string) => void;
  err?: (line: string) => void;
  fetch?: typeof fetch;
};

const USAGE = `usage: fli apps [--json]                         which Fli apps are running (from their control files)
       fli <app> help [family [verb]] [--json]   the app's verbs, read from the running app
       fli <app> <family> <verb> [--key value …] [--json]
       fli <app> <family> <verb> --json '{…}'     the whole input as JSON (flags given too win)

<app> is the control-file name (flicut) or the same without "fli" (cut). Flags are the verb's parameters, in kebab or
camel case; a repeated flag is a list; --no-<flag> is false.
Options: --as agent:<name> (or FLI_PRINCIPAL; default cli) · --read-only (refuse any verb that writes) ·
         --control <control.json> · --json (print the answer as JSON)
Exit: 0 ok · 1 the app refused or failed · 2 usage · 3 the app is not running.
Environment: FLI_APPS_ROOT (where control files are; default ~/Library/Application Support), <APP>_HOME (one app's
folder, as the apps themselves read it), FLI_TIMEOUT_MS, FLI_RUN (one job's run number, sent with every request so
its calls can be read back together; letters, digits, _ : . - and at most 80).`;

// ── argv ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type FlagValue = string | true | (string | true)[];
export type ParsedArgs = { words: string[]; flags: Map<string, FlagValue>; jsonInput?: string };

/** The options `fli` itself reads; every other flag is the verb's. */
const OWN_FLAGS = new Set(['as', 'json', 'control', 'read-only', 'help']);

/**
 * `--k v`, `--k=v`, bare `--k` (true). A repeated flag becomes a list. `--json` followed by an argument that starts
 * `{` takes it as the whole input; bare, it asks for JSON output. A word after `--` is a word, even one starting `--`.
 */
export function parseFliArgs(argv: readonly string[]): ParsedArgs {
  const words: string[] = [];
  const flags = new Map<string, FlagValue>();
  let jsonInput: string | undefined;
  const put = (key: string, value: string | true): void => {
    const had = flags.get(key);
    flags.set(key, had === undefined ? value : [...(Array.isArray(had) ? had : [had]), value]);
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] as string;
    if (arg === '--') {
      words.push(...argv.slice(i + 1));
      break;
    }
    if (!arg.startsWith('--') || arg === '--') {
      words.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const key = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
    const next = argv[i + 1];
    if (key === 'json') {
      const inline = eq === -1 ? undefined : arg.slice(eq + 1);
      if (inline !== undefined && inline.trim().startsWith('{')) jsonInput = inline;
      else if (inline === undefined && next !== undefined && next.trim().startsWith('{')) {
        jsonInput = next;
        i++;
      }
      put('json', true);
      continue;
    }
    if (eq !== -1) put(key, arg.slice(eq + 1));
    else if (next !== undefined && !next.startsWith('--')) {
      put(key, next);
      i++;
    } else put(key, true);
  }
  return jsonInput === undefined ? { words, flags } : { words, flags, jsonInput };
}

const camel = (s: string): string => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const kebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
/** Verb words compare without case or dashes: `slice set-speed` finds `slice.setSpeed`. */
const loose = (s: string): string => s.toLowerCase().replace(/-/g, '');

// ── the manifest ─────────────────────────────────────────────────────────────────────────────────────────────────────

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export type FliParam = { name: string; required: boolean; schema: Json; description?: string };
export type FliMethod = {
  name: string;
  summary: string;
  params: FliParam[];
  kind?: string;
  sideEffects?: string;
  humanOnly: boolean | { when: string };
  permission?: string;
  principals: string[];
  failureModes: string[];
  aliases: string[];
  callOptions: FliParam[];
};
export type FliManifest = {
  title: string;
  version: string;
  methods: FliMethod[];
  rpcPath?: string;
};

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

/** A manifest document read loosely: a method this cannot read is skipped, never fatal. */
export function readManifest(doc: unknown): FliManifest | null {
  if (!isObject(doc) || !Array.isArray(doc['methods'])) return null;
  const info = isObject(doc['info']) ? doc['info'] : {};
  const methods: FliMethod[] = [];
  for (const raw of doc['methods']) {
    if (!isObject(raw) || typeof raw['name'] !== 'string') continue;
    const params = (Array.isArray(raw['params']) ? raw['params'] : [])
      .filter(isObject)
      .flatMap((p): FliParam[] =>
        typeof p['name'] === 'string'
          ? [
              {
                name: p['name'],
                required: p['required'] === true,
                schema: isObject(p['schema']) ? p['schema'] : {},
                ...(typeof p['description'] === 'string' ? { description: p['description'] } : {}),
              },
            ]
          : [],
      );
    const options = (Array.isArray(raw['x-call-options']) ? raw['x-call-options'] : [])
      .filter(isObject)
      .flatMap((o): FliParam[] =>
        typeof o['name'] === 'string'
          ? [
              {
                name: o['name'],
                required: false,
                schema: isObject(o['schema']) ? o['schema'] : {},
                ...(typeof o['description'] === 'string' ? { description: o['description'] } : {}),
              },
            ]
          : [],
      );
    const humanOnly = raw['x-human-only'];
    methods.push({
      name: raw['name'],
      summary:
        typeof raw['summary'] === 'string'
          ? raw['summary']
          : typeof raw['description'] === 'string'
            ? raw['description']
            : '',
      params,
      ...(typeof raw['x-kind'] === 'string' ? { kind: raw['x-kind'] } : {}),
      ...(typeof raw['x-side-effects'] === 'string' ? { sideEffects: raw['x-side-effects'] } : {}),
      humanOnly:
        humanOnly === true
          ? true
          : isObject(humanOnly) && typeof humanOnly['when'] === 'string'
            ? { when: humanOnly['when'] }
            : false,
      ...(typeof raw['x-permission'] === 'string' ? { permission: raw['x-permission'] } : {}),
      principals: strings(raw['x-principals']),
      failureModes: strings(raw['x-failure-modes']),
      aliases: strings(raw['x-aliases']),
      callOptions: options.filter((o) => !params.some((p) => p.name === o.name)),
    });
  }
  const servers = Array.isArray(doc['servers']) ? doc['servers'] : [];
  const url = isObject(servers[0]) ? servers[0]['url'] : undefined;
  let rpcPath: string | undefined;
  if (typeof url === 'string') {
    try {
      // `{port}` and the like are filled with a stand-in: only the path is read.
      rpcPath = new URL(url.replace(/\{[^}]*\}/g, '1')).pathname;
    } catch {
      rpcPath = undefined;
    }
  }
  return {
    title: typeof info['title'] === 'string' ? info['title'] : '',
    version: typeof info['version'] === 'string' ? info['version'] : '',
    methods,
    ...(rpcPath && rpcPath !== '/' ? { rpcPath } : {}),
  };
}

/** The verb the words name: exact, an old name, or the same words without case or dashes. */
export function findVerb(manifest: FliManifest, words: readonly string[]): FliMethod | undefined {
  if (!words.length) return undefined;
  const name = words.length === 1 ? (words[0] as string) : words.join('.');
  const exact = manifest.methods.find((m) => m.name === name || m.aliases.includes(name));
  if (exact) return exact;
  const matches = manifest.methods.filter((m) => loose(m.name) === loose(name));
  return matches.length === 1 ? matches[0] : undefined;
}

/** The verbs under a family (`overlay`, `overlay.captions`): their names start with it. */
export function familyVerbs(manifest: FliManifest, words: readonly string[]): FliMethod[] {
  const prefix = `${loose(words.join('.'))}.`;
  return manifest.methods.filter((m) => loose(m.name).startsWith(prefix));
}

// ── flags → input ────────────────────────────────────────────────────────────────────────────────────────────────────

/** A flag's value in words, from its JSON schema: `string`, `16:9|9:16|source`, `{w,h}`, `object|null`. */
export function typeWords(schema: unknown): string {
  if (!isObject(schema)) return '';
  if (Array.isArray(schema['enum'])) return schema['enum'].map(String).join('|');
  if ('const' in schema) return String(schema['const']);
  const members = schema['anyOf'] ?? schema['oneOf'];
  if (Array.isArray(members)) return [...new Set(members.map(typeWords).filter(Boolean))].join('|');
  if (schema['type'] === 'object') {
    const keys = Object.keys(isObject(schema['properties']) ? schema['properties'] : {});
    return keys.length && keys.length <= 6 ? `{${keys.join(',')}}` : 'object';
  }
  if (schema['type'] === 'array') {
    const item = typeWords(schema['items']);
    return item ? `${item}[]` : 'array';
  }
  if (Array.isArray(schema['type'])) return strings(schema['type']).join('|');
  return typeof schema['type'] === 'string' ? schema['type'] : '';
}

/** Every JSON type a schema allows (empty: it says nothing, so anything goes). */
function typesOf(schema: Json): Set<string> {
  const found = new Set<string>();
  const add = (s: unknown): void => {
    if (!isObject(s)) return;
    if (typeof s['type'] === 'string') found.add(s['type']);
    for (const t of strings(s['type'])) found.add(t);
    if ('const' in s || Array.isArray(s['enum'])) {
      for (const v of 'const' in s ? [s['const']] : (s['enum'] as unknown[])) {
        found.add(v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
      }
    }
    for (const m of [s['anyOf'], s['oneOf']]) if (Array.isArray(m)) m.forEach(add);
  };
  add(schema);
  return found;
}

const NUMBER = /^-?\d+(\.\d+)?([eE][-+]?\d+)?$/;

type Coerced = { ok: true; value: unknown } | { ok: false; why: string };

/** One flag's text as the value its schema asks for. Text is never guessed into a number where the schema says string. */
export function coerceFlag(schema: Json, raw: FlagValue): Coerced {
  const types = typesOf(schema);
  if (Array.isArray(raw)) {
    if (!types.has('array') && types.size) return { ok: false, why: 'given more than once' };
    const items = isObject(schema['items']) ? schema['items'] : {};
    const out: unknown[] = [];
    for (const one of raw) {
      const c = coerceFlag(items, one);
      if (!c.ok) return c;
      out.push(c.value);
    }
    return { ok: true, value: out };
  }
  if (raw === true) {
    return types.size === 0 || types.has('boolean')
      ? { ok: true, value: true }
      : { ok: false, why: `needs a value (${typeWords(schema) || 'any'})` };
  }
  const text = raw;
  const parsed = (): unknown => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return undefined;
    }
  };
  let value: unknown;
  let ok = false;
  const trimmed = text.trim();
  if (types.size === 0) {
    const json = parsed();
    value = json === undefined ? text : json;
    ok = true;
  } else if (types.has('null') && text === 'null') [value, ok] = [null, true];
  else if (types.has('boolean') && (text === 'true' || text === 'false')) {
    [value, ok] = [text === 'true', true];
  } else if ((types.has('number') || types.has('integer')) && NUMBER.test(trimmed)) {
    value = Number(trimmed);
    ok = types.has('number') || Number.isInteger(value);
  } else if (
    (types.has('object') && trimmed.startsWith('{')) ||
    (types.has('array') && trimmed.startsWith('['))
  ) {
    const json = parsed();
    [value, ok] = [json, json !== undefined];
  } else if (types.has('array') && !types.has('string')) {
    // One value given for a list: a list of one.
    const items = isObject(schema['items']) ? schema['items'] : {};
    const c = coerceFlag(items, text);
    if (c.ok) [value, ok] = [[c.value], true];
  } else if (types.has('string')) [value, ok] = [text, true];
  if (!ok) return { ok: false, why: `expected ${typeWords(schema) || 'a value'}, got "${text}"` };
  const allowed = enumOf(schema);
  if (allowed && !allowed.some((a) => a === value)) {
    return { ok: false, why: `expected one of ${allowed.map(String).join('|')}, got "${text}"` };
  }
  return { ok: true, value };
}

/** The values a schema allows, when it lists them all (an enum, a const, or a union of only those). */
function enumOf(schema: Json): unknown[] | null {
  if (Array.isArray(schema['enum'])) return schema['enum'] as unknown[];
  if ('const' in schema) return [schema['const']];
  const members = schema['anyOf'] ?? schema['oneOf'];
  if (!Array.isArray(members) || !members.length) return null;
  const all: unknown[] = [];
  for (const m of members) {
    const one = isObject(m) ? enumOf(m) : null;
    if (!one) return null;
    all.push(...one);
  }
  return all;
}

export type InputResult =
  { ok: true; input: Json; untyped?: string[] } | { ok: false; why: string };

/** The verb's input from its flags (and `--json '{…}'`), typed by its manifest. Unknown and missing flags are refused. */
export function inputFor(method: FliMethod, args: ParsedArgs): InputResult {
  let input: Json = {};
  const untyped: string[] = [];
  if (args.jsonInput !== undefined) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(args.jsonInput);
    } catch (error) {
      return { ok: false, why: `--json: not JSON (${errorMessage(error)})` };
    }
    if (!isObject(parsed)) return { ok: false, why: '--json: the input must be a JSON object' };
    input = parsed;
  }
  const known = [...method.params, ...method.callOptions];
  const byName = new Map<string, FliParam>();
  for (const p of known) {
    byName.set(p.name, p);
    byName.set(camel(p.name), p);
    byName.set(kebab(p.name), p);
  }
  for (const [key, raw] of args.flags) {
    if (OWN_FLAGS.has(key)) continue;
    let param = byName.get(key) ?? byName.get(camel(key));
    let value: FlagValue | false = raw;
    if (!param && key.startsWith('no-')) {
      const base = byName.get(key.slice(3)) ?? byName.get(camel(key.slice(3)));
      if (base && raw === true && typesOf(base.schema).has('boolean')) {
        param = base;
        value = false;
      }
    }
    if (!param && method.params.length === 0) {
      // The manifest describes no inputs for this verb (some apps' manifests leave them out): send the flag untyped
      // and let the door judge it.
      param = { name: camel(key), required: false, schema: {} };
      untyped.push(`--${key}`);
    }
    if (!param) {
      const flags = known.map((p) => `--${kebab(p.name)}`).join(' ') || '(none)';
      return { ok: false, why: `${method.name} has no flag --${key}. Its flags: ${flags}` };
    }
    if (value === false) {
      input[param.name] = false;
      continue;
    }
    const c = coerceFlag(param.schema, value);
    if (!c.ok) return { ok: false, why: `--${kebab(param.name)}: ${c.why}` };
    input[param.name] = c.value;
  }
  const missing = method.params.filter((p) => p.required && !(p.name in input));
  if (missing.length) {
    return {
      ok: false,
      why: `${method.name} needs ${missing.map((p) => `--${kebab(p.name)}`).join(' ')}`,
    };
  }
  return untyped.length ? { ok: true, input, untyped } : { ok: true, input };
}

// ── finding the app ──────────────────────────────────────────────────────────────────────────────────────────────────

const APP_NAME = /^[a-z][a-z0-9-]*$/;

export function appsRoot(env: Readonly<Record<string, string | undefined>>): string {
  return (
    env['FLI_APPS_ROOT'] || path.join(env['HOME'] || os.homedir(), 'Library', 'Application Support')
  );
}

/** Where an app's control file is: `<APP>_HOME/control.json` when set (each app reads that override), else the root's. */
export function controlFileFor(
  app: string,
  env: Readonly<Record<string, string | undefined>>,
): string {
  const own = env[`${app.toUpperCase().replace(/-/g, '_')}_HOME`];
  return own ? path.join(own, 'control.json') : path.join(appsRoot(env), app, 'control.json');
}

export type FliApp = { app: string; read: ControlFileRead };

/** Every app with a control file under the root: there is no list of apps, only the doors they published. */
export async function listApps(
  env: Readonly<Record<string, string | undefined>>,
): Promise<FliApp[]> {
  const root = appsRoot(env);
  let names: string[];
  try {
    names = (await fs.readdir(root, { withFileTypes: true }))
      .filter((d) => d.isDirectory() && APP_NAME.test(d.name))
      .map((d) => d.name)
      .sort();
  } catch {
    names = [];
  }
  const apps: FliApp[] = [];
  for (const app of names) {
    const read = await readControlFile(controlFileFor(app, env));
    if (read.kind === 'live' || read.kind === 'stale') apps.push({ app, read });
  }
  return apps;
}

/** `cut` → `flicut` when there is no `cut`: the first name that has a control file, or both paths tried. */
export async function resolveApp(
  name: string,
  env: Readonly<Record<string, string | undefined>>,
  control?: string,
): Promise<{ app: string; read: ControlFileRead } | { tried: string[] }> {
  if (control) return { app: name, read: await readControlFile(control) };
  if (!APP_NAME.test(name)) return { tried: [] };
  const names = name.startsWith('fli') ? [name] : [name, `fli${name}`];
  const tried: string[] = [];
  for (const app of names) {
    const read = await readControlFile(controlFileFor(app, env));
    if (read.kind !== 'absent') return { app, read };
    tried.push(read.path);
  }
  return { tried };
}

// ── the door ─────────────────────────────────────────────────────────────────────────────────────────────────────────

class NotRunning extends Error {}

const baseOf = (control: ControlFile): string => control.url ?? `http://127.0.0.1:${control.port}`;

const refused = (error: unknown): boolean => {
  const code = (error as { cause?: { code?: string } }).cause?.code;
  return code === 'ECONNREFUSED' || code === 'ECONNRESET' || code === 'EHOSTUNREACH';
};

type Door = { control: ControlFile; principal: string; fetch: typeof fetch; run?: string };

/** The headers that tie a request to its job: the shared ones when there is a run number, else none. */
const jobHeaders = (door: Door): Record<string, string> =>
  door.run === undefined ? {} : callHeaders({ trace: newTraceId(), run: door.run });

async function post(door: Door, route: string, method: string, params: Json, timeoutMs: number) {
  const response = await door.fetch(new URL(route, baseOf(door.control)).href, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${door.control.token}`,
      'content-type': 'application/json',
      [PRINCIPAL_HEADER]: door.principal,
      ...callHeaders({ trace: newTraceId(), ...(door.run ? { run: door.run } : {}) }),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  return { status: response.status, body };
}

/** The running app's manifest: `rpc.discover` on the door, else the `openrpc.json` served beside it. */
export async function discover(door: Door): Promise<FliManifest> {
  let reached = false;
  for (const route of FLI_RPC_ROUTES) {
    try {
      const { body } = await post(door, route, 'rpc.discover', {}, DISCOVER_TIMEOUT_MS);
      reached = true;
      if (isObject(body) && body['jsonrpc'] === '2.0' && 'result' in body) {
        const manifest = readManifest(body['result']);
        if (manifest) return { rpcPath: route, ...manifest };
      }
    } catch (error) {
      if (!refused(error)) reached = true;
    }
  }
  if (!reached) throw new NotRunning();
  for (const route of FLI_RPC_ROUTES) {
    const doc = route.replace(/[^/]*$/, 'openrpc.json');
    try {
      const response = await door.fetch(new URL(doc, baseOf(door.control)).href, {
        headers: {
          authorization: `Bearer ${door.control.token}`,
          [PRINCIPAL_HEADER]: door.principal,
          ...jobHeaders(door),
        },
        signal: AbortSignal.timeout(DISCOVER_TIMEOUT_MS),
      });
      if (!response.ok) continue;
      const manifest = readManifest(await response.json());
      if (manifest) return { rpcPath: route, ...manifest };
    } catch {
      // the next route
    }
  }
  throw new Error(
    'it answered, but neither rpc.discover nor an openrpc.json beside its door gave a manifest',
  );
}

// ── printing ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A value for a person: scalars as `key: value`, lists as `- a=1  b=2`, nested objects indented. */
export function humanLines(value: unknown, indent = ''): string[] {
  if (value === null || typeof value !== 'object') return [indent + String(value)];
  const lines: string[] = [];
  if (Array.isArray(value)) {
    if (!value.length) return [`${indent}(none)`];
    for (const v of value) {
      if (isObject(v)) {
        const flat = Object.entries(v).filter(([, x]) => x === null || typeof x !== 'object');
        lines.push(`${indent}- ${flat.map(([k, x]) => `${k}=${String(x)}`).join('  ')}`);
        for (const [k, x] of Object.entries(v)) {
          if (x !== null && typeof x === 'object')
            lines.push(`${indent}  ${k}:`, ...humanLines(x, `${indent}    `));
        }
      } else lines.push(...humanLines(v, `${indent}- `));
    }
    return lines;
  }
  for (const [k, v] of Object.entries(value)) {
    if (v !== null && typeof v === 'object')
      lines.push(`${indent}${k}:`, ...humanLines(v, `${indent}  `));
    else lines.push(`${indent}${k}: ${String(v)}`);
  }
  return lines;
}

const firstSentence = (s: string): string => {
  const one = s.split(/(?<=[.!?])\s/)[0] ?? s;
  return one.length > 110 ? `${one.slice(0, 107)}…` : one;
};
const fence = (m: FliMethod): string =>
  m.humanOnly === true ? '★' : m.permission === 'agent-on-word' ? '✋' : m.humanOnly ? '☆' : ' ';
/** The side-effect column in one short word. */
const SIDE_WORD: Record<string, string> = {
  'read-only': 'read',
  'reversible-write': 'write',
  destructive: 'destructive',
  'external-side-effect': 'external',
};
const verbWords = (name: string): string => name.split('.').map(kebab).join(' ');

function verbHelp(app: string, m: FliMethod): string[] {
  const flag = (p: FliParam): string => {
    const t = typeWords(p.schema);
    return `--${kebab(p.name)}${p.required ? '' : '?'}${t ? `:${t}` : ''}`;
  };
  const describe = (p: FliParam): string =>
    p.description ?? (typeof p.schema['description'] === 'string' ? p.schema['description'] : '');
  const lines = [
    `fli ${app} ${verbWords(m.name)}   (${m.name})`,
    `  ${m.summary}`,
    `  ${[m.kind, m.sideEffects].filter(Boolean).join(' · ')}${m.principals.length ? ` · callers: ${m.principals.join(', ')}` : ''}`,
  ];
  if (m.humanOnly === true)
    lines.push('  ★ person-only: the CLI is refused; a person does it in the app');
  else if (m.humanOnly) lines.push(`  ☆ person-only when: ${m.humanOnly.when}`);
  if (m.permission === 'agent-on-word')
    lines.push("  ✋ needs --on-word '{…}': the person's own words that asked for it");
  if (m.params.length) {
    lines.push('  flags:');
    for (const p of m.params)
      lines.push(`    ${flag(p).padEnd(34)} ${firstSentence(describe(p))}`.trimEnd());
  } else lines.push('  flags: (none)');
  if (m.callOptions.length) lines.push(`  call options: ${m.callOptions.map(flag).join(' ')}`);
  if (m.failureModes.length) lines.push(`  refusals: ${m.failureModes.join(', ')}`);
  if (m.aliases.length) lines.push(`  old names: ${m.aliases.join(', ')}`);
  return lines;
}

function listHelp(
  app: string,
  manifest: FliManifest,
  methods: FliMethod[],
  door: string,
): string[] {
  const lines = [
    `${manifest.title || app} ${manifest.version} · ${methods.length} of ${manifest.methods.length} verbs · ${door}`,
    `usage: fli ${app} <family> <verb> [--flag value …] [--json] [--as agent:<name>]`,
    `       fli ${app} help <family> [<verb>]   ★ person-only · ☆ person-only for some inputs · ✋ needs the person's words`,
  ];
  let family = '';
  for (const m of methods) {
    const [f] = m.name.split('.');
    if (f !== family) {
      family = f ?? '';
      lines.push('', family);
    }
    const side = SIDE_WORD[m.sideEffects ?? ''] ?? m.sideEffects ?? '';
    lines.push(
      `  ${fence(m)} ${verbWords(m.name).padEnd(32)} ${side.padEnd(11)} ${firstSentence(m.summary)}`.trimEnd(),
    );
  }
  return lines;
}

// ── run ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The `fli` command. Resolves to its exit code; never throws. */
export async function runFli(argv: readonly string[], options: FliOptions = {}): Promise<number> {
  const env = options.env ?? process.env;
  const out = options.out ?? ((line: string) => process.stdout.write(`${line}\n`));
  const err = options.err ?? ((line: string) => process.stderr.write(`${line}\n`));
  const doFetch = options.fetch ?? fetch;
  const args = parseFliArgs(argv);
  const wantJson = args.flags.has('json');
  const one = (key: string): string | undefined => {
    const v = args.flags.get(key);
    return typeof v === 'string' ? v : undefined;
  };
  const usage = (why: string): number => {
    err(`fli: ${why}`);
    return FLI_EXIT.usage;
  };

  const [first, ...rest] = args.words;
  if (
    first === undefined ||
    first === 'help' ||
    (args.flags.has('help') && args.words.length === 0)
  ) {
    (first === undefined && !args.flags.has('help') ? err : out)(USAGE);
    return first === undefined && !args.flags.has('help') ? FLI_EXIT.usage : FLI_EXIT.ok;
  }

  if (first === 'apps') {
    const apps = await listApps(env);
    if (wantJson) {
      out(
        JSON.stringify(
          apps.map(({ app, read }) => {
            const c = read.kind === 'live' || read.kind === 'stale' ? read.control : undefined;
            return {
              app,
              running: read.kind === 'live',
              state: read.kind,
              port: c?.port,
              pid: c?.pid,
              version: c?.version,
              controlFile: read.path,
            };
          }),
          null,
          2,
        ),
      );
      return FLI_EXIT.ok;
    }
    if (!apps.length) {
      out(`no Fli app has a control file under ${appsRoot(env)}: none is running`);
      return FLI_EXIT.ok;
    }
    for (const { app, read } of apps) {
      if (read.kind !== 'live' && read.kind !== 'stale') continue;
      const c = read.control;
      const state = read.kind === 'live' ? 'running' : 'stale (its process is gone)';
      out(
        `${app.padEnd(12)} ${state.padEnd(28)} port ${String(c.port).padEnd(6)} pid ${String(c.pid ?? '?').padEnd(7)} ${c.version ?? ''}`.trimEnd(),
      );
    }
    out(`\nfli <app> help   lists an app's verbs (e.g. fli ${apps[0]?.app ?? 'flicut'} help)`);
    return FLI_EXIT.ok;
  }

  // ── an app ──
  const principal = one('as') ?? env['FLI_PRINCIPAL'] ?? FLI_DEFAULT_PRINCIPAL;
  const kind = principalKind(principal);
  if (kind === null)
    return usage(
      `--as "${principal}" is not a caller's name: agent:<name>, agent:<seat>@<rig> or cli`,
    );
  if (kind === 'human') {
    return usage(
      `--as "${principal}": the CLI cannot prove a person is calling. A person uses the app's own screen; an agent names itself agent:<name>.`,
    );
  }
  if (principal.startsWith('app:'))
    return usage(
      `--as "${principal}": app:<name> is an app's own name; the CLI calls as cli or agent:<name>.`,
    );

  const found = await resolveApp(first, env, one('control'));
  if ('tried' in found) {
    err(
      `fli: ${first} is not running${found.tried.length ? ` (no control file at ${found.tried.join(' or ')})` : ' (not an app name)'}`,
    );
    err('  fli apps   lists the apps that are');
    return FLI_EXIT.notRunning;
  }
  const { app, read } = found;
  if (read.kind !== 'live') {
    const why =
      read.kind === 'stale'
        ? `its control file names pid ${read.control.pid ?? '?'}, which is not running`
        : read.kind === 'invalid'
          ? `its control file cannot be read (${read.message})`
          : 'it has no control file';
    err(`fli: ${app} is not running: ${why} (${read.path})`);
    return FLI_EXIT.notRunning;
  }
  // Only the command reads FLI_RUN: a library client that did would put a server's every call in one job.
  const run = env['FLI_RUN'] || undefined;
  const runOk = run !== undefined && RUN_ID.test(run);
  if (run !== undefined && !runOk) {
    err('fli: FLI_RUN is not a run number (letters, digits, _ : . -, at most 80): none is sent');
  }
  const door: Door = {
    control: read.control,
    principal,
    fetch: doFetch,
    ...(runOk ? { run } : {}),
  };
  const base = baseOf(read.control);

  let manifest: FliManifest;
  try {
    manifest = await discover(door);
  } catch (error) {
    if (error instanceof NotRunning) {
      err(`fli: ${app} is not running: nothing answers at ${base} (${read.path} is left over)`);
      return FLI_EXIT.notRunning;
    }
    err(`fli: ${app} at ${base}: ${errorMessage(error)}`);
    return FLI_EXIT.appError;
  }

  // help
  if (rest[0] === 'help' || rest.length === 0 || args.flags.has('help')) {
    const words = rest[0] === 'help' ? rest.slice(1) : rest;
    const verb = findVerb(manifest, words);
    if (verb) {
      if (wantJson) out(JSON.stringify(verb, null, 2));
      else verbHelp(app, verb).forEach((l) => out(l));
      return FLI_EXIT.ok;
    }
    const methods = words.length ? familyVerbs(manifest, words) : manifest.methods;
    if (!methods.length)
      return usage(
        `${app} has no verb or family "${words.join(' ')}" (fli ${app} help lists them)`,
      );
    if (wantJson) out(JSON.stringify(methods, null, 2));
    else listHelp(app, manifest, methods, base).forEach((l) => out(l));
    return rest.length === 0 && !args.flags.has('help') ? FLI_EXIT.usage : FLI_EXIT.ok;
  }

  const method = findVerb(manifest, rest);
  if (!method) {
    const family = familyVerbs(manifest, rest);
    if (family.length) {
      err(`fli: "${rest.join(' ')}" is a family, not a verb. Its verbs:`);
      family.forEach((m) => err(`  fli ${app} ${verbWords(m.name)}`));
      return FLI_EXIT.usage;
    }
    return usage(`${app} has no verb "${rest.join(' ')}" (fli ${app} help lists them)`);
  }

  // the fences, before anything is sent
  if (method.humanOnly === true) {
    err(`fli: ${method.name} is person-only: ${MCP_STOP_PERSON_ONLY}`);
    if (wantJson)
      out(
        JSON.stringify({
          ok: false,
          error: { failureMode: 'forbidden', message: `${method.name} is person-only`, stop: true },
        }),
      );
    return FLI_EXIT.appError;
  }
  if (args.flags.has('read-only') && method.sideEffects !== 'read-only') {
    return usage(
      `--read-only: ${method.name} is ${method.sideEffects ?? 'not marked read-only'}; nothing was sent`,
    );
  }
  const built = inputFor(method, args);
  if (!built.ok) return usage(built.why);
  if (built.untyped) {
    err(
      `fli: ${app}'s manifest lists no flags for ${method.name}; ${built.untyped.join(' ')} sent as typed, unchecked`,
    );
  }
  if (method.permission === 'agent-on-word' && !('onWord' in built.input)) {
    err(`fli: ${method.name} ${MCP_STOP_ON_WORD}`);
    return FLI_EXIT.appError;
  }
  if (method.sideEffects !== 'read-only') {
    err(
      `fli: ${method.name} as ${principal}${principal === 'cli' ? ' (pass --as agent:<name> or set FLI_PRINCIPAL so your changes can be found by who made them)' : ''}`,
    );
  }

  const timeoutMs =
    Number(env['FLI_TIMEOUT_MS']) > 0 ? Number(env['FLI_TIMEOUT_MS']) : FLI_CALL_TIMEOUT_MS;
  let answer: { status: number; body: unknown };
  try {
    answer = await post(
      door,
      manifest.rpcPath ?? FLI_RPC_ROUTES[0],
      method.name,
      built.input,
      timeoutMs,
    );
  } catch (error) {
    // Only a refused connection proves nothing was sent. A reset can come after the app read the call (it may have
    // run), so it is an app error with the "ask its status" advice, never "not running", which invites a retry.
    if ((error as { cause?: { code?: string } }).cause?.code === 'ECONNREFUSED') {
      err(`fli: ${app} stopped answering at ${base}`);
      return FLI_EXIT.notRunning;
    }
    const why =
      (error as Error).name === 'TimeoutError'
        ? `did not answer within ${timeoutMs / 1000} s`
        : `lost its connection (${errorMessage(error)})`;
    err(
      `fli: ${method.name} ${why}. It may still be running or have run: ask its status verb before calling it again.`,
    );
    return FLI_EXIT.appError;
  }
  const { status, body } = answer;
  if (!isObject(body) || body['jsonrpc'] !== '2.0') {
    err(`fli: ${method.name}: unexpected answer from ${app} (HTTP ${status})`);
    return FLI_EXIT.appError;
  }
  if (isObject(body['error'])) {
    const e = body['error'];
    const data = isObject(e['data']) ? e['data'] : {};
    const failureMode =
      typeof data['failureMode'] === 'string' ? data['failureMode'] : String(e['code']);
    const details = data['details'];
    const stop =
      failureMode === 'forbidden'
        ? isObject(details) && details['permission'] === 'agent-on-word'
          ? MCP_STOP_ON_WORD
          : MCP_STOP_PERSON_ONLY
        : undefined;
    if (wantJson) {
      out(
        JSON.stringify(
          {
            ok: false,
            error: {
              failureMode,
              message: e['message'],
              code: e['code'],
              ...(details === undefined ? {} : { details }),
              ...(stop ? { stop: true } : {}),
            },
          },
          null,
          2,
        ),
      );
    } else {
      err(`${failureMode}: ${String(e['message'])}`);
      if (details !== undefined) err(JSON.stringify(details, null, 2));
    }
    if (stop) err(`fli: ${stop}`);
    return FLI_EXIT.appError;
  }
  let value: unknown = body['result'] ?? null;
  // A door that answers the envelope inside `result`.
  if (isObject(value) && value['ok'] === false && isObject(value['error'])) {
    const e = value['error'];
    if (wantJson) out(JSON.stringify({ ok: false, error: e }, null, 2));
    else err(`${String(e['failureMode'])}: ${String(e['message'])}`);
    return FLI_EXIT.appError;
  }
  if (
    isObject(value) &&
    value['ok'] === true &&
    'value' in value &&
    Object.keys(value).length === 2
  )
    value = value['value'];
  if (wantJson) out(JSON.stringify({ ok: true, value }, null, 2));
  else humanLines(value).forEach((l) => out(l));
  return FLI_EXIT.ok;
}
