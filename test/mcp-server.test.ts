import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as createNetServer, type AddressInfo } from 'node:net';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { Client } from '@modelcontextprotocol/client';
import { SkillsClient } from '@modelcontextprotocol/client/ext/skills';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { writeControlFile } from '../src/control-file.js';
import {
  MCP_PROTOCOL_VERSION,
  MCP_STOP_ON_WORD,
  MCP_STOP_PERSON_ONLY,
  createMcpServer,
  serveStdio,
  type McpServer,
  type McpServerOptions,
} from '../src/mcp-server.js';
import * as entry from '../src/mcp.js';
import { sha256 } from '../src/skill-files.js';
import { flushRollUps } from '../src/rollup.js';
import { assertMcpDrives } from '../src/testing.js';
import { makeDoor, makeProject, type Door, type Project } from './helpers/mcp-fixture.js';

let p: Project;
let door: Door;

beforeEach(async () => {
  p = makeProject();
  door = await makeDoor(p.root);
});
afterEach(async () => {
  await door.close();
  rmSync(p.root, { recursive: true, force: true });
});

const options = (extra: Partial<McpServerOptions> = {}): McpServerOptions => ({
  app: 'demo',
  title: 'Demo',
  version: '1.0.0',
  manifestFile: path.join(p.root, 'api', 'openrpc.json'),
  toolsFile: path.join(p.root, 'api', 'mcp-tools.json'),
  skillDir: p.options.dir,
  controlFile: door.controlFile,
  notRunning: 'Demo is not running; ask the person to start it',
  env: {},
  ...extra,
});

type Reply = {
  jsonrpc: string;
  id: unknown;
  result?: Record<string, never> & Record<string, unknown>;
  error?: { code: number; message: string; data?: unknown };
};

const META = {
  'io.modelcontextprotocol/protocolVersion': MCP_PROTOCOL_VERSION,
  'io.modelcontextprotocol/clientCapabilities': {},
};
let nextId = 0;
const send = async (server: McpServer, method: string, params?: object) =>
  (await server.handle({ jsonrpc: '2.0', id: ++nextId, method, params })) as Reply;
const modern = (server: McpServer, method: string, params: object = {}) =>
  send(server, method, { ...params, _meta: META });
type Tool = { name: string; _meta?: unknown; outputSchema?: unknown };
type Content = { content: { text: string }[]; isError?: boolean; structuredContent?: unknown };
const call = async (server: McpServer, name: string, args?: object) =>
  (await modern(server, 'tools/call', { name, ...(args ? { arguments: args } : {}) }))
    .result as unknown as Content;

