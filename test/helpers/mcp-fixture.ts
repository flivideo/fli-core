import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { authorize, defineCapability, onWordInput } from '../../src/capability.js';
import { writeControlFile } from '../../src/control-file.js';
import { defineFailureCodes } from '../../src/failure-codes.js';
import { createObserver } from '../../src/observer.js';
import { answerJsonRpc, openRpcText, toOpenRpc, type OpenRpcDocument } from '../../src/openrpc.js';
import type { ToolEvent } from '../../src/event-schema.js';
import { staleStamps, stampSkill, writeSkill, type SkillOptions } from '../../src/skill-source.js';

const base = { idempotent: true, confirmationRequired: false, failureModes: [] as string[] };
const read = { ...base, kind: 'query' as const, sideEffects: 'read-only' as const };
const write = { ...base, kind: 'command' as const, sideEffects: 'reversible-write' as const };

export const CAPS = {
  'cut.list': defineCapability({
    ...read,
    description: 'Every cut (GET /api/cuts).',
    input: z.object({ edit: z.string().describe('The edit | by name') }),
    output: z.object({ cuts: z.array(z.string()) }),
    failureModes: ['edit-not-found'],
  }),
  'cut.set': defineCapability({
    ...write,
    idempotent: false,
    description: 'Move one edge.',
    input: z.object({ edit: z.string(), edge: z.enum(['in', 'out']), at: z.number().optional() }),
    output: z.string(),
  }),
  'cut.wipeAll': defineCapability({
    ...write,
    sideEffects: 'destructive',
    description: 'Remove every cut.',
    input: z.object({}),
    output: z.object({}),
    humanOnly: true,
  }),
  'export.start': defineCapability({
    ...write,
    kind: 'task',
    sideEffects: 'external-side-effect',
    expectedDuration: 'slow',
    confirmationRequired: true,
    description: 'Render the edit.',
    input: z.object({ edit: z.string(), overwrite: z.boolean().optional() }),
    output: z.object({ jobId: z.string() }),
    humanOnly: { note: 'overwrite: true', when: (i) => i.overwrite === true },
    failureModes: ['export-exists'],
  }),
  'note.change': defineCapability({
    ...write,
    description: 'Change a note.',
    input: z.object({ id: z.string(), ...onWordInput }),
    output: z.object({}),
    humanOnly: 'agent-on-word',
  }),
  'note.mixed': defineCapability({
    ...write,
    description: 'Change a note, sometimes on word.',
    input: z.object({ hard: z.boolean().optional(), ...onWordInput }),
    output: z.object({}),
    humanOnly: { note: 'hard: true', when: (i) => i.hard === true, state: 'agent-on-word' },
  }),
  'note.either': defineCapability({
    ...write,
    description: 'Takes one of two shapes.',
    input: z.union([z.object({ a: z.string() }), z.object({ b: z.string() })]),
    output: z.object({}),
  }),
  'settings.get': defineCapability({
    ...read,
    description: 'The settings.',
    input: z.object({}),
    output: z.object({ lang: z.string() }),
  }),
  'edit.clean': defineCapability({
    ...write,
    description: 'DEPRECATED, an alias of cut.set.',
    input: z.object({}),
    output: z.object({}),
  }),
};

export const CODES = defineFailureCodes({ 'edit-not-found': -32002, 'export-exists': -32003 });

export function manifest(): OpenRpcDocument {
  const doc = toOpenRpc({
    title: 'Demo',
    version: 'api1',
    servers: [{ name: 'loopback', url: 'http://127.0.0.1:1/api/rpc' }],
    capabilities: CAPS,
    codes: CODES,
  });
  return {
    ...doc,
    methods: doc.methods.map((m) => (m.name === 'edit.clean' ? { ...m, deprecated: true } : m)),
  };
}

export const SKILL = `---
name: demo
description: >
  Edit with Demo.
  Use it for cuts.
---

# Demo

<!-- verbs:begin -->
<!-- verbs:end -->

## Recipes

List the cuts with \`cut.list {edit}\`, then export with \`export.start\`.
Keep \`settings.json\` alone. FliTools has \`flitools:cut.heal\`.

\`\`\`call
cut.set
{"edit": "x", "edge": "in", "at": 1.5}
\`\`\`
`;

