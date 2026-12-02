import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GapRecord, fileGap, newGap, type GapInput } from '../src/gap.js';
import { appendGap, gapFilePath, gapFileSink } from '../src/gap-file.js';
import { MCP_PROTOCOL_VERSION, createMcpServer, type McpServerOptions } from '../src/mcp-server.js';
import { makeDoor, makeProject, type Door, type Project } from './helpers/mcp-fixture.js';
import { tempDir } from './helpers/fixtures.js';

const input = (extra: Partial<GapInput> = {}): GapInput => ({
  app: 'flicut',
  kind: 'refused',
  verb: 'export.start',
  failureMode: 'forbidden',
  what: 'call export.start',
  why: 'a person must do this',
  fix: 'the person does it',
  principal: 'agent:mcp',
  trace: 'trace-1',
  ids: { project: 'a01-xmen' },
  ...extra,
});

describe('GapRecord', () => {
  it('makes a record with a time and the schema name', () => {
    const r = newGap(input(), () => new Date('2026-12-02T01:00:00Z'));
    expect(r).toMatchObject({
      schema: 'gap-record/1',
      at: '2026-12-02T01:00:00.000Z',
      kind: 'refused',
    });
  });

  it('holds no content: ids only, one short sentence, no control characters, no extra keys', () => {
    expect(() => newGap(input({ ids: { project: 'two words' } }))).toThrow();
    expect(() => newGap(input({ ids: { project: '/Users/x/file' } }))).toThrow();
    expect(() => newGap(input({ what: 'x'.repeat(201) }))).toThrow();
    expect(() => newGap(input({ why: 'a\nb' }))).toThrow();
    expect(() => newGap({ ...input(), result: { secret: 1 } } as GapInput)).toThrow();
    expect(() => newGap(input({ principal: 'someone' }))).toThrow();
    expect(() => newGap(input({ kind: 'broken' as never }))).toThrow();
  });

  it('a no-tool gap names what is missing instead of a verb', () => {
    const r = newGap({
      app: 'flicast',
      kind: 'no-tool',
      missing: 'list takes by project',
      what: 'list the takes of a project',
      why: 'no verb lists takes',
      fix: 'add take.list',
      principal: 'agent:mcp',
      trace: 't',
    });
    expect(r.verb).toBeUndefined();
    expect(r.missing).toBe('list takes by project');
  });

  it('fileGap never throws: a bad input or a sink that fails gives null', () => {
    const got: GapRecord[] = [];
    expect(fileGap((r) => void got.push(r), input())).not.toBeNull();
    expect(fileGap((r) => void got.push(r), input({ what: '' }))).toBeNull();
    expect(
      fileGap(() => {
        throw new Error('disk');
      }, input()),
    ).toBeNull();
    expect(got).toHaveLength(1);
  });
});

describe('appendGap', () => {
  it('appends one JSON line per record under the home, 0600, and checks the record again', async () => {
    const home = await tempDir();
    const file = gapFilePath('flicut', { home });
    expect(file).toBe(path.join(home, '.fli', 'gaps', 'flicut.jsonl'));
    appendGap(file, newGap(input()));
    gapFileSink(file)(newGap(input({ trace: 'trace-2' })));
    const lines = readFileSync(file, 'utf8').trimEnd().split('\n');
    expect(lines).toHaveLength(2);
    expect(GapRecord.parse(JSON.parse(lines[1] as string)).trace).toBe('trace-2');
    expect(() => appendGap(file, { ...newGap(input()), what: 'a\nb' })).toThrow();
    expect(readFileSync(file, 'utf8').trimEnd().split('\n')).toHaveLength(2);
    expect(() => gapFilePath('../x')).toThrow();
  });
});

describe('the MCP adapter files a gap and says stop', () => {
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
    notRunning: 'not running',
    env: {},
    ...extra,
  });
  const meta = {
    'io.modelcontextprotocol/protocolVersion': MCP_PROTOCOL_VERSION,
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  const tool = async (server: ReturnType<typeof createMcpServer>, name: string, args = {}) =>
    (await server.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args, _meta: meta },
    })) as {
      result?: { content: { text: string }[]; structuredContent?: Record<string, unknown> };
      error?: { message: string; data?: Record<string, unknown> };
    };

  it('files a refused gap for a forbidden answer, with the same trace the app saw', async () => {
    const got: GapRecord[] = [];
    const server = createMcpServer(options({ gaps: (r) => void got.push(r) }));
    const { result } = await tool(server, 'export_start', { edit: 'x', overwrite: true });
    expect(got).toHaveLength(1);
    const gap = got[0] as GapRecord;
    expect(gap).toMatchObject({
      app: 'demo',
      kind: 'refused',
      verb: 'export.start',
      principal: 'agent:mcp',
    });
    expect(JSON.stringify(gap)).not.toContain('"edit"');
    expect(result?.content[0]?.text).toContain(`a gap record was filed (trace ${gap.trace})`);
    expect(result?.structuredContent?.['gap']).toEqual({ filed: true, trace: gap.trace });
    expect(door.seen.at(-1)?.headers['x-fli-trace']).toBe(gap.trace);
  });

  it('with no sink, the answer tells the agent to state the gap for the user', async () => {
    const { result } = await tool(createMcpServer(options()), 'export_start', {
      edit: 'x',
      overwrite: true,
    });
    expect(result?.content[0]?.text).toContain('no gap record could be filed here: stop this job');
    expect(result?.structuredContent?.['gap']).toMatchObject({ filed: false });
  });

  it('an unknown tool files a no-tool gap and says stop', async () => {
    const got: GapRecord[] = [];
    const server = createMcpServer(options({ gaps: (r) => void got.push(r) }));
    const { error } = await tool(server, 'cut_teleport');
    expect(error?.message).toMatch(/^Unknown tool: cut_teleport\. a gap record was filed/);
    expect(error?.data).toMatchObject({ stop: true });
    expect(got[0]).toMatchObject({ kind: 'no-tool', missing: 'a tool named cut_teleport' });
    expect(got[0]?.verb).toBeUndefined();
  });

  it('a sink that fails never costs the answer', async () => {
    const server = createMcpServer(
      options({
        gaps: () => {
          throw new Error('disk full');
        },
      }),
    );
    const { result } = await tool(server, 'export_start', { edit: 'x', overwrite: true });
    expect(result?.content[0]?.text).toContain('person-only: stop this job');
    expect(result?.structuredContent?.['gap']).toMatchObject({ filed: false });
  });

  it('writes to a real file through gapFileSink', async () => {
    const home = await tempDir();
    const file = gapFilePath('demo', { home });
    await tool(createMcpServer(options({ gaps: gapFileSink(file) })), 'export_start', {
      edit: 'x',
      overwrite: true,
    });
    expect(existsSync(file)).toBe(true);
    expect(GapRecord.parse(JSON.parse(readFileSync(file, 'utf8')))).toMatchObject({
      kind: 'refused',
    });
  });
});
