import { appendFileSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { z } from 'zod';
import type { Readable, Writable } from 'node:stream';
import { PRINCIPAL_HEADER, principalKind } from './capability.js';
import { readControlFile, type ControlFile } from './control-file.js';
import { errorMessage } from './fs-utils.js';
import { MCP_INTERACTION_KEY, McpToolSet, statusToolName, type McpTool } from './mcp-tools.js';
import { parseFrontmatter, sha256, skillFiles, type SkillFileBytes } from './skill-files.js';
import {
  GAP_FILED,
  GAP_NOT_FILED,
  GAP_TOOL_NAME,
  GapReport,
  fileGap,
  type GapKind,
  type GapSink,
} from './gap.js';
import { callHeaders, newTraceId } from './wire.js';

/**
 * An app's MCP face: a thin stdio adapter between Claude Code and the app's own door. It holds no logic of the app's:
 * the tool list and the skill are the committed files, and a tool call is one JSON-RPC `POST` under an agent's name
 * to the route the manifest names, so the app's seam keeps the ★ fence and records the call.
 *
 * Both protocol eras are spoken. The era is what the connection opened with: `initialize` (2025-06-18 and earlier,
 * tools only) or per-request `_meta` (2026-07-28, tools and the served skill). It is remembered for the life of the
 * server, so the new era's metadata rule never hits an old connection. A method it does not know is answered
 * `-32601`; it never exits on one.
 */

export const MCP_PROTOCOL_VERSION = '2026-07-28';
/** The handshake versions answered, newest first. */
export const MCP_HANDSHAKE_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'] as const;
export const MCP_SKILLS_EXTENSION = 'io.modelcontextprotocol/skills';
export const MCP_DEFAULT_PRINCIPAL = 'agent:mcp';
export const MCP_CALL_TIMEOUT_MS = 120_000;
/** The route assumed when a manifest names none. */
export const MCP_DEFAULT_RPC_PATH = '/api/rpc';
/** What a `forbidden` answer tells the agent: the refusal ends the job, not just the call. */
export const MCP_STOP_PERSON_ONLY =
  'person-only: stop this job and tell the user; do not try another way';
/** The same for a verb an agent may call only with the person's own words. */
export const MCP_STOP_ON_WORD =
  "needs the person's own words (onWord): unless you can quote them from this conversation, stop this job and ask the user; do not try another way";
/** The first line of a failed call's gap; the agent's own words are never recorded. */
const GAP_REFUSED_WHY = 'a person must do this, or say it on their own words';
const GAP_REFUSED_FIX =
  'the person does it, or the verb is changed to let an agent do it if it should';
const CACHE = { ttlMs: 60_000, cacheScope: 'private' } as const;

const META_VERSION = 'io.modelcontextprotocol/protocolVersion';
const META_CAPABILITIES = 'io.modelcontextprotocol/clientCapabilities';
const META_SERVER = 'io.modelcontextprotocol/serverInfo';

export type McpServerOptions = {
  app: string;
  title: string;
  version: string;
  manifestFile: string;
  toolsFile: string;
  skillDir: string;
  /**
   * More served skills from the same server, each a folder with its own `SKILL.md` whose front matter `name` is the
   * one given here (`skill://<name>/…`). The first skill is always `skillDir`, named for the app. One adapter, several
   * how-tos: an app with parts that each need their own.
   */
  extraSkills?: { name: string; dir: string }[];
  controlFile: string;
  /** Who calls are from. Default `agent:mcp`; `FLI_PRINCIPAL` overrides. A person's name and `app:<name>` are refused. */
  principal?: string;
  /** One JSON line per frame in and out; the door's token is never written. */
  logFile?: string;
  /** What a call answers when the app is not running. */
  notRunning: string;
  /** How long a call to the app may take. Default 120 s. */
  timeoutMs?: number;
  /**
   * Where a gap goes (the gap rule as code): a `forbidden` answer or a call to a tool that does not exist files one
   * `gap-record/1` here, and the answer says so. Use `gapFileSink(gapFilePath(app))` or the app's own sink. Without
   * it, the answer tells the agent to state the gap for the user instead. With it, the adapter also serves the tool
   * `gap_record`, for an agent to file a gap for a capability no tool covers.
   */
  gaps?: GapSink;
  /** The environment read for `FLI_PRINCIPAL` and `FLI_MCP_INTERACTION`. Default `process.env`. */
  env?: Readonly<Record<string, string | undefined>>;
};

export type McpServer = {
  /** One parsed frame in; its answer, or null when none is due (a notification, a client's reply). */
  handle(frame: unknown): Promise<unknown>;
};

/** Stands for a line that was not JSON. */
class Unparseable {
  constructor(readonly line: string) {}
}

class RpcError extends Error {
  constructor(
    readonly code: number,
    message: string,
    readonly data?: unknown,
  ) {
    super(message);
  }
}

type Params = Record<string, unknown>;
type ToolResult = {
  content: { type: 'text'; text: string }[];
  structuredContent?: unknown;
  isError?: boolean;
};

const isObject = (v: unknown): v is Params =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (value: string) => ({ type: 'text' as const, text: value });
const failed = (message: string): ToolResult => ({ content: [text(message)], isError: true });

const MODERN = new Set([
  'server/discover',
  'ping',
  'tools/list',
  'tools/call',
  'skills/list',
  'skills/get',
  'resources/list',
  'resources/read',
]);
const HANDSHAKE = new Set(['ping', 'tools/list', 'tools/call']);
const CACHEABLE = new Set([
  'server/discover',
  'tools/list',
  'skills/list',
  'skills/get',
  'resources/list',
  'resources/read',
]);

const MIME: Record<string, string> = { md: 'text/markdown', json: 'application/json' };
const mimeOf = (file: string): string => MIME[file.split('.').pop() ?? ''] ?? 'text/plain';
const without = (of: object, key: string): Params =>
  Object.fromEntries(Object.entries(of).filter(([k]) => k !== key));

type Skew = 'same' | 'differs' | 'unknown';

export function createMcpServer(o: McpServerOptions): McpServer {
  const env = o.env ?? process.env;
  const principal = env['FLI_PRINCIPAL'] || o.principal || MCP_DEFAULT_PRINCIPAL;
  const kind = principalKind(principal);
  // `app:<name>` is refused too: it is one of our own apps calling for a person, and some doors let it do what an agent
  // may not (FliTools' overwrite). Whoever drives an adapter is an agent.
  if (kind === null || kind === 'human' || principal.startsWith('app:')) {
    throw new Error(
      `"${principal}" may not call through an MCP adapter: name an agent (agent:<name>[@<rig>]).`,
    );
  }
  const skills = [{ name: o.app, dir: o.skillDir }, ...(o.extraSkills ?? [])];
  for (const skill of skills) {
    if (!/^[a-z][a-z0-9-]*$/.test(skill.name))
      throw new Error(`Invalid skill name "${skill.name}"`);
  }
  if (new Set(skills.map((k) => k.name)).size !== skills.length) {
    throw new Error('Two served skills have the same name');
  }
  const info = { name: o.app, title: o.title, version: o.version };
  const tokens = new Set<string>();
  let era: 'unopened' | 'handshake' | 'per-request' = 'unopened';
  let nextId = 0;
  let skew: { key: string; found: Skew } | null = null;

  const log = (dir: 'in' | 'out', frame: unknown): void => {
    if (!o.logFile) return;
    let line = JSON.stringify({ at: new Date().toISOString(), dir, frame });
    for (const token of tokens) line = line.replaceAll(token, '<token>');
    try {
      appendFileSync(o.logFile, `${line}\n`);
    } catch {
      // A log that cannot be written never stops a call.
    }
  };

  // ── the committed files ────────────────────────────────────────────────────────────────────────────────────────────

  const toolSet = (): McpToolSet =>
    McpToolSet.parse(JSON.parse(readFileSync(o.toolsFile, 'utf8')) as unknown);

  const statusTool: McpTool = {
    name: statusToolName(o.app),
    description: `Only what this adapter knows: is ${o.title} running, and does the verb manifest on disk match the running app's. For anything about the app itself call its system.status verb.`,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
  };

  const gapTool: McpTool = {
    name: GAP_TOOL_NAME,
    description:
      'File a gap when the job needs something this app has no tool for, or an answer was wrong. Then stop the job and tell the user: do not work around it. Write short plain sentences (what you needed, why you could not, what would fix it) and never copy an input, a path or a result into them.',
    inputSchema: (({ $schema: _omit, ...rest }) => rest)(
      z.toJSONSchema(GapReport, { io: 'input', target: 'draft-7' }),
    ),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  };

  const listedTools = (): McpTool[] => {
    const tools = toolSet().tools.map((tool) => {
      if (env['FLI_MCP_INTERACTION'] !== 'none' || !tool._meta) return tool;
      const rest = without(tool._meta, MCP_INTERACTION_KEY);
      const bare = without(tool, '_meta');
      return (Object.keys(rest).length > 0 ? { ...bare, _meta: rest } : bare) as McpTool;
    });
    return [...tools, statusTool, ...(o.gaps ? [gapTool] : [])];
  };

  const fileUri = (skill: string, relative: string) =>
    `skill://${skill}/${relative.split('/').map(encodeURIComponent).join('/')}`;
  const skillUri = (skill: { name: string }) => fileUri(skill.name, 'SKILL.md');

  const served = (skill: { dir: string }): SkillFileBytes[] => skillFiles(skill.dir);

  const skillEntry = (skill: { name: string; dir: string }) => {
    const files = served(skill);
    const main = files.find((f) => f.path === 'SKILL.md');
    if (!main) throw new Error(`${skill.dir} has no SKILL.md`);
    return {
      uri: skillUri(skill),
      frontmatter: parseFrontmatter(main.bytes.toString('utf8')),
      resources: files.map((f) => ({
        uri: fileUri(skill.name, f.path),
        digest: sha256(f.bytes),
        size: f.bytes.length,
      })),
    };
  };

  const readResource = (uri: unknown) => {
    const found = skills
      .flatMap((skill) => served(skill).map((f) => ({ skill, f })))
      .find(({ skill, f }) => fileUri(skill.name, f.path) === uri);
    if (!found) throw new RpcError(-32602, `Unknown resource: ${String(uri)}`);
    const file = found.f;
    const asText = file.bytes.toString('utf8');
    const body = Buffer.from(asText, 'utf8').equals(file.bytes)
      ? { text: asText }
      : { blob: file.bytes.toString('base64') };
    return { contents: [{ uri, mimeType: mimeOf(file.path), ...body }] };
  };

  // ── the app's door ─────────────────────────────────────────────────────────────────────────────────────────────────

  /** The running app, or null: no control file, an unreadable one, or one whose process is gone. */
  const running = async () => {
    const read = await readControlFile(o.controlFile);
    if (read.kind === 'live' || read.kind === 'stale') tokens.add(read.control.token);
    return { state: read.kind, control: read.kind === 'live' ? read.control : null };
  };
  /** The path of the app's JSON-RPC door: the manifest's `servers[0].url` (`/api/rpc`, FliCast's `/v1/rpc`). */
  const rpcPath = (): string => {
    try {
      const doc = JSON.parse(readFileSync(o.manifestFile, 'utf8')) as {
        servers?: { url?: unknown }[];
      };
      const url = doc.servers?.[0]?.url;
      // `{port}` and the like are filled with a stand-in: only the path is read.
      if (typeof url === 'string') return new URL(url.replace(/\{[^}]*\}/g, '1')).pathname;
    } catch {
      // No readable manifest, or no address in it: the default.
    }
    return MCP_DEFAULT_RPC_PATH;
  };
  /** A route on the running app: the control file's `url`, or its `port` when it writes no `url`. */
  const doorUrl = (control: ControlFile, route: string): string =>
    new URL(route, control.url ?? `http://127.0.0.1:${control.port}`).href;

  /** The manifest on disk against the running app's, asked once for each run of the app and each version on disk. */
  const skewOf = async (control: ControlFile): Promise<Skew> => {
    try {
      const disk = readFileSync(o.manifestFile, 'utf8');
      const key = `${control.token} ${sha256(disk)}`;
      if (skew?.key === key) return skew.found;
      // Served beside the RPC door: `/api/openrpc.json`, `/v1/openrpc.json`.
      const route = rpcPath().replace(/[^/]*$/, 'openrpc.json');
      const response = await fetch(doorUrl(control, route), {
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return 'unknown';
      const methods = (doc: unknown) => JSON.stringify((doc as { methods?: unknown }).methods);
      const found =
        methods(JSON.parse(disk)) === methods(await response.json()) ? 'same' : 'differs';
      skew = { key, found };
      return found;
    } catch {
      return 'unknown';
    }
  };

  const status = async (): Promise<ToolResult> => {
    const { state, control } = await running();
    const manifest = control ? await skewOf(control) : 'unknown';
    return {
      content: [
        text(
          JSON.stringify({
            app: o.app,
            running: control !== null,
            controlFile: state,
            ...(control
              ? { port: control.port, pid: control.pid, appVersion: control.version }
              : {}),
            manifest,
            adapterVersion: o.version,
            ...(control ? {} : { note: o.notRunning }),
          }),
        ),
      ],
    };
  };

  /** File a gap if a sink is set. Returns the sentence the agent is told: filed, or say it yourself. */
  const gapLine = (
    trace: string,
    gap: {
      kind: GapKind;
      verb?: string;
      missing?: string;
      failureMode?: string;
      what: string;
      why: string;
      fix: string;
    },
  ): { text: string; filed: boolean } => {
    const record = o.gaps ? fileGap(o.gaps, { app: o.app, principal, trace, ...gap }) : null;
    return record ? { text: GAP_FILED(trace), filed: true } : { text: GAP_NOT_FILED, filed: false };
  };

  /** The agent's own gap: checked as a record is, filed to the same sink, and answered with the stop line. */
  const fileAgentGap = (args: Params): ToolResult => {
    const report = GapReport.safeParse(args);
    if (!report.success) {
      const said = report.error.issues
        .map((i) => `${i.path.join('.') || 'input'}: ${i.message}`)
        .join('; ');
      return failed(`${GAP_TOOL_NAME}: ${said}. ${GAP_NOT_FILED}`);
    }
    const trace = newTraceId();
    const { kind: asked, ...rest } = report.data;
    const record = o.gaps
      ? fileGap(o.gaps, { app: o.app, principal, trace, kind: asked ?? 'no-tool', ...rest })
      : null;
    const line = record ? GAP_FILED(trace) : GAP_NOT_FILED;
    return {
      content: [text(line)],
      structuredContent: { stop: true, gap: { filed: record !== null, trace } },
      ...(record ? {} : { isError: true }),
    };
  };

  const callDoor = async (verb: string, args: Params, tool: McpTool): Promise<ToolResult> => {
    const { control } = await running();
    if (!control) return failed(o.notRunning);
    const warning =
      (await skewOf(control)) === 'differs'
        ? [
            text(
              `Warning: the verb manifest on disk differs from the running ${o.title}'s, so these tools and the skill may not match it.`,
            ),
          ]
        : [];
    const timeoutMs = o.timeoutMs ?? MCP_CALL_TIMEOUT_MS;
    const trace = newTraceId();
    let status = 0;
    let body: unknown;
    try {
      const response = await fetch(doorUrl(control, rpcPath()), {
        method: 'POST',
        headers: {
          authorization: `Bearer ${control.token}`,
          'content-type': 'application/json',
          [PRINCIPAL_HEADER]: principal,
          ...callHeaders({ trace }),
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: ++nextId, method: verb, params: args }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = response.status;
      body = await response.json();
    } catch (error) {
      if ((error as { cause?: { code?: string } }).cause?.code === 'ECONNREFUSED') {
        return failed(o.notRunning);
      }
      const why =
        (error as Error).name === 'TimeoutError'
          ? `did not answer within ${timeoutMs / 1000} s`
          : status > 0
            ? `answered HTTP ${status} with something that is not JSON`
            : `lost its connection (${errorMessage(error)})`;
      return failed(
        `${verb} ${why}. It may still be running or have run: ask its status verb (job.get or system.status) before calling it again.`,
      );
    }
    if (isObject(body) && isObject(body['error'])) {
      const { message, data } = body['error'];
      const mode = isObject(data) ? data['failureMode'] : undefined;
      const said = `${String(mode ?? body['error']['code'])}: ${String(message)}`;
      if (mode !== 'forbidden') return { content: [text(said), ...warning], isError: true };
      const details = isObject(data) ? data['details'] : undefined;
      const instruction =
        isObject(details) && details['permission'] === 'agent-on-word'
          ? MCP_STOP_ON_WORD
          : MCP_STOP_PERSON_ONLY;
      const gap = gapLine(trace, {
        kind: 'refused',
        verb,
        failureMode: 'forbidden',
        what: `call ${verb}`,
        why: GAP_REFUSED_WHY,
        fix: GAP_REFUSED_FIX,
      });
      return {
        content: [text(`${said}\n${instruction}\n${gap.text}`), ...warning],
        structuredContent: {
          failureMode: mode,
          stop: true,
          instruction,
          message: String(message),
          gap: { filed: gap.filed, trace },
        },
        isError: true,
      };
    }
    // A verb with no value answers no `result` at all once it is JSON.
    if (!isObject(body) || body['jsonrpc'] !== '2.0') {
      return failed(`${verb}: unexpected answer from ${o.title} (HTTP ${status}).`);
    }
    const value = body['result'] ?? null;
    return {
      content: [text(JSON.stringify(value)), ...warning],
      ...(tool.outputSchema && isObject(value) ? { structuredContent: value } : {}),
    };
  };

  const callTool = async (params: Params): Promise<ToolResult> => {
    const name = params['name'];
    const args = params['arguments'] ?? {};
    if (!isObject(args)) throw new RpcError(-32602, '"arguments" must be an object');
    if (name === statusTool.name) return status();
    if (name === GAP_TOOL_NAME && o.gaps) return fileAgentGap(args);
    const set = toolSet();
    const tool = set.tools.find((t) => t.name === name);
    if (!tool || !Object.hasOwn(set.verbOf, tool.name)) {
      const trace = newTraceId();
      const named = typeof name === 'string' && /^[A-Za-z][\w.:-]{0,119}$/.test(name);
      const gap = gapLine(trace, {
        kind: 'no-tool',
        missing: named ? `a tool named ${name}` : 'a tool the job needed',
        what: 'call a tool this app does not have',
        why: 'the app has no such tool',
        fix: 'add the verb to the app, or the job is done another way by the person',
      });
      throw new RpcError(-32602, `Unknown tool: ${String(name).slice(0, 120)}. ${gap.text}`, {
        stop: true,
        gap: { filed: gap.filed, trace },
      });
    }
    return callDoor(set.verbOf[tool.name] as string, args, tool);
  };

  // ── the protocol ───────────────────────────────────────────────────────────────────────────────────────────────────

  const run = async (method: string, params: Params): Promise<object> => {
    switch (method) {
      case 'server/discover':
        return {
          supportedVersions: [MCP_PROTOCOL_VERSION],
          capabilities: {
            tools: {},
            resources: {},
            extensions: { [MCP_SKILLS_EXTENSION]: {} },
          },
        };
      case 'tools/list':
        return { tools: listedTools() };
      case 'tools/call':
        return callTool(params);
      case 'skills/list':
        return { skills: skills.map(skillEntry) };
      case 'skills/get': {
        const skill = skills.find((k) => skillUri(k) === params['uri']);
        if (!skill) throw new RpcError(-32602, `Unknown skill: ${String(params['uri'])}`);
        return { skill: skillEntry(skill) };
      }
      case 'resources/list':
        return {
          resources: skills.flatMap((skill) =>
            served(skill).map((f) => ({
              uri: fileUri(skill.name, f.path),
              name: skills.length === 1 ? f.path : `${skill.name}/${f.path}`,
              mimeType: mimeOf(f.path),
            })),
          ),
        };
      case 'resources/read':
        return readResource(params['uri']);
      default:
        return {}; // ping
    }
  };

  const handshake = (params: Params) => {
    const asked = params['protocolVersion'];
    const version = MCP_HANDSHAKE_VERSIONS.find((v) => v === asked) ?? MCP_HANDSHAKE_VERSIONS[0];
    return { protocolVersion: version, capabilities: { tools: {} }, serverInfo: info };
  };

  const answer = async (method: string, params: Params): Promise<object> => {
    if (method === 'initialize') {
      era = 'handshake';
      return handshake(params);
    }
    const meta = isObject(params['_meta']) ? params['_meta'] : {};
    // A ping with no metadata is the handshake era's, allowed before `initialize`.
    if (method === 'ping' && era !== 'per-request' && !(META_VERSION in meta)) return {};
    if (!(era === 'handshake' ? HANDSHAKE : MODERN).has(method)) {
      throw new RpcError(-32601, `Method not found: ${method}`);
    }
    if (era === 'handshake') return run(method, params);
    const version = meta[META_VERSION];
    if (typeof version !== 'string' || !isObject(meta[META_CAPABILITIES])) {
      throw new RpcError(-32602, `_meta needs ${META_VERSION} and ${META_CAPABILITIES}`);
    }
    if (version !== MCP_PROTOCOL_VERSION) {
      throw new RpcError(-32022, 'Unsupported protocol version', {
        supported: [MCP_PROTOCOL_VERSION],
        requested: version,
      });
    }
    era = 'per-request';
    const result = await run(method, params);
    return {
      resultType: 'complete',
      ...result,
      ...(CACHEABLE.has(method) ? CACHE : {}),
      _meta: { [META_SERVER]: info },
    };
  };

  const reply = async (frame: unknown): Promise<unknown> => {
    const fault = (id: unknown, code: number, message: string, data?: unknown) => ({
      jsonrpc: '2.0',
      id,
      error: { code, message, ...(data === undefined ? {} : { data }) },
    });
    if (frame instanceof Unparseable) return fault(null, -32700, 'Parse error');
    if (!isObject(frame)) return fault(null, -32600, 'Not a JSON-RPC 2.0 request');
    const { id, method, params } = frame;
    if (typeof method !== 'string') {
      // The client's reply to something: nothing is due.
      if ('result' in frame || 'error' in frame) return null;
      return fault(id ?? null, -32600, 'Not a JSON-RPC 2.0 request');
    }
    if (id === undefined) return null;
    try {
      return { jsonrpc: '2.0', id, result: await answer(method, isObject(params) ? params : {}) };
    } catch (error) {
      if (error instanceof RpcError) return fault(id, error.code, error.message, error.data);
      return fault(id, -32603, errorMessage(error));
    }
  };

  return {
    async handle(frame) {
      log('in', frame instanceof Unparseable ? frame.line : frame);
      const out = await reply(frame);
      if (out !== null) log('out', out);
      return out;
    },
  };
}

export type StdioOptions = { input?: Readable; output?: Writable };

/** One JSON frame a line, in and out. Resolves when the input ends and every call in flight has been answered. */
export function serveStdio(server: McpServer, io: StdioOptions = {}): Promise<void> {
  const input = io.input ?? process.stdin;
  const output = io.output ?? process.stdout;
  // A client that has gone away: nothing left to tell it.
  output.on('error', () => {});
  const pending = new Set<Promise<void>>();
  const lines = createInterface({ input, crlfDelay: Infinity });
  lines.on('line', (line) => {
    if (line.trim() === '') return;
    let frame: unknown;
    try {
      frame = JSON.parse(line) as unknown;
    } catch {
      frame = new Unparseable(line);
    }
    // Not awaited here: a slow call never holds up a ping or a list.
    const done = server.handle(frame).then((out) => {
      if (out !== null) output.write(`${JSON.stringify(out)}\n`);
    });
    pending.add(done);
    void done.finally(() => pending.delete(done));
  });
  return new Promise((resolve) => {
    lines.on('close', () => void Promise.allSettled([...pending]).then(() => resolve()));
  });
}