describe('the new era (2026-07-28)', () => {
  it('discovers: versions, tools, resources and the skills extension, cacheable', async () => {
    const reply = await modern(createMcpServer(options()), 'server/discover');
    expect(reply.result).toEqual({
      resultType: 'complete',
      supportedVersions: ['2026-07-28'],
      capabilities: {
        tools: {},
        resources: {},
        extensions: { 'io.modelcontextprotocol/skills': {} },
      },
      ttlMs: 60000,
      cacheScope: 'private',
      _meta: {
        'io.modelcontextprotocol/serverInfo': { name: 'demo', title: 'Demo', version: '1.0.0' },
      },
    });
  });

  it('refuses a request without its metadata, and an unknown version', async () => {
    const server = createMcpServer(options());
    expect((await send(server, 'server/discover')).error?.code).toBe(-32602);
    expect((await send(server, 'tools/list', { _meta: {} })).error?.code).toBe(-32602);
    const version = {
      ...META,
      'io.modelcontextprotocol/protocolVersion': '1900-01-01',
    };
    expect((await send(server, 'tools/list', { _meta: version })).error).toMatchObject({
      code: -32022,
      data: { supported: ['2026-07-28'], requested: '1900-01-01' },
    });
    await modern(server, 'tools/list');
    expect((await send(server, 'tools/list')).error?.code).toBe(-32602);
  });

  it('answers -32601 to an unknown method, with or without metadata, and goes on', async () => {
    const server = createMcpServer(options());
    expect((await send(server, 'prompts/list')).error?.code).toBe(-32601);
    expect((await modern(server, 'prompts/list')).error?.code).toBe(-32601);
    expect((await modern(server, 'ping')).result).toMatchObject({ resultType: 'complete' });
  });

  it('lists the tools from the file, plus the status tool', async () => {
    const reply = await modern(createMcpServer(options()), 'tools/list');
    expect(reply.result).toMatchObject({ resultType: 'complete', ttlMs: 60000 });
    const tools = reply.result?.['tools'] as unknown as Tool[];
    expect(tools.map((t) => t.name).slice(-2)).toEqual(['settings_get', 'demo_status']);
    expect(tools.find((t) => t.name === 'export_start')?._meta).toEqual({
      'anthropic/requiresUserInteraction': true,
    });
  });

  it('FLI_MCP_INTERACTION=none turns the forced prompt off', async () => {
    const server = createMcpServer(options({ env: { FLI_MCP_INTERACTION: 'none' } }));
    const tools = (await modern(server, 'tools/list')).result?.['tools'] as unknown as Tool[];
    expect(tools.some((t) => t._meta)).toBe(false);
  });

  it('lists the skill with a digest and size that equal each file', async () => {
    writeFileSync(path.join(p.options.dir, '.hidden'), 'no');
    const server = createMcpServer(options());
    const listed = (await modern(server, 'skills/list')).result as unknown as {
      skills: {
        uri: string;
        frontmatter: Record<string, unknown>;
        resources: { uri: string; digest: string; size: number }[];
      }[];
      cacheScope: string;
    };
    expect(listed.cacheScope).toBe('private');
    const [skill] = listed.skills;
    expect(skill?.uri).toBe('skill://demo/SKILL.md');
    expect(skill?.frontmatter).toEqual({
      name: 'demo',
      description: 'Edit with Demo. Use it for cuts.\n',
    });
    expect(skill?.resources.map((r) => r.uri)).toEqual([
      'skill://demo/SKILL.md',
      'skill://demo/reference/cut.md',
      'skill://demo/reference/edit.md',
      'skill://demo/reference/export.md',
      'skill://demo/reference/note.md',
      'skill://demo/reference/settings.md',
    ]);
    for (const resource of skill?.resources ?? []) {
      const bytes = readFileSync(
        path.join(p.options.dir, resource.uri.replace('skill://demo/', '')),
      );
      expect(resource).toEqual({ uri: resource.uri, digest: sha256(bytes), size: bytes.length });
    }
    const got = await modern(server, 'skills/get', { uri: 'skill://demo/SKILL.md' });
    expect(got.result?.['skill']).toEqual(skill);
    expect(got.result).toMatchObject({ resultType: 'complete', ttlMs: 60000 });
  });

  it('reads the files, and answers -32602 for anything else', async () => {
    const server = createMcpServer(options());
    const read = await modern(server, 'resources/read', { uri: 'skill://demo/SKILL.md' });
    expect(read.result).toMatchObject({
      resultType: 'complete',
      cacheScope: 'private',
      contents: [
        {
          uri: 'skill://demo/SKILL.md',
          mimeType: 'text/markdown',
          text: readFileSync(path.join(p.options.dir, 'SKILL.md'), 'utf8'),
        },
      ],
    });
    writeFileSync(path.join(p.options.dir, 'raw.bin'), Buffer.from([0xff, 0x00]));
    const blob = await modern(server, 'resources/read', { uri: 'skill://demo/raw.bin' });
    expect(blob.result).toMatchObject({ contents: [{ blob: '/wA=', mimeType: 'text/plain' }] });
    const listed = await modern(server, 'resources/list');
    expect(listed.result?.['resources']).toHaveLength(7);
    for (const [method, uri] of [
      ['resources/read', 'skill://demo/skill.lock.json'],
      ['resources/read', 'skill://demo/../api/openrpc.json'],
      ['skills/get', 'skill://other/SKILL.md'],
    ] as const) {
      expect((await modern(server, method, { uri })).error?.code, uri).toBe(-32602);
    }
  });

  it('answers -32603 when its own files are unusable', async () => {
    rmSync(path.join(p.options.dir, 'SKILL.md'));
    const server = createMcpServer(options());
    expect((await modern(server, 'skills/list')).error?.code).toBe(-32603);
    writeFileSync(path.join(p.root, 'api', 'mcp-tools.json'), '{');
    expect((await modern(server, 'tools/list')).error?.code).toBe(-32603);
  });
});