export type Project = { root: string; options: SkillOptions };

/** An app repository in a temp folder: manifest, config, a built and stamped skill. */
export function makeProject(skill = SKILL, extra: Record<string, unknown> = {}): Project {
  const root = mkdtempSync(path.join(os.tmpdir(), 'fli-skill-'));
  mkdirSync(path.join(root, 'skill'));
  mkdirSync(path.join(root, 'api'));
  const doc = manifest();
  writeFileSync(path.join(root, 'api', 'openrpc.json'), openRpcText(doc));
  writeFileSync(path.join(root, 'api', 'mcp-proven-shapes.json'), '["cut.list"]\n');
  writeFileSync(path.join(root, 'skill', 'SKILL.md'), skill);
  writeFileSync(
    path.join(root, 'skill', 'skill.config.json'),
    JSON.stringify({
      app: 'demo',
      manifest: 'api/openrpc.json',
      toolsOut: 'api/mcp-tools.json',
      provenShapes: 'api/mcp-proven-shapes.json',
      notVerbs: ['settings.json'],
      ...extra,
    }),
  );
  const options: SkillOptions = {
    app: 'demo',
    manifest: doc,
    dir: path.join(root, 'skill'),
    notVerbs: ['settings.json'],
    toolsFile: path.join(root, 'api', 'mcp-tools.json'),
    provenShapes: ['cut.list'],
  };
  writeSkill(options);
  stampSkill(
    options,
    staleStamps(options).map((s) => s.verb),
  );
  return { root, options };
}

export type Door = {
  url: string;
  controlFile: string;
  events: ToolEvent[];
  seen: { method: string; headers: Record<string, unknown>; params: unknown }[];
  /** What `GET /api/openrpc.json` answers. */
  live: { doc: unknown };
  /** Each request as `METHOD path`. */
  paths: string[];
  close(): Promise<void>;
};

const TOKEN = 'a-secret-token-0123456789';

/** A small app door: bearer token, the JSON-RPC endpoint with the real fence and observer, and the manifest. */
export async function makeDoor(root: string): Promise<Door> {
  const events: ToolEvent[] = [];
  const observer = createObserver({
    owner: 'demo',
    manifest: CAPS,
    publish: (e) => void events.push(e),
  });
  const seen: Door['seen'] = [];
  const live = { doc: manifest() as unknown };
  const paths: string[] = [];
  const server: Server = createServer((req, res) => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(typeof body === 'string' ? body : JSON.stringify(body));
    };
    if (req.method === 'GET') {
      paths.push(`GET ${req.url}`);
      return send(200, live.doc);
    }
    let raw = '';
    req.on('data', (c: Buffer) => (raw += c.toString()));
    req.on('end', () => {
      if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(401, { error: 'no' });
      const body = JSON.parse(raw) as { method: string; params: { edit?: string } };
      seen.push({ method: body.method, headers: req.headers, params: body.params });
      paths.push(`${req.method} ${req.url}`);
      if (body.params.edit === 'slow') return;
      if (body.params.edit === 'html') return send(500, '<html>');
      if (body.params.edit === 'odd') return send(200, { nothing: true });
      if (body.params.edit === 'drop') return void req.socket.destroy();
      const who = String(req.headers['x-fli-principal']);
      void answerJsonRpc(
        body,
        async (name, input) => {
          observer.called(name, input, who);
          const contract = CAPS[name as keyof typeof CAPS];
          const gate = authorize(name, contract, who, input);
          if (!gate.ok) return { ok: false, error: gate.refusal };
          if (name === 'cut.list') return { ok: true, value: { cuts: [String(input['edit'])] } };
          if (name === 'settings.get') return { ok: true, value: { lang: 'en' } };
          return { ok: true, value: undefined };
        },
        { codes: CODES },
      ).then((answer) => send(200, answer));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const controlFile = path.join(root, 'control.json');
  await writeControlFile(controlFile, { port, token: TOKEN, pid: process.pid, version: '1.0.0' });
  return {
    url: `http://127.0.0.1:${port}`,
    controlFile,
    events,
    seen,
    paths,
    live,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
