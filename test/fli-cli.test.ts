/**
 * `fli`: one CLI for every Fli app, read from the running app's manifest. Every test runs against a stub door on a
 * loopback port with its control file in a temp root (FLI_APPS_ROOT), never a real app.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  FLI_EXIT,
  coerceFlag,
  controlFileFor,
  findVerb,
  humanLines,
  inputFor,
  parseFliArgs,
  readManifest,
  runFli,
  typeWords,
  type FliManifest,
  type FliMethod,
} from '../src/fli-cli.js';
import { MCP_STOP_ON_WORD, MCP_STOP_PERSON_ONLY } from '../src/mcp-server.js';

const TOKEN = 'a'.repeat(32);

const MANIFEST = {
  openrpc: '1.3.2',
  info: { title: 'Stub', version: '1.2.3' },
  servers: [{ name: 'loopback', url: 'http://127.0.0.1:{port}/v1/rpc' }],
  methods: [
    {
      name: 'system.status',
      summary: 'Is it up. More words here.',
      params: [],
      'x-kind': 'query',
      'x-side-effects': 'read-only',
      'x-human-only': false,
      'x-principals': ['agent', 'cli'],
      'x-failure-modes': [],
    },
    {
      name: 'zoom.add',
      summary: 'Add a zoom.',
      params: [
        { name: 'start', required: true, schema: { type: 'integer' } },
        { name: 'level', required: false, schema: { type: 'number' } },
        { name: 'aspect', required: false, schema: { enum: ['16:9', '9:16'] } },
        { name: 'label', required: false, schema: { type: 'string' }, description: 'A name.' },
        { name: 'snap', required: false, schema: { type: 'boolean' } },
        { name: 'tags', required: false, schema: { type: 'array', items: { type: 'string' } } },
        { name: 'box', required: false, schema: { type: 'object', properties: { w: {}, h: {} } } },
        { name: 'note', required: false, schema: { type: ['string', 'null'] } },
      ],
      'x-kind': 'command',
      'x-side-effects': 'reversible-write',
      'x-human-only': false,
      'x-principals': ['agent', 'cli'],
      'x-failure-modes': ['overlap'],
      'x-aliases': ['zoom.create'],
      'x-call-options': [{ name: 'dryRun', schema: { type: 'boolean' } }],
    },
    {
      name: 'slice.setSpeed',
      summary: 'Set a speed.',
      params: [{ name: 'speed', required: true, schema: { type: 'number' } }],
      'x-kind': 'command',
      'x-side-effects': 'reversible-write',
      'x-human-only': false,
      'x-principals': ['agent'],
      'x-failure-modes': [],
    },
    {
      name: 'project.delete',
      summary: 'Delete a project.',
      params: [],
      'x-kind': 'command',
      'x-side-effects': 'destructive',
      'x-human-only': true,
      'x-permission': 'human',
      'x-principals': ['human'],
      'x-failure-modes': [],
    },
    {
      name: 'brand.set',
      summary: 'Change a brand setting.',
      params: [
        { name: 'change', required: true, schema: { type: 'string' } },
        { name: 'onWord', required: false, schema: { type: 'object' } },
      ],
      'x-kind': 'command',
      'x-side-effects': 'reversible-write',
      'x-human-only': false,
      'x-permission': 'agent-on-word',
      'x-principals': ['agent'],
      'x-failure-modes': [],
    },
    {
      name: 'job.fail',
      summary: 'Always refused.',
      params: [],
      'x-side-effects': 'read-only',
      'x-human-only': { when: 'always, for the test' },
      'x-principals': ['agent'],
      'x-failure-modes': ['forbidden'],
    },
  ],
};

type Seen = { method: string; params: unknown; principal: unknown; auth: unknown; url: string };

/** A stub door. `mode` picks how it answers discovery. */
function stubDoor(mode: 'discover' | 'openrpc-only' | 'envelope' = 'discover') {
  const seen: Seen[] = [];
  const read = (req: IncomingMessage) =>
    new Promise<string>((resolve) => {
      let body = '';
      req.on('data', (c: Buffer) => (body += c.toString()));
      req.on('end', () => resolve(body));
    });
  const server: Server = createServer((req, res) => {
    void (async () => {
      const send = (status: number, body: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      };
      if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(401, { error: 'token' });
      if (req.method === 'GET' && req.url === '/v1/openrpc.json') return send(200, MANIFEST);
      if (req.method !== 'POST' || req.url !== '/v1/rpc') return send(404, { error: 'no route' });
      const rpc = JSON.parse(await read(req)) as { id: number; method: string; params: unknown };
      seen.push({
        method: rpc.method,
        params: rpc.params,
        principal: req.headers['x-fli-principal'],
        auth: req.headers.authorization,
        url: req.url,
      });
      const ok = (result: unknown) => send(200, { jsonrpc: '2.0', id: rpc.id, result });
      const fail = (failureMode: string, message: string, details?: unknown) =>
        send(200, {
          jsonrpc: '2.0',
          id: rpc.id,
          error: { code: -32000, message, data: { failureMode, ...(details ? { details } : {}) } },
        });
      if (rpc.method === 'rpc.discover') {
        return mode === 'openrpc-only'
          ? send(200, { jsonrpc: '2.0', id: rpc.id, error: { code: -32601, message: 'no' } })
          : ok(MANIFEST);
      }
      if (rpc.method === 'system.status') {
        return ok(
          mode === 'envelope'
            ? { ok: true, value: { up: true } }
            : { up: true, jobs: [{ id: 'j1', state: 'done', meta: { n: 1 } }] },
        );
      }
      if (rpc.method === 'zoom.add') return ok({ added: rpc.params });
      if (rpc.method === 'job.fail')
        return fail('forbidden', 'a person must', { permission: 'agent-on-word' });
      if (rpc.method === 'slice.setSpeed') return fail('overlap', 'it overlaps', { at: 5 });
      if (rpc.method === 'brand.set')
        return ok({ ok: false, error: { failureMode: 'stale', message: 'moved on' } });
      return fail('unknown-capability', `no ${rpc.method}`);
    })();
  });
  return { server, seen };
}