describe('the handshake era', () => {
  const opened = async () => {
    const server = createMcpServer(options());
    const reply = await send(server, 'initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'old', version: '1' },
    });
    return { server, reply };
  };

  it('answers initialize with tools only', async () => {
    const { reply } = await opened();
    expect(reply.result).toEqual({
      protocolVersion: '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'demo', title: 'Demo', version: '1.0.0' },
    });
    const newer = await send(createMcpServer(options()), 'initialize', {
      protocolVersion: '2025-11-25',
    });
    expect(newer.result?.['protocolVersion']).toBe('2025-06-18');
    const older = await send(createMcpServer(options()), 'initialize', {
      protocolVersion: '2024-11-05',
    });
    expect(older.result?.['protocolVersion']).toBe('2024-11-05');
  });

  it('remembers the era: no metadata is asked for, and no new-era field is sent', async () => {
    const { server } = await opened();
    expect(await server.handle({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
    const listed = await send(server, 'tools/list');
    expect(Object.keys(listed.result ?? {})).toEqual(['tools']);
    const withProgress = await send(server, 'tools/call', {
      name: 'settings_get',
      arguments: {},
      _meta: { progressToken: 1 },
    });
    expect(withProgress.result).toEqual({ content: [{ type: 'text', text: '{"lang":"en"}' }] });
    expect((await send(server, 'ping')).result).toEqual({});
    for (const method of ['skills/list', 'resources/read', 'server/discover']) {
      expect((await send(server, method)).error?.code, method).toBe(-32601);
    }
  });

  it('allows a bare ping before initialize', async () => {
    expect((await send(createMcpServer(options()), 'ping')).result).toEqual({});
  });
});

describe('tools/call through the app’s door', () => {
  it('answers the door’s value, sends the token, the principal and a trace', async () => {
    const result = await call(createMcpServer(options()), 'cut_list', { edit: 'x' });
    expect(result).toEqual({
      resultType: 'complete',
      content: [{ type: 'text', text: '{"cuts":["x"]}' }],
      structuredContent: { cuts: ['x'] },
      _meta: expect.anything() as unknown,
    });
    expect(door.seen[0]).toMatchObject({ method: 'cut.list', params: { edit: 'x' } });
    expect(door.seen[0]?.headers).toMatchObject({ 'x-fli-principal': 'agent:mcp' });
    expect(door.seen[0]?.headers['x-fli-trace']).toBeTruthy();
  });

  it('sends only a proven result as structured content; no value is null', async () => {
    const server = createMcpServer(options());
    expect((await call(server, 'settings_get')).structuredContent).toBeUndefined();
    expect((await call(server, 'cut_set', { edit: 'x', edge: 'in' })).content[0]?.text).toBe(
      'null',
    );
  });

  it('passes a refusal on with its failure mode', async () => {
    const result = await call(createMcpServer(options()), 'export_start', {
      edit: 'x',
      overwrite: true,
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toMatch(/^forbidden: export.start is human-only/);
  });

  it('a person-only refusal says stop, in the text and the structured content', async () => {
    const server = createMcpServer(options());
    const result = await call(server, 'export_start', { edit: 'x', overwrite: true });
    const stop = 'person-only: stop this job and tell the user; do not try another way';
    expect(MCP_STOP_PERSON_ONLY).toBe(stop);
    expect(result.content[0]?.text).toContain(`\n${stop}`);
    expect(result.structuredContent).toMatchObject({
      failureMode: 'forbidden',
      stop: true,
      instruction: stop,
      message: expect.stringContaining('export.start is human-only') as unknown,
    });
  });

  it('a missing onWord says stop and ask, not person-only', async () => {
    const result = await call(createMcpServer(options()), 'note_change', { id: 'n1' });
    expect(result.content[0]?.text).toContain(MCP_STOP_ON_WORD);
    expect(result.content[0]?.text).not.toContain('person-only');
    expect(result.structuredContent).toMatchObject({ stop: true, instruction: MCP_STOP_ON_WORD });
  });

  it('another refusal carries no stop signal', async () => {
    const closed = createMcpServer(options({ timeoutMs: 150 }));
    const result = await call(closed, 'cut_list', { edit: 'odd' });
    expect(result.content[0]?.text).not.toContain('stop this job');
    expect(result.structuredContent).toBeUndefined();
  });

  it('calls the route the manifest names, and reads the manifest beside it', async () => {
    const file = path.join(p.root, 'api', 'openrpc.json');
    const doc = JSON.parse(readFileSync(file, 'utf8')) as { servers: { url: string }[] };
    await call(createMcpServer(options()), 'settings_get');
    expect(door.paths).toEqual(['GET /api/openrpc.json', 'POST /api/rpc']);
    door.paths.length = 0;
    (doc.servers[0] as { url: string }).url = 'http://127.0.0.1:{port}/v1/rpc';
    writeFileSync(file, JSON.stringify(doc));
    await call(createMcpServer(options()), 'settings_get');
    expect(door.paths).toEqual(['GET /v1/openrpc.json', 'POST /v1/rpc']);
    door.paths.length = 0;
    writeFileSync(file, JSON.stringify({ ...doc, servers: [] }));
    await call(createMcpServer(options()), 'settings_get');
    expect(door.paths).toEqual(['GET /api/openrpc.json', 'POST /api/rpc']);
  });

  it('prefers the control file’s url, and falls back to its port only without one', async () => {
    const token = (JSON.parse(readFileSync(door.controlFile, 'utf8')) as { token: string }).token;
    const port = Number(new URL(door.url).port);
    const file = path.join(p.root, 'by-url.json');
    // A port nothing answers on: only the url can reach the door.
    await writeControlFile(file, { port: 1, url: `${door.url}/`, token, pid: process.pid });
    const byUrl = await call(createMcpServer(options({ controlFile: file })), 'settings_get');
    expect(byUrl.isError).toBeUndefined();
    await writeControlFile(file, { port, token, pid: process.pid });
    const byPort = await call(createMcpServer(options({ controlFile: file })), 'settings_get');
    expect(byPort.isError).toBeUndefined();
    expect(door.seen).toHaveLength(2);
  });

  it('uses FLI_PRINCIPAL, and refuses a person or a bad name at the start', async () => {
    const server = createMcpServer(
      options({ principal: 'agent:app', env: { FLI_PRINCIPAL: 'agent:builder@mcp' } }),
    );
    await call(server, 'settings_get');
    expect(door.seen[0]?.headers['x-fli-principal']).toBe('agent:builder@mcp');
    for (const who of ['human', 'human:ui', 'david', 'app:flicut', 'app:flitools-ui']) {
      expect(() => createMcpServer(options({ env: { FLI_PRINCIPAL: who } }))).toThrow(
        /may not call/,
      );
      expect(() => createMcpServer(options({ principal: who }))).toThrow(/may not call/);
    }
  });

  it('refuses an unknown tool and arguments that are not an object', async () => {
    const server = createMcpServer(options());
    expect((await modern(server, 'tools/call', { name: 'cut_wipeAll' })).error?.code).toBe(-32602);
    expect(
      (await modern(server, 'tools/call', { name: 'cut_list', arguments: [1] })).error?.code,
    ).toBe(-32602);
    expect(door.seen).toEqual([]);
  });

  it('says the app is not running: no file, a dead process, nothing listening', async () => {
    const absent = createMcpServer(options({ controlFile: path.join(p.root, 'none.json') }));
    const gone = path.join(p.root, 'gone.json');
    await writeControlFile(gone, { port: 1, token: 'x'.repeat(20), pid: 2 ** 22 + 12345 });
    const dead = createMcpServer(options({ controlFile: gone }));
    const quiet = path.join(p.root, 'quiet.json');
    const spare = createNetServer();
    await new Promise<void>((r) => spare.listen(0, '127.0.0.1', r));
    const { port } = spare.address() as AddressInfo;
    await new Promise((r) => spare.close(r));
    await writeControlFile(quiet, { port, token: 'x'.repeat(20), pid: process.pid });
    const closed = createMcpServer(options({ controlFile: quiet }));
    for (const server of [absent, dead, closed]) {
      const result = await call(server, 'cut_list', { edit: 'x' });
      expect(result).toMatchObject({ isError: true });
      expect(result.content[0]?.text).toContain('is not running');
    }
    // The skill and the tools still answer.
    expect((await modern(absent, 'skills/list')).result?.['skills']).toHaveLength(1);
    expect((await modern(absent, 'tools/list')).result?.['tools']).toBeDefined();
    const status = JSON.parse((await call(dead, 'demo_status')).content[0]?.text ?? '') as object;
    expect(status).toMatchObject({ running: false, controlFile: 'stale', manifest: 'unknown' });
  });

  it('tells an unfinished or broken call apart from one that never started', async () => {
    const server = createMcpServer(options({ timeoutMs: 150 }));
    const said = async (edit: string) =>
      (await call(server, 'cut_list', { edit })).content[0]?.text ?? '';
    expect(await said('slow')).toMatch(/did not answer within 0.15 s.*job.get/);
    expect(await said('html')).toContain('HTTP 500 with something that is not JSON');
    expect(await said('odd')).toContain('unexpected answer');
    expect(await said('drop')).toContain('lost its connection');
  });

  it('warns when the manifest on disk is not the running one, and says so in the status', async () => {
    const server = createMcpServer(options());
    const status = async () =>
      JSON.parse((await call(server, 'demo_status')).content[0]?.text ?? '') as object;
    expect(await status()).toMatchObject({ running: true, manifest: 'same', appVersion: '1.0.0' });
    expect((await call(server, 'settings_get')).content).toHaveLength(1);

    door.live.doc = { methods: [] };
    const other = createMcpServer(options());
    const result = await call(other, 'settings_get');
    expect(result.content[1]?.text).toContain('differs from the running Demo');
    expect(
      (await call(other, 'export_start', { edit: 'x', overwrite: true })).content,
    ).toHaveLength(2);
    expect(JSON.parse((await call(other, 'demo_status')).content[0]?.text ?? '')).toMatchObject({
      manifest: 'differs',
    });
    rmSync(path.join(p.root, 'api', 'openrpc.json'));
    expect(JSON.parse((await call(other, 'demo_status')).content[0]?.text ?? '')).toMatchObject({
      manifest: 'unknown',
    });
  });

  it('logs every frame, and never the token', async () => {
    mkdirSync(path.join(p.root, 'logs'));
    const logFile = path.join(p.root, 'logs', 'mcp.jsonl');
    const server = createMcpServer(options({ logFile }));
    await call(server, 'cut_list', { edit: 'a-secret-token-0123456789' });
    await server.handle({ jsonrpc: '2.0', method: 'notifications/cancelled' });
    const lines = readFileSync(logFile, 'utf8').trim().split('\n');
    expect(lines.map((l) => (JSON.parse(l) as { dir: string }).dir)).toEqual(['in', 'out', 'in']);
    expect(lines[1]).toContain('<token>');
    expect(lines[1]).not.toContain('a-secret-token');
    const nowhere = createMcpServer(options({ logFile: path.join(p.root, 'no', 'dir', 'x') }));
    expect((await send(nowhere, 'ping')).result).toEqual({});
  });

  it('passes the test kit', async () => {
    flushRollUps();
    await expect(
      assertMcpDrives({
        server: createMcpServer(options()),
        readVerb: 'settings.get',
        humanOnlyCall: { tool: 'export_start', input: { edit: 'x', overwrite: true } },
        recorder: { events: door.events, publish: (e) => void door.events.push(e) },
      }),
    ).resolves.toBeUndefined();
  });

  it('the test kit says what did not hold', async () => {
    const recorder = { events: door.events, publish: () => {} };
    const drive = (extra: object, server = createMcpServer(options())) =>
      assertMcpDrives({
        server,
        readVerb: 'settings.get',
        humanOnlyCall: { tool: 'export_start', input: { edit: 'x', overwrite: true } },
        recorder,
        ...extra,
      });
    await expect(drive({ readVerb: 'no.verb' })).rejects.toThrow(/no tool no_verb/);
    await expect(
      drive({ humanOnlyCall: { tool: 'export_start', input: { edit: 'x' } } }),
    ).rejects.toThrow(/not refused forbidden/);
    const real = createMcpServer(options());
    const quiet: McpServer = {
      handle: async (frame) => {
        const out = JSON.stringify(await real.handle(frame));
        return JSON.parse(out.replaceAll(MCP_STOP_PERSON_ONLY, 'try again')) as unknown;
      },
    };
    await expect(drive({}, quiet)).rejects.toThrow(/does not tell the agent to stop/);
    await expect(
      drive({}, createMcpServer(options({ controlFile: '/nonexistent' }))),
    ).rejects.toThrow(/assertMcpDrives/);
    await expect(
      drive({}, { handle: async () => ({ error: { message: 'down' } }) }),
    ).rejects.toThrow(/down/);
  });
});

describe('stdio', () => {
  it('answers a line a frame, survives rubbish, and ends with its input', async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    let written = '';
    output.on('data', (c: Buffer) => (written += c.toString()));
    const done = serveStdio(createMcpServer(options()), { input, output });
    input.write('not json\n\n[]\n{"id":9}\n{"jsonrpc":"2.0","id":3,"result":{}}\n');
    input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'nope' })}\n`);
    input.end(
      `${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'settings_get', _meta: META } })}\n`,
    );
    await done;
    const replies = written
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as Reply);
    expect(replies.map((r) => [r.id, r.error?.code])).toEqual(
      expect.arrayContaining([
        [null, -32700],
        [null, -32600],
        [9, -32600],
        [1, -32601],
        [2, undefined],
      ]),
    );
    expect(replies).toHaveLength(5);
  });
});

describe('the official SDK client, as an independent reading of our frames', () => {
  const connect = async (mode: 'legacy' | 'auto') => {
    const server = createMcpServer(options());
    const client = new Client({ name: 'check', version: '1' }, { versionNegotiation: { mode } });
    const transport: Parameters<Client['connect']>[0] = {
      async start() {},
      async send(message) {
        const reply = await server.handle(JSON.parse(JSON.stringify(message)));
        if (reply) queueMicrotask(() => transport.onmessage?.(reply as never));
      },
      async close() {
        transport.onclose?.();
      },
    };
    await client.connect(transport);
    return client;
  };

  it('new era: discovers, lists tools, loads and verifies every skill file, calls a verb', async () => {
    const client = await connect('auto');
    expect(client.getNegotiatedProtocolVersion()).toBe(MCP_PROTOCOL_VERSION);
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toContain('cut_list');
    const skills = new SkillsClient(client);
    expect(skills.supported).toBe(true);
    const { skills: entries } = await skills.list();
    const entry = entries[0];
    if (!entry || !Array.isArray(entry.resources)) throw new Error('no skill entry');
    for (const resource of entry.resources) {
      expect((await skills.read(entry, resource.uri)).verified).toBe(true);
    }
    expect((await skills.get(entry.uri)).skill).toEqual(entry);
    const result = await client.callTool({ name: 'cut_list', arguments: { edit: 'x' } });
    expect(result.structuredContent).toEqual({ cuts: ['x'] });
    await client.close();
  });

  it('old era: connects, lists tools, calls a verb', async () => {
    const client = await connect('legacy');
    expect(client.getNegotiatedProtocolVersion()).toBe('2025-06-18');
    expect((await client.listTools()).tools.length).toBeGreaterThan(3);
    const result = await client.callTool({ name: 'settings_get', arguments: {} });
    expect(result.content).toEqual([{ type: 'text', text: '{"lang":"en"}' }]);
    await client.close();
  });
});

describe('the package entry', () => {
  it('exports the three modules', () => {
    for (const name of [
      'toMcpTools',
      'mcpToolName',
      'createMcpServer',
      'serveStdio',
      'buildSkill',
      'checkSkill',
      'stampSkill',
      'renderVerbReference',
      'parseFrontmatter',
    ]) {
      expect(entry, name).toHaveProperty(name);
    }
  });
});