const listen = (server: Server) =>
  new Promise<number>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve((server.address() as AddressInfo).port)),
  );

let root = '';
const env = () => ({ FLI_APPS_ROOT: root, HOME: root });
function writeControl(app: string, control: Record<string, unknown>, dir = join(root, app)) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'control.json'), JSON.stringify(control));
}

async function run(argv: string[], extraEnv: Record<string, string> = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runFli(argv, {
    env: { ...env(), ...extraEnv },
    out: (l) => out.push(l),
    err: (l) => err.push(l),
  });
  return { code, out: out.join('\n'), err: err.join('\n') };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'fli-cli-'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('argv', () => {
  it('reads --k v, --k=v, bare flags, repeats and words', () => {
    const a = parseFliArgs([
      'zoom',
      'add',
      '--start',
      '5',
      '--label=hi',
      '--snap',
      '--tags',
      'a',
      '--tags',
      'b',
    ]);
    expect(a.words).toEqual(['zoom', 'add']);
    expect(Object.fromEntries(a.flags)).toEqual({
      start: '5',
      label: 'hi',
      snap: true,
      tags: ['a', 'b'],
    });
  });
  it('--json before an object is the input; bare it asks for JSON output', () => {
    expect(parseFliArgs(['x', '--json', '{"a":1}']).jsonInput).toBe('{"a":1}');
    expect(parseFliArgs(['x', '--json={"a":1}']).jsonInput).toBe('{"a":1}');
    const bare = parseFliArgs(['x', '--json', 'y']);
    expect(bare.jsonInput).toBeUndefined();
    expect(bare.words).toEqual(['x', 'y']);
    expect(bare.flags.get('json')).toBe(true);
  });
  it('words after -- stay words', () => {
    expect(parseFliArgs(['a', '--', '--b']).words).toEqual(['a', '--b']);
  });
});

describe('types from the manifest', () => {
  const m = readManifest(MANIFEST) as FliManifest;
  const zoom = findVerb(m, ['zoom', 'add']) as FliMethod;
  it('coerces each flag by its schema', () => {
    const r = inputFor(
      zoom,
      parseFliArgs([
        '--start',
        '5',
        '--level',
        '1.5',
        '--aspect',
        '9:16',
        '--label',
        '2024',
        '--snap',
        '--tags',
        'x',
        '--box',
        '{"w":1,"h":2}',
        '--note',
        'null',
        '--dry-run',
      ]),
    );
    expect(r).toEqual({
      ok: true,
      input: {
        start: 5,
        level: 1.5,
        aspect: '9:16',
        label: '2024',
        snap: true,
        tags: ['x'],
        box: { w: 1, h: 2 },
        note: null,
        dryRun: true,
      },
    });
  });
  it('refuses wrong types, unknown flags and missing required ones', () => {
    expect(inputFor(zoom, parseFliArgs(['--start', '1.5']))).toMatchObject({
      ok: false,
      why: expect.stringContaining('--start'),
    });
    expect(inputFor(zoom, parseFliArgs(['--start', 'x']))).toMatchObject({ ok: false });
    expect(inputFor(zoom, parseFliArgs(['--start', '1', '--aspect', '4:3']))).toMatchObject({
      ok: false,
      why: expect.stringContaining('one of'),
    });
    expect(inputFor(zoom, parseFliArgs(['--start', '1', '--bogus', '1']))).toMatchObject({
      ok: false,
      why: expect.stringContaining('--bogus'),
    });
    expect(inputFor(zoom, parseFliArgs([]))).toMatchObject({
      ok: false,
      why: expect.stringContaining('needs --start'),
    });
    expect(inputFor(zoom, parseFliArgs(['--start', '1', '--label']))).toMatchObject({
      ok: false,
      why: expect.stringContaining('needs a value'),
    });
    expect(
      inputFor(zoom, parseFliArgs(['--start', '1', '--level', '1', '--level', '2'])),
    ).toMatchObject({ ok: false, why: expect.stringContaining('more than once') });
    expect(inputFor(zoom, parseFliArgs(['--start', '1', '--box', '{bad']))).toMatchObject({
      ok: false,
    });
  });
  it('--json gives the whole input; flags win; --no-x is false', () => {
    expect(
      inputFor(
        zoom,
        parseFliArgs(['--json', '{"start":1,"label":"a"}', '--label', 'b', '--no-snap']),
      ),
    ).toEqual({
      ok: true,
      input: { start: 1, label: 'b', snap: false },
    });
    expect(inputFor(zoom, parseFliArgs(['--json', '{nope'])).ok).toBe(false);
    expect(inputFor(zoom, parseFliArgs(['--json', '{"a":1}', '--x', '1'])).ok).toBe(false);
  });
  it('a schema that says nothing takes JSON or text', () => {
    expect(coerceFlag({}, '3')).toEqual({ ok: true, value: 3 });
    expect(coerceFlag({}, 'hi')).toEqual({ ok: true, value: 'hi' });
    expect(coerceFlag({ anyOf: [{ type: 'number' }, { type: 'string' }] }, '7')).toEqual({
      ok: true,
      value: 7,
    });
    expect(coerceFlag({ type: 'array', items: { type: 'integer' } }, ['1', '2'])).toEqual({
      ok: true,
      value: [1, 2],
    });
    expect(coerceFlag({ type: 'array', items: { type: 'integer' } }, '[1,2]')).toEqual({
      ok: true,
      value: [1, 2],
    });
    expect(coerceFlag({ type: 'array', items: { type: 'integer' } }, 'x')).toMatchObject({
      ok: false,
    });
  });
  it('says a type in words', () => {
    expect(
      typeWords({
        anyOf: [{ enum: ['a', 'b'] }, { type: 'object', properties: { w: {}, h: {} } }],
      }),
    ).toBe('a|b|{w,h}');
    expect(typeWords({ type: ['string', 'null'] })).toBe('string|null');
    expect(typeWords({ type: 'array', items: { type: 'string' } })).toBe('string[]');
    expect(typeWords({ const: 'x' })).toBe('x');
    expect(typeWords(null)).toBe('');
  });
  it('finds a verb by name, old name, or words without case or dashes', () => {
    expect(findVerb(m, ['zoom.create'])?.name).toBe('zoom.add');
    expect(findVerb(m, ['slice', 'set-speed'])?.name).toBe('slice.setSpeed');
    expect(findVerb(m, [])).toBeUndefined();
    expect(readManifest({ nope: 1 })).toBeNull();
    expect(readManifest({ methods: [null, { name: 'a.b' }] })?.methods.map((x) => x.name)).toEqual([
      'a.b',
    ]);
  });
  it('prints a value for a person', () => {
    expect(humanLines({ a: 1, b: { c: [] }, d: ['x'] })).toEqual([
      'a: 1',
      'b:',
      '  c:',
      '    (none)',
      'd:',
      '  - x',
    ]);
  });
  it('an app may move its own folder with <APP>_HOME', () => {
    expect(controlFileFor('flicast', { FLICAST_HOME: '/x', FLI_APPS_ROOT: '/r' })).toBe(
      '/x/control.json',
    );
    expect(controlFileFor('fli-chat', { FLI_APPS_ROOT: '/r' })).toBe('/r/fli-chat/control.json');
  });
});

describe('against a running stub app', () => {
  let door: ReturnType<typeof stubDoor>;
  let port = 0;
  beforeAll(async () => {
    door = stubDoor();
    port = await listen(door.server);
  });
  afterAll(() => door.server.close());
  beforeEach(() => {
    door.seen.length = 0;
    writeControl('flistub', { port, token: TOKEN, pid: process.pid, version: '1.2.3' });
  });

  it('fli apps lists it from its control file, and a stale one as stale', async () => {
    writeControl('flidead', { port: 1, token: TOKEN, pid: 2 ** 22 + 7 });
    writeControl('notes', { other: true }); // not a door: skipped
    mkdirSync(join(root, 'Some App'));
    const r = await run(['apps']);
    expect(r.code).toBe(FLI_EXIT.ok);
    expect(r.out).toMatch(/flistub\s+running\s+port \d+/);
    expect(r.out).toMatch(/flidead\s+stale/);
    expect(r.out).not.toContain('notes');
    const j = await run(['apps', '--json']);
    expect(JSON.parse(j.out)).toEqual([
      expect.objectContaining({ app: 'flidead', running: false, state: 'stale' }),
      expect.objectContaining({ app: 'flistub', running: true, port, version: '1.2.3' }),
    ]);
    expect(door.seen).toEqual([]); // fli apps calls no door
  });

  it('fli apps with nothing running', async () => {
    rmSync(join(root, 'flistub'), { recursive: true });
    expect((await run(['apps'])).out).toContain('none is running');
    expect((await run(['apps'], { FLI_APPS_ROOT: join(root, 'missing') })).code).toBe(0);
  });

  it('help lists the live verbs, by family, with the fences marked', async () => {
    const r = await run(['stub', 'help']);
    expect(r.code).toBe(FLI_EXIT.ok);
    expect(r.out).toContain('Stub 1.2.3 · 6 of 6 verbs');
    expect(r.out).toMatch(/★ project delete/);
    expect(r.out).toMatch(/✋ brand set/);
    expect(r.out).toMatch(/☆ job fail/);
    expect(r.out).toMatch(/slice set-speed/);
    expect(door.seen[0]).toMatchObject({
      method: 'rpc.discover',
      principal: 'cli',
      auth: `Bearer ${TOKEN}`,
    });
  });

  it('help <family> and help <family> <verb>', async () => {
    const fam = await run(['flistub', 'help', 'zoom']);
    expect(fam.out).toContain('1 of 6 verbs');
    const verb = await run(['stub', 'help', 'zoom', 'add']);
    expect(verb.out).toContain('fli flistub zoom add   (zoom.add)');
    expect(verb.out).toMatch(/--start:integer/);
    expect(verb.out).toMatch(/--label\?:string\s+A name\./);
    expect(verb.out).toContain('call options: --dry-run?:boolean');
    expect(verb.out).toContain('refusals: overlap');
    expect(verb.out).toContain('old names: zoom.create');
    const fenced = await run(['stub', 'help', 'project', 'delete']);
    expect(fenced.out).toContain('★ person-only');
    expect((await run(['stub', 'help', 'brand.set'])).out).toContain('✋ needs --on-word');
    expect((await run(['stub', 'help', 'job', 'fail'])).out).toContain(
      '☆ person-only when: always',
    );
    expect(JSON.parse((await run(['stub', 'help', 'zoom', 'add', '--json'])).out).name).toBe(
      'zoom.add',
    );
    expect(JSON.parse((await run(['stub', 'help', '--json'])).out)).toHaveLength(6);
    expect((await run(['stub', 'help', 'nope'])).code).toBe(FLI_EXIT.usage);
    expect((await run(['stub'])).code).toBe(FLI_EXIT.usage);
    expect((await run(['stub', 'zoom', '--help'])).code).toBe(FLI_EXIT.ok);
  });

  it('calls a read-only verb and prints its value', async () => {
    const r = await run(['stub', 'system', 'status']);
    expect(r.code).toBe(FLI_EXIT.ok);
    expect(r.out).toContain('up: true');
    expect(r.out).toContain('- id=j1  state=done');
    expect(r.err).toBe(''); // a read says nothing on stderr
    const j = await run(['stub', 'system.status', '--json']);
    expect(JSON.parse(j.out)).toEqual({
      ok: true,
      value: { up: true, jobs: [{ id: 'j1', state: 'done', meta: { n: 1 } }] },
    });
  });

  it('calls a writing verb with typed input under the caller, and says who on stderr', async () => {
    const r = await run([
      'stub',
      'zoom',
      'add',
      '--start',
      '5',
      '--level',
      '2',
      '--as',
      'agent:tester',
    ]);
    expect(r.code).toBe(FLI_EXIT.ok);
    expect(r.err).toContain('zoom.add as agent:tester');
    const call = door.seen.find((s) => s.method === 'zoom.add');
    expect(call).toMatchObject({
      params: { start: 5, level: 2 },
      principal: 'agent:tester',
      url: '/v1/rpc',
    });
    const env2 = await run(['stub', 'zoom', 'create', '--start', '1'], {
      FLI_PRINCIPAL: 'agent:env',
    });
    expect(env2.code).toBe(0);
    expect(door.seen.at(-1)?.principal).toBe('agent:env');
    expect((await run(['stub', 'zoom', 'add', '--start', '1'])).err).toContain(
      'pass --as agent:<name>',
    );
  });

  it('--json input', async () => {
    const r = await run(['stub', 'zoom', 'add', '--json', '{"start":9}']);
    expect(JSON.parse(r.out)).toEqual({ ok: true, value: { added: { start: 9 } } });
  });

  it('a refusal exits 1 with its failure mode and details', async () => {
    const r = await run(['stub', 'slice', 'set-speed', '--speed', '2']);
    expect(r.code).toBe(FLI_EXIT.appError);
    expect(r.err).toContain('overlap: it overlaps');
    expect(r.err).toContain('"at": 5');
    const j = await run(['stub', 'slice', 'set-speed', '--speed', '2', '--json']);
    expect(JSON.parse(j.out)).toEqual({
      ok: false,
      error: { failureMode: 'overlap', message: 'it overlaps', code: -32000, details: { at: 5 } },
    });
    const env = await run(['stub', 'brand', 'set', '--change', 'x', '--on-word', '{"quote":"q"}']);
    expect(env.code).toBe(FLI_EXIT.appError);
    expect(env.err).toContain('stale: moved on');
    expect(
      JSON.parse(
        (await run(['stub', 'brand', 'set', '--change', 'x', '--on-word', '{}', '--json'])).out,
      ).ok,
    ).toBe(false);
  });

  it('a forbidden answer carries the stop line', async () => {
    const r = await run(['stub', 'job', 'fail']);
    expect(r.code).toBe(FLI_EXIT.appError);
    expect(r.err).toContain(MCP_STOP_ON_WORD);
    expect(JSON.parse((await run(['stub', 'job', 'fail', '--json'])).out).error.stop).toBe(true);
  });

  it('fences: a person-only verb, an on-word verb without the words, and --read-only are refused before sending', async () => {
    const person = await run(['stub', 'project', 'delete']);
    expect(person.code).toBe(FLI_EXIT.appError);
    expect(person.err).toContain(MCP_STOP_PERSON_ONLY);
    expect(
      JSON.parse((await run(['stub', 'project', 'delete', '--json'])).out).error.failureMode,
    ).toBe('forbidden');
    const word = await run(['stub', 'brand', 'set', '--change', 'x']);
    expect(word.code).toBe(FLI_EXIT.appError);
    expect(word.err).toContain(MCP_STOP_ON_WORD);
    const ro = await run(['stub', 'zoom', 'add', '--start', '1', '--read-only']);
    expect(ro.code).toBe(FLI_EXIT.usage);
    expect((await run(['stub', 'system', 'status', '--read-only'])).code).toBe(0);
    expect(door.seen.filter((s) => s.method !== 'rpc.discover').map((s) => s.method)).toEqual([
      'system.status',
    ]);
  });

  it('no caller may claim a person or an app', async () => {
    expect((await run(['stub', 'system', 'status', '--as', 'human:david'])).code).toBe(
      FLI_EXIT.usage,
    );
    expect((await run(['stub', 'system', 'status', '--as', 'app:flicut'])).code).toBe(
      FLI_EXIT.usage,
    );
    expect((await run(['stub', 'system', 'status', '--as', 'not a name'])).code).toBe(
      FLI_EXIT.usage,
    );
    expect(door.seen).toEqual([]);
  });

  it('usage errors exit 2', async () => {
    expect((await run([])).code).toBe(FLI_EXIT.usage);
    expect((await run(['help'])).code).toBe(FLI_EXIT.ok);
    expect((await run(['--help'])).out).toContain('usage: fli apps');
    expect((await run(['stub', 'nope', 'verb'])).code).toBe(FLI_EXIT.usage);
    const fam = await run(['stub', 'zoom']);
    expect(fam.code).toBe(FLI_EXIT.usage);
    const notVerb = await run(['stub', 'zoom', 'x']);
    expect(notVerb.err).toContain('has no verb');
    const half = await run(['stub', 'slice']);
    expect(half.err).toContain('fli flistub slice set-speed');
    const typed = await run(['stub', 'zoom', 'add', '--start', 'soon']);
    expect(typed.code).toBe(FLI_EXIT.usage);
    expect(typed.err).toContain('--start: expected integer');
  });

  it('a verb whose manifest lists no flags takes them untyped, and says so', async () => {
    const r = await run(['stub', 'system', 'status', '--path', '/x', '--n', '3']);
    expect(r.code).toBe(0);
    expect(r.err).toContain(
      'lists no flags for system.status; --path --n sent as typed, unchecked',
    );
    expect(door.seen.at(-1)?.params).toEqual({ path: '/x', n: 3 });
  });

  it('--control names the file directly', async () => {
    const file = join(root, 'elsewhere.json');
    writeFileSync(file, JSON.stringify({ port, token: TOKEN, pid: process.pid }));
    expect((await run(['anything', 'system', 'status', '--control', file])).code).toBe(0);
  });
});

describe('finding the manifest', () => {
  it('falls back to the openrpc.json beside the door', async () => {
    const door = stubDoor('openrpc-only');
    const port = await listen(door.server);
    writeControl('flifall', { port, token: TOKEN, url: `http://127.0.0.1:${port}` });
    const r = await run(['fall', 'system', 'status']);
    door.server.close();
    expect(r.code).toBe(0);
    expect(door.seen.map((s) => s.method)).toEqual(['rpc.discover', 'system.status']);
  });

  it('unwraps a door that answers the envelope inside result', async () => {
    const door = stubDoor('envelope');
    const port = await listen(door.server);
    writeControl('flienv', { port, token: TOKEN });
    const r = await run(['env', 'system', 'status', '--json']);
    door.server.close();
    expect(JSON.parse(r.out)).toEqual({ ok: true, value: { up: true } });
  });

  it('an app that answers but serves no manifest is an app error', async () => {
    const server = createServer((_req, res) => {
      res.writeHead(404);
      res.end('nope');
    });
    const port = await listen(server);
    writeControl('flibare', { port, token: TOKEN });
    const r = await run(['bare', 'help']);
    server.close();
    expect(r.code).toBe(FLI_EXIT.appError);
    expect(r.err).toContain('gave a manifest');
  });
});

describe('an app that is down answers "not running", never a crash', () => {
  it('no control file', async () => {
    const r = await run(['cut', 'help']);
    expect(r.code).toBe(FLI_EXIT.notRunning);
    expect(r.err).toContain('cut is not running');
    expect(r.err).toContain(join(root, 'flicut', 'control.json'));
    expect((await run(['Bad_Name', 'help'])).code).toBe(FLI_EXIT.notRunning);
  });
  it('a stale control file', async () => {
    writeControl('flicut', { port: 1, token: TOKEN, pid: 2 ** 22 + 7 });
    const r = await run(['cut', 'help']);
    expect(r.code).toBe(FLI_EXIT.notRunning);
    expect(r.err).toContain('which is not running');
  });
  it('an unreadable control file', async () => {
    mkdirSync(join(root, 'flicut'));
    writeFileSync(join(root, 'flicut', 'control.json'), '{oops');
    expect((await run(['cut', 'help'])).err).toContain('cannot be read');
  });
  it('a control file whose port answers nothing', async () => {
    const server = createServer();
    const port = await listen(server);
    await new Promise((r) => server.close(r));
    writeControl('flicut', { port, token: TOKEN, pid: process.pid });
    const r = await run(['flicut', 'system', 'status']);
    expect(r.code).toBe(FLI_EXIT.notRunning);
    expect(r.err).toContain('nothing answers');
  });
  it('a door that stops answering mid-call, or answers garbage', async () => {
    let mode: 'destroy' | 'garbage' = 'destroy';
    const server = createServer((req, res) => {
      let body = '';
      req.on('data', (c: Buffer) => (body += c.toString()));
      req.on('end', () => {
        if (body.includes('rpc.discover')) {
          res.writeHead(200, { 'content-type': 'application/json' });
          return res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: MANIFEST }));
        }
        if (mode === 'destroy') return req.socket.destroy();
        res.writeHead(200);
        res.end('not json');
      });
    });
    const port = await listen(server);
    writeControl('flicut', { port, token: TOKEN });
    const lost = await run(['flicut', 'system', 'status']);
    mode = 'garbage';
    const garbage = await run(['flicut', 'system', 'status']);
    server.close();
    // The call was sent before the socket went: it may have run, so never "not running" (exit 3 invites a retry).
    expect(lost.code).toBe(FLI_EXIT.appError);
    expect(lost.err).toContain('may still be running or have run');
    expect(garbage.code).toBe(FLI_EXIT.appError);
    expect(garbage.err).toContain('unexpected answer');
  });
  it('a call that takes too long', async () => {
    let calls = 0;
    const server = createServer((_req, res) => {
      if (calls++ === 0) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: MANIFEST }));
      }
    });
    const port = await listen(server);
    writeControl('flislow', { port, token: TOKEN });
    const r = await run(['slow', 'system', 'status'], { FLI_TIMEOUT_MS: '200' });
    server.closeAllConnections();
    server.close();
    expect(r.code).toBe(FLI_EXIT.appError);
    expect(r.err).toContain('did not answer within 0.2 s');
  });
});
