import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  ON_BEHALF_HEADER,
  TRACE_HEADER,
  announce,
  authorize,
  callHeaders,
  createObserver,
  createPublisher,
  defineCapabilities,
  defineCapability,
  eventServiceUrl,
  flitoolsCall,
  flushEvents,
  markUsualIds,
  openRpcText,
  ownerAnnounceSchema,
  readCallIds,
  sharedPublisher,
  toOpenRpc,
  writeControlFile,
  type CapabilityContract,
  type PublisherOptions,
  type ToolEvent,
  ANNOUNCE_INTERVAL_MS,
} from '../src/index.js';
import { isLoopbackUrl } from '../src/publisher.js';
import {
  UNSAFE_MARKER,
  assertDoorEmits,
  assertEveryVerbEmits,
  assertTroubleNeverSlowsCalls,
  assertUnsafeInputsNeverAppear,
  createRecorder,
  troubledService,
} from '../src/testing.js';
import { tempDir } from './helpers/fixtures.js';

const verb = (input: z.ZodType, extra: Partial<CapabilityContract> = {}): CapabilityContract =>
  defineCapability({
    kind: 'command',
    description: 'A toy verb.',
    input,
    output: z.unknown(),
    sideEffects: 'reversible-write',
    idempotent: true,
    confirmationRequired: false,
    failureModes: [],
    ...extra,
  });

const SET = defineCapabilities({
  'project.get': verb(z.object({ brand: z.string(), project: z.string().regex(/^[a-z]\d\d$/) }), {
    logSafe: ['brand', 'project'],
  }),
  'story.write': verb(
    z.object({
      runId: z.string().optional(),
      script: z.string(),
      tags: z.array(z.string()).optional(),
      extra: z.looseObject({}).optional(),
    }),
    { logSafe: ['runId', 'tags', 'extra'] },
  ),
  'system.quit': verb(z.object({ force: z.boolean().optional() }), { humanOnly: true }),
});

/** A toy app: one seam, the observer first in it. */
function toyApp(publish: (event: ToolEvent) => void, set = SET) {
  const observer = createObserver({ owner: 'toy', manifest: set, publish });
  return async (name: string, input: unknown, principal: string) => {
    observer.called(name, input, principal);
    const contract = (set as Record<string, CapabilityContract>)[name];
    if (!contract) throw new Error('unknown');
    if (!authorize(name, contract, principal).ok) return { ok: false };
    return { ok: contract.input.safeParse(input).success };
  };
}

const one = (input: unknown, name = 'project.get', manifest: object = SET) => {
  const recorder = createRecorder();
  createObserver({
    owner: 'toy',
    manifest: manifest as typeof SET,
    publish: recorder.publish,
  }).called(name, input, 'human:ui');
  return recorder.events;
};

describe('observer', () => {
  it('records who, what and when, with the marked ids only', () => {
    const recorder = createRecorder();
    const observer = createObserver({
      owner: 'toy',
      manifest: SET,
      publish: recorder.publish,
      now: () => new Date('2026-11-29T01:00:00.000Z'),
    });
    const ids = observer.called(
      'story.write',
      { runId: 'r-1', script: 'private words', tags: ['a', 'b'] },
      'agent:joy',
    );
    expect(recorder.events).toEqual([
      {
        owner: 'toy',
        tool: 'story.write',
        t: '2026-11-29T01:00:00.000Z',
        principal: 'agent:joy',
        params: { runId: 'r-1', tags: ['a', 'b'] },
        ids: { trace: ids.trace, run: 'r-1' },
        kind: 'change',
      },
    ]);
    expect(ids.trace).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('re-checks a safe value and drops what fails, is long, has lines or is an object', () => {
    const [bad] = one({ brand: 'two\nlines', project: 'not a code' });
    expect(bad?.params).toBeUndefined();
    expect(one({ brand: 'x'.repeat(2001), project: 'a01' })[0]?.params).toEqual({ project: 'a01' });
    const [objects] = one(
      { extra: { script: 'private' }, tags: [{ a: 1 }], runId: 7 },
      'story.write',
    );
    expect(objects?.params).toBeUndefined();
  });

  it('publishes nothing for a name that is not in the manifest', () => {
    expect(one({}, 'project.gte')).toEqual([]);
    expect(one({}, 'toString')).toEqual([]);
  });

  it('records the call whatever the input or principal looks like', () => {
    for (const input of [undefined, null, 'text', [1], 5]) {
      expect(one(input)).toHaveLength(1);
    }
    const trap = {
      get brand(): string {
        throw new Error('no');
      },
      project: 'a01',
    };
    expect(one(trap)[0]?.params).toEqual({ project: 'a01' });
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    observer.called('project.get', {}, '');
    observer.called('project.get', {}, 'p'.repeat(400));
    observer.called('project.get', {}, undefined as unknown as string);
    expect(recorder.events.map((e) => e.principal)).toEqual(Array(3).fill('agent:anonymous'));
  });

  it('records a principal name only, never a free-text claim', () => {
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    const names = ['human', 'human:ui', 'cli', 'agent:joy@rig'];
    const claims = ['a sentence with a sk-SECRET token', 'probe!', `agent:${'a'.repeat(200)}`];
    for (const who of [...names, ...claims]) observer.called('project.get', {}, who);
    expect(recorder.events.map((e) => e.principal)).toEqual([
      ...names,
      ...claims.map(() => 'agent:anonymous'),
    ]);
  });

  it('replaces a trace id that is not one with a new id', () => {
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    for (const trace of ['free text with sk-SECRET', 'x'.repeat(201), 7 as unknown as string]) {
      const ids = observer.called('project.get', {}, 'cli', { trace });
      expect(ids.trace).toMatch(/^[0-9a-f-]{36}$/);
      expect(recorder.events.at(-1)?.ids?.trace).toBe(ids.trace);
    }
    expect(JSON.stringify(recorder.events)).not.toContain('sk-SECRET');
  });

  it('drops a user, agent or run id that is not one, and still records the call', () => {
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    const good = { user: 'human:ui', agent: 'agent:joy@rig', run: `a-B_9:.${'r'.repeat(73)}` };
    const kept = observer.called('project.get', {}, 'cli', { trace: 't-1', ...good });
    expect(kept).toEqual({ trace: 't-1', ...good });
    expect(recorder.events.at(-1)?.ids).toEqual(kept);
    const long = `agent:${'a'.repeat(200)}`;
    for (const bad of [
      { user: 'David said sk-SECRET', agent: 'sk-SECRET', run: 'run sk-SECRET' },
      { user: long, agent: long, run: 'r'.repeat(81) },
      { user: 7, agent: {}, run: 'a/sk-SECRET' } as unknown as typeof good,
    ]) {
      const ids = observer.called('project.get', {}, 'cli', { trace: 't-2', ...bad });
      expect(ids).toEqual({ trace: 't-2' });
      expect(recorder.events.at(-1)?.ids).toEqual({ trace: 't-2' });
    }
    expect(recorder.events).toHaveLength(4);
  });

  it('copies a marked run parameter into ids.run only when it looks like a run id', () => {
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    observer.called('story.write', { runId: 'two words' }, 'cli');
    observer.called('story.write', { runId: 'r-2' }, 'cli', { run: 'not a run' });
    expect(recorder.events.map((e) => [e.params, e.ids?.run])).toEqual([
      [undefined, undefined],
      [{ runId: 'r-2' }, 'r-2'],
    ]);
  });

  it('never records a string with a space or other free text in a marked field', () => {
    for (const text of [`${UNSAFE_MARKER} and a prompt`, ' b31', 'b31\n', 'say "hi"', '']) {
      const [event] = one({ brand: text, project: 'a01' });
      expect(event?.params).toEqual({ project: 'a01' });
      const [listed] = one({ runId: 'r-1', tags: ['a', text] }, 'story.write');
      expect(listed?.params).toEqual({ runId: 'r-1' });
    }
  });

  it('never records a path-shaped string in a marked field', () => {
    for (const path of [
      '/Users/someone/video.mov',
      '~/notes.md',
      'a01/edit.json',
      'C:\\Users\\x',
    ]) {
      expect(one({ brand: path, project: 'a01' })[0]?.params).toEqual({ project: 'a01' });
      const [listed] = one({ runId: 'r-1', tags: ['a', path] }, 'story.write');
      expect(listed?.params).toEqual({ runId: 'r-1' });
    }
  });

  it('records a normal id in a marked field', () => {
    const ids = ['b31', 'appydave', 'a07-colour', 'run_2026-11-29T03:00Z', 'joy@rig'];
    for (const id of ids) expect(one({ brand: id })[0]?.params).toEqual({ brand: id });
    expect(one({ tags: ids }, 'story.write')[0]?.params).toEqual({ tags: ids });
  });

  it('records a safe string of at most 120 characters, in a list too', () => {
    const at = 'x'.repeat(120);
    const over = 'x'.repeat(121);
    expect(one({ brand: at })[0]?.params).toEqual({ brand: at });
    expect(one({ brand: over })[0]?.params).toBeUndefined();
    expect(one({ runId: over, tags: ['a', over] }, 'story.write')[0]?.params).toBeUndefined();
  });

  it('copies each run parameter, `job` included, into ids.run', () => {
    for (const name of ['runId', 'run', 'jobId', 'job']) {
      const set = { 'a.b': verb(z.object({ [name]: z.string() }), { logSafe: [name] }) };
      expect(one({ [name]: 'j-1' }, 'a.b', set)[0]?.ids?.run).toBe('j-1');
    }
  });

  it('never throws, and never leaves a rejected publish unhandled', async () => {
    for (const publish of [
      () => {
        throw new Error('boom');
      },
      (() => Promise.reject(new Error('later'))) as () => never,
    ]) {
      const observer = createObserver({ owner: 'toy', manifest: SET, publish });
      expect(() => observer.called('project.get', {}, 'cli')).not.toThrow();
    }
    const bad = createObserver({ owner: () => 'Not An Id', manifest: SET, publish: () => {} });
    expect(() => bad.called('project.get', {}, 'cli')).not.toThrow();
    await new Promise((r) => setImmediate(r));
  });

  it('takes an owner per verb, old names, and a caller’s ids', () => {
    const recorder = createRecorder();
    const observer = createObserver({
      owner: (tool) => (tool.startsWith('story.') ? 'storypilot' : 'flistudio'),
      manifest: SET,
      publish: recorder.publish,
      aliases: { 'story.save': 'story.write' },
    });
    observer.called('story.save', {}, 'agent:flistudio', { trace: 't-1', user: 'human:ui' });
    expect(recorder.events[0]).toMatchObject({
      owner: 'storypilot',
      tool: 'story.write',
      ids: { trace: 't-1', user: 'human:ui' },
    });
  });

  it('refuses a bad owner id at start-up', () => {
    expect(() => createObserver({ owner: 'Fli Studio', manifest: SET })).toThrow();
  });

  it('sends nothing under tests when no publisher is given', async () => {
    const observer = createObserver({ owner: 'toy', manifest: SET });
    observer.called('project.get', {}, 'cli');
    expect(sharedPublisher().stats().queued).toBe(0);
    await expect(observer.flush()).resolves.toBe(true);
    await expect(flushEvents()).resolves.toBe(true);
  });

  it('reads the safe marks from an OpenRPC document too', () => {
    const doc = {
      methods: [
        {
          name: 'cut.open',
          params: [
            { name: 'edit', schema: { type: 'string', maxLength: 8 }, 'x-log-safe': true },
            { name: 'note', schema: { type: 'string' } },
            { name: 'apiToken', schema: { type: 'string' }, 'x-log-safe': true },
            { name: 'odd', schema: { $ref: '#/nowhere' }, 'x-log-safe': true },
            { name: 'text', schema: { type: 'string' }, 'x-log-safe': 'true' },
          ],
        },
        { name: 'cut.list' },
      ],
    };
    const input = { edit: 'e1', note: 'n', apiToken: 'abc', odd: 'o', text: 't' };
    expect(one(input, 'cut.open', doc)[0]?.params).toEqual({ edit: 'e1' });
    expect(one({ edit: 'much-too-long' }, 'cut.open', doc)[0]?.params).toBeUndefined();
    expect(one({}, 'cut.list', doc)).toHaveLength(1);
  });
});

describe('logSafe', () => {
  it('is written to the manifest as x-log-safe, and only where marked', () => {
    const doc = toOpenRpc({
      title: 'toy',
      version: '1',
      servers: [],
      capabilities: SET,
      codes: { forbidden: -32001 },
    });
    const params = Object.fromEntries(
      doc.methods.flatMap((m) => m.params.map((p) => [`${m.name} ${p.name}`, p['x-log-safe']])),
    );
    expect(params).toMatchObject({
      'project.get brand': true,
      'story.write runId': true,
      'story.write script': undefined,
      'system.quit force': undefined,
    });
    expect(openRpcText(doc).match(/"x-log-safe": true/g)).toHaveLength(5);
  });

  it('refuses a secret-looking name and a name that is not a field', () => {
    for (const name of ['token', 'apiKey', 'client_secret', 'password', 'cookie']) {
      expect(() => verb(z.object({ [name]: z.string() }), { logSafe: [name] })).toThrow(/secret/);
    }
    expect(() => verb(z.object({}), { logSafe: ['brand'] })).toThrow(/not a field/);
    const union = z.union([z.object({ id: z.string() }), z.object({ other: z.string() })]);
    expect(() => verb(union, { logSafe: ['id'] })).toThrow(/not a field/);
    const plain = { ...verb(z.object({ token: z.string() })), logSafe: ['token'] };
    expect(() =>
      toOpenRpc({
        title: 't',
        version: '1',
        servers: [],
        capabilities: { 'a.b': plain },
        codes: { forbidden: -32001 },
      }),
    ).toThrow(/secret/);
  });

  it('marks the usual ids that are plain strings or numbers', () => {
    const set = markUsualIds(
      {
        'a.b': verb(
          z.object({
            brand: z.string(),
            project: z.string().nullable().optional(),
            video: z.object({ title: z.string() }),
            code: z.enum(['x']),
            edit: z.array(z.string()),
            title: z.string(),
          }),
          { logSafe: ['title'] },
        ),
        'a.c': verb(z.object({ code: z.string() })),
        'a.d': verb(z.preprocess((v) => v, z.object({ id: z.number() }))),
      },
      ['a.c'],
    );
    expect(set['a.b'].logSafe).toEqual(['title', 'brand', 'project', 'code']);
    expect(set['a.c'].logSafe).toBeUndefined();
    expect(set['a.d'].logSafe).toEqual(['id']);
  });
});

describe('wire headers', () => {
  it('makes a trace at the first seam and keeps the original caller along a chain', () => {
    const first = readCallIds({});
    expect(first.trace).toBeTruthy();
    const sent = callHeaders(first, 'human:ui');
    expect(sent).toEqual({ [TRACE_HEADER]: first.trace, [ON_BEHALF_HEADER]: 'human:ui' });
    const second = readCallIds(sent);
    expect(second).toEqual({ trace: first.trace, user: 'human:ui' });
    expect(callHeaders(second, 'agent:flistudio')).toEqual(sent);
  });

  it('reads fetch Headers, any case and lists, and ignores a bad value', () => {
    const headers = new Headers({ [TRACE_HEADER]: 't1', [ON_BEHALF_HEADER]: 'agent:a@rig' });
    expect(readCallIds(headers)).toEqual({ trace: 't1', agent: 'agent:a@rig' });
    expect(readCallIds({ 'X-Fli-Trace': ['t2'] }).trace).toBe('t2');
    const bad = readCallIds({ [TRACE_HEADER]: 'free text here', [ON_BEHALF_HEADER]: 'David said' });
    expect(Object.keys(bad)).toEqual(['trace', 'traceMade']);
    expect(bad.trace).not.toContain(' ');
    expect(Object.keys(callHeaders({ trace: 'a b' }))).toEqual([TRACE_HEADER]);
  });

  it('travels with a FliTools call', async () => {
    const seen: Record<string, unknown>[] = [];
    const server = await listen((headers) => {
      seen.push(headers);
      return 200;
    });
    await flitoolsCall(
      'system.status',
      {},
      { app: 'toy', url: server.url, ids: { trace: 't9' }, onBehalfOf: 'human:ui' },
    );
    expect(seen[0]).toMatchObject({ 'x-fli-trace': 't9', 'x-fli-on-behalf-of': 'human:ui' });
  });
});

const servers: Server[] = [];
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    server.close();
  }
});

/** A stub on a free port; `answer` gives the status for each request. */
async function listen(
  answer: (headers: Record<string, unknown>, body: string, path: string) => number,
) {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += String(chunk)));
    req.on('end', () => {
      res.writeHead(answer(req.headers, body, req.url ?? ''), {
        'content-type': 'application/json',
      });
      res.end('{}');
    });
  });
  servers.push(server);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}`, port };
}

async function service(status: () => number = () => 202) {
  const batches: ToolEvent[][] = [];
  const paths: string[] = [];
  const stub = await listen((_headers, body, url) => {
    paths.push(url);
    const code = status();
    if (code < 300) {
      const json = JSON.parse(body) as ToolEvent | ToolEvent[];
      batches.push(Array.isArray(json) ? json : [json]);
    }
    return code;
  });
  return { ...stub, batches, paths, tools: () => batches.flat().map((e) => e.tool) };
}

const event = (n: number): ToolEvent => ({
  owner: 'toy',
  tool: `a.v${n}`,
  t: '2026-11-29T01:00:00.000Z',
});

const publisherFor = (options: PublisherOptions) => {
  const lines: string[] = [];
  return { lines, publisher: createPublisher({ log: (l) => lines.push(l), env: {}, ...options }) };
};

const until = async (check: () => boolean) => {
  for (let i = 0; i < 400 && !check(); i++) await new Promise((r) => setTimeout(r, 5));
  expect(check()).toBe(true);
};

describe('publisher', () => {
  it('posts in order, one as itself and several as an array', async () => {
    const stub = await service();
    const { publisher } = publisherFor({ url: `${stub.url}/events` });
    publisher.publish(event(0));
    await until(() => stub.tools().length === 1);
    for (let n = 1; n <= 250; n++) publisher.publish(event(n));
    await until(() => publisher.stats().sent === 251);
    expect(stub.tools()).toEqual(Array.from({ length: 251 }, (_, n) => `a.v${n}`));
    expect(stub.batches.map((b) => b.length)).toEqual([1, 100, 100, 50]);
    expect(stub.paths[0]).toBe('/events');
    expect(publisher.stats()).toEqual({ queued: 0, sent: 251, dropped: 0, refused: 0 });
  });

  it('keeps a batch under the body limit', async () => {
    const stub = await service();
    const { publisher } = publisherFor({ url: stub.url });
    const big = 'x'.repeat(200_000);
    for (let n = 0; n < 5; n++) publisher.publish({ ...event(n), params: { big } });
    await until(() => stub.tools().length === 5);
    expect(stub.batches.map((b) => b.length)).toEqual([2, 2, 1]);
  });

  it('bounds the queue, dropping and counting the oldest', async () => {
    const stub = await service();
    const { publisher, lines } = publisherFor({ url: stub.url });
    for (let n = 0; n < 2500; n++) publisher.publish(event(n));
    expect(publisher.stats()).toMatchObject({ queued: 1000, dropped: 1500 });
    await until(() => stub.tools().length === 1000);
    expect(stub.tools()[0]).toBe('a.v1500');
    expect(lines.filter((l) => l.includes('queue full'))).toHaveLength(2);
  });

  it('never retries a refusal', async () => {
    const stub = await service(() => 400);
    const { publisher, lines } = publisherFor({ url: stub.url, backoffMs: 5 });
    publisher.publish(event(1));
    await until(() => publisher.stats().refused === 1);
    await new Promise((r) => setTimeout(r, 40));
    expect(stub.paths).toHaveLength(1);
    expect(lines[0]).toContain('400');
  });

  it('backs off while the service fails, then sends everything in order', async () => {
    let status = 500;
    const stub = await service(() => status);
    const { publisher, lines } = publisherFor({ url: stub.url, backoffMs: 5, maxBackoffMs: 10 });
    publisher.publish(event(1));
    await until(() => stub.paths.length >= 3);
    status = 429;
    publisher.publish(event(2));
    await until(() => stub.paths.length >= 4);
    // A server with no `/events` route is a service that is not there, not a refusal.
    status = 404;
    await until(() => stub.paths.length >= 5);
    status = 202;
    // The stub holds a batch before the publisher has read the answer: wait on the publisher's count.
    await until(() => publisher.stats().sent === 2);
    expect(stub.tools()).toEqual(['a.v1', 'a.v2']);
    expect(lines.filter((l) => l.includes('not answering'))).toHaveLength(1);
    expect(lines.some((l) => l.includes('answering again'))).toBe(true);
  });

  it('does not hammer a service that is away', async () => {
    const stub = await service(() => 500);
    const { publisher } = publisherFor({ url: stub.url, backoffMs: 10_000 });
    for (let n = 0; n < 20; n++) {
      publisher.publish(event(n));
      await new Promise((r) => setTimeout(r, 2));
    }
    expect(stub.paths.length).toBe(1);
    await publisher.close(0);
  });

  it('flushes for a short-lived process, and gives up within the limit', async () => {
    const stub = await service();
    const quick = publisherFor({ url: stub.url }).publisher;
    quick.publish(event(1));
    await expect(quick.flush()).resolves.toBe(true);
    expect(stub.tools()).toEqual(['a.v1']);

    const slow = await troubledService('slow');
    const { publisher, lines } = publisherFor({ url: slow.url });
    publisher.publish(event(1));
    const started = performance.now();
    await expect(publisher.flush(60_000)).resolves.toBe(false);
    expect(performance.now() - started).toBeLessThan(900);
    await publisher.close(10);
    expect(lines.at(-1)).toContain('unsent');
    publisher.publish(event(2));
    expect(publisher.stats().queued).toBe(0);
    await slow.close();
  });

  it('times a request out', async () => {
    const slow = await troubledService('slow');
    const { publisher, lines } = publisherFor({
      url: slow.url,
      timeoutMs: 20,
      backoffMs: 10_000,
    });
    publisher.publish(event(1));
    await until(() => lines.length === 1);
    expect(publisher.stats().queued).toBe(1);
    await publisher.close(0);
    await slow.close();
  });

  it('finds this Mac’s service by eventsPort in the control file, else port 7162', async () => {
    const home = await tempDir();
    await expect(eventServiceUrl({ home })).resolves.toBe('http://127.0.0.1:7162/events');
    const controlFile = path.join(home, 'control.json');
    const control = { port: 7301, token: 't'.repeat(32), pid: process.pid };
    await writeControlFile(controlFile, { ...control, eventsPort: 7302 });
    await expect(eventServiceUrl({ controlFile })).resolves.toBe('http://127.0.0.1:7302/events');
  });

  it('keeps events while the events port is missing, then sends them; never to the main door', async () => {
    const door = await service();
    const stub = await service();
    const controlFile = path.join(await tempDir(), 'control.json');
    const control = { port: door.port, token: 't'.repeat(32), pid: process.pid };
    await writeControlFile(controlFile, control);
    await expect(eventServiceUrl({ controlFile })).resolves.toBeNull();
    const { publisher, lines } = publisherFor({ controlFile, backoffMs: 5, maxBackoffMs: 10 });
    publisher.publish(event(1));
    await until(() => lines.length === 1);
    expect(publisher.stats()).toMatchObject({ queued: 1, refused: 0 });
    await writeControlFile(controlFile, { ...control, eventsPort: stub.port });
    await until(() => publisher.stats().sent === 1);
    expect(stub.tools()).toEqual(['a.v1']);
    expect(door.paths).toEqual([]);
  });

  it('follows FLI_EVENTS_URL, and `off` publishes nothing', async () => {
    const stub = await service();
    const on = createPublisher({ env: { FLI_EVENTS_URL: stub.url } });
    on.publish(event(1));
    await expect(on.flush()).resolves.toBe(true);
    expect(stub.tools()).toEqual(['a.v1']);
    const off = createPublisher({ env: { FLI_EVENTS_URL: 'off' } });
    off.publish(event(2));
    expect(off.stats().queued).toBe(0);
  });

  it('survives an event that cannot be written as JSON, and a log that throws', async () => {
    const publisher = createPublisher({
      url: 'http://127.0.0.1:1',
      queueLimit: 1,
      log: () => {
        throw new Error('log');
      },
    });
    expect(() => publisher.publish({ ...event(1), params: 1n })).not.toThrow();
    expect(() => {
      publisher.publish(event(1));
      publisher.publish(event(2));
    }).not.toThrow();
    await publisher.close(5);
  });
});

describe('loopback only', () => {
  const REMOTE = [
    'http://events.example.test:7162',
    'http://192.0.2.1/events',
    'http://127.0.0.1@events.example.test',
    'http://localhost.example.test',
    'not an address',
  ];

  it('knows this Mac’s own addresses', () => {
    for (const url of ['http://127.0.0.1:7162', 'http://[::1]:7162/events', 'http://LOCALHOST']) {
      expect(isLoopbackUrl(url)).toBe(true);
    }
    for (const url of REMOTE) expect(isLoopbackUrl(url)).toBe(false);
  });

  it('never posts events off this Mac, by option or environment, and counts them', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null));
    for (const url of REMOTE) {
      for (const options of [{ url }, { env: { FLI_EVENTS_URL: url } }]) {
        const { publisher, lines } = publisherFor(options);
        publisher.publish(event(1));
        await publisher.flush();
        expect(publisher.stats()).toEqual({ queued: 0, sent: 0, dropped: 0, refused: 1 });
        expect(lines).toEqual([expect.stringContaining('not on this Mac')]);
      }
    }
    expect(fetched).not.toHaveBeenCalled();
    const allowed = publisherFor({ url: REMOTE[0] as string, allowRemote: true }).publisher;
    allowed.publish(event(1));
    await expect(allowed.flush()).resolves.toBe(true);
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it('never announces off this Mac', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null));
    const manifest = 'http://localhost:7151/api/openrpc.json';
    for (const url of REMOTE) {
      await expect(announce('toy', manifest, undefined, { url })).resolves.toBe(false);
      const env = { FLI_TOOLTRAIL_URL: url };
      await expect(announce('toy', manifest, undefined, { env })).resolves.toBe(false);
    }
    expect(fetched).not.toHaveBeenCalled();
    const allowed = { url: REMOTE[0] as string, allowRemote: true, intervalMs: 0 };
    await expect(announce('toy', manifest, undefined, allowed)).resolves.toBe(true);
    expect(fetched).toHaveBeenCalledTimes(1);
  });
});

describe('announce', () => {
  const MANIFEST = 'http://localhost:7151/api/openrpc.json';
  const url = 'http://127.0.0.1:7999';
  const answering = () =>
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null));

  it('announces again on the interval, so a Tool Trail started later learns the owner', async () => {
    vi.useFakeTimers();
    const fetched = answering().mockRejectedValueOnce(new Error('not running'));
    const door = new AbortController();
    await expect(announce('late', MANIFEST, undefined, { url, signal: door.signal })).resolves.toBe(
      false,
    );
    await vi.advanceTimersByTimeAsync(ANNOUNCE_INTERVAL_MS - 1);
    expect(fetched).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetched).toHaveBeenCalledTimes(2);
    expect(fetched.mock.calls[1]?.[1]?.body).toBe(fetched.mock.calls[0]?.[1]?.body);
    await vi.advanceTimersByTimeAsync(ANNOUNCE_INTERVAL_MS);
    expect(fetched).toHaveBeenCalledTimes(3);
    door.abort();
    await vi.advanceTimersByTimeAsync(ANNOUNCE_INTERVAL_MS * 3);
    expect(fetched).toHaveBeenCalledTimes(3);
  });

  it('keeps one repeat per owner, and none for 0 or a door already closed', async () => {
    vi.useFakeTimers();
    const fetched = answering();
    const door = new AbortController();
    const options = { url, intervalMs: 100 };
    await announce('twice', MANIFEST, undefined, { ...options, signal: door.signal });
    await announce('twice', MANIFEST, undefined, options);
    // The first door closing must not stop the announcement that replaced it.
    door.abort();
    await vi.advanceTimersByTimeAsync(100);
    expect(fetched).toHaveBeenCalledTimes(3);
    await announce('twice', MANIFEST, undefined, { url, intervalMs: 0 });
    await announce('closed', MANIFEST, undefined, { ...options, signal: AbortSignal.abort() });
    fetched.mockClear();
    await vi.advanceTimersByTimeAsync(500);
    expect(fetched).not.toHaveBeenCalled();
  });

  it('posts owner-announce/1 and answers whether Tool Trail took it', async () => {
    const bodies: unknown[] = [];
    const stub = await listen((_h, body, url) => {
      bodies.push([url, JSON.parse(body)]);
      return 200;
    });
    const manifest = 'http://localhost:7151/api/openrpc.json';
    await expect(
      announce({ id: 'storypilot', name: 'Story Pilot' }, manifest, 'flistudio', {
        url: stub.url,
        intervalMs: 0,
      }),
    ).resolves.toBe(true);
    await expect(
      announce('toy', manifest, undefined, {
        env: { FLI_TOOLTRAIL_URL: stub.url },
        intervalMs: 0,
      }),
    ).resolves.toBe(true);
    expect(bodies[0]).toEqual([
      '/api/owners/announce',
      {
        schema: 'owner-announce/1',
        id: 'storypilot',
        name: 'Story Pilot',
        parent: 'flistudio',
        manifest: { url: manifest },
      },
    ]);
    expect(ownerAnnounceSchema.safeParse((bodies[1] as unknown[])[1]).success).toBe(true);
  });

  it('never rejects: not running, a bad id, switched off, or under tests', async () => {
    const down = await troubledService('down');
    const once = { url: down.url, intervalMs: 0 };
    await expect(announce('toy', 'http://x.test/m', undefined, once)).resolves.toBe(false);
    await expect(announce('Bad Id', 'http://x.test/m', undefined, { url: down.url })).resolves.toBe(
      false,
    );
    await expect(announce('toy', 'http://x.test/m', undefined, { url: 'off' })).resolves.toBe(
      false,
    );
    await expect(announce('toy', 'http://x.test/m')).resolves.toBe(false);
  });
});

describe('test kit', () => {
  it('passes a seam that calls the observer first', async () => {
    const recorder = createRecorder();
    const options = { manifest: SET, recorder, callThroughSeam: toyApp(recorder.publish) };
    await expect(assertEveryVerbEmits(options)).resolves.toEqual({ verbs: 3, events: 6 });
    await expect(assertUnsafeInputsNeverAppear(options)).resolves.toMatchObject({ verbs: 3 });
    expect(JSON.stringify(recorder.events)).toContain(`${UNSAFE_MARKER}:brand`);
    expect(JSON.stringify(recorder.events)).not.toContain(`${UNSAFE_MARKER}:script`);
  });

  it('works from an OpenRPC document, and a seam that throws or hangs still counts', async () => {
    const recorder = createRecorder();
    const manifest = toOpenRpc({
      title: 'toy',
      version: '1',
      servers: [],
      capabilities: SET,
      codes: { forbidden: -32001 },
    });
    const seam = toyApp(recorder.publish);
    const options = {
      manifest,
      recorder,
      timeoutMs: 5,
      callThroughSeam: (name: string, input: unknown, principal: string) => {
        void seam(name, input, principal);
        if (name === 'project.get') throw new Error('refused');
        return new Promise(() => {});
      },
    };
    await expect(assertEveryVerbEmits(options)).resolves.toMatchObject({ verbs: 3 });
    await expect(assertUnsafeInputsNeverAppear(options)).resolves.toMatchObject({ verbs: 3 });
  });

  it('fails a silent verb, a double, a wrong name, an extra key and a leak', async () => {
    const recorder = createRecorder();
    const publishing = (make: (name: string) => object[]) => ({
      manifest: SET,
      recorder,
      callThroughSeam: (name: string) => {
        for (const e of make(name)) recorder.publish(e as ToolEvent);
      },
    });
    const good = (tool: string) => ({ ...event(0), tool });
    for (const [make, message] of [
      [() => [], /published 0/],
      [(n: string) => [good(n), good(n)], /published 2/],
      [() => [good('other.verb')], /names "other.verb"/],
      [(n: string) => [{ ...good(n), result: 'x' }], /not a tool-event/],
    ] as const) {
      await expect(assertEveryVerbEmits(publishing(make))).rejects.toThrow(message);
    }
    await expect(assertEveryVerbEmits({ ...publishing(() => []), manifest: {} })).rejects.toThrow(
      /no verbs/,
    );
    await expect(assertUnsafeInputsNeverAppear(publishing(() => []))).rejects.toThrow(/no events/);
    await expect(
      assertUnsafeInputsNeverAppear({
        ...publishing(() => []),
        callThroughSeam: (name, input) => recorder.publish({ ...good(name), params: input }),
      }),
    ).rejects.toThrow(/unmarked input/);
  });

  it('never lets a marker with a space through a marked field, and fails an app that does', async () => {
    const recorder = createRecorder();
    const seam = toyApp(recorder.publish);
    const marked = { manifest: SET, recorder, callThroughSeam: seam };
    await assertUnsafeInputsNeverAppear(marked);
    expect(JSON.stringify(recorder.events)).toContain(`${UNSAFE_MARKER}:brand`);
    expect(JSON.stringify(recorder.events)).not.toContain(`${UNSAFE_MARKER} `);
    expect(JSON.stringify(recorder.events)).not.toContain('/Users/');
    // A seam that records every marked string as it came.
    await expect(
      assertUnsafeInputsNeverAppear({
        ...marked,
        callThroughSeam: (name, input) => {
          const brand = input['brand'];
          recorder.publish({
            ...event(0),
            tool: name,
            ...(name === 'project.get' && typeof brand === 'string' ? { params: { brand } } : {}),
          });
        },
      }),
    ).rejects.toThrow(/project\.get: .*free text/);
    // A seam that drops free text but records a path.
    await expect(
      assertUnsafeInputsNeverAppear({
        ...marked,
        callThroughSeam: (name, input) => {
          const brand = input['brand'];
          const path = typeof brand === 'string' && brand.startsWith('/');
          recorder.publish({
            ...event(0),
            tool: name,
            ...(name === 'project.get' && path ? { params: { brand } } : {}),
          });
        },
      }),
    ).rejects.toThrow(/project\.get: .*a path/);
  });

  it('calls each verb refused and accepted, so a seam silent on one of them fails', async () => {
    const recorder = createRecorder();
    const seen: string[] = [];
    const onlyWhen = (records: (accepted: boolean) => boolean) => ({
      manifest: SET,
      recorder,
      callThroughSeam: (name: string, _input: unknown, principal: string) => {
        seen.push(principal);
        const contract = (SET as Record<string, CapabilityContract>)[name] as CapabilityContract;
        if (records(authorize(name, contract, principal).ok)) {
          recorder.publish({ ...event(0), tool: name });
        }
      },
    });
    await expect(assertEveryVerbEmits(onlyWhen((ok) => !ok))).rejects.toThrow(
      /as human:ui: published 0/,
    );
    await expect(assertEveryVerbEmits(onlyWhen((ok) => ok))).rejects.toThrow(
      /as probe!: published 0/,
    );
    seen.length = 0;
    const own = { principal: 'nobody!', acceptedPrincipal: 'human:window' };
    await assertEveryVerbEmits({ ...onlyWhen(() => true), ...own });
    expect(new Set(seen)).toEqual(new Set(['nobody!', 'human:window']));
    // A leak on the accepted path only is found.
    await expect(
      assertUnsafeInputsNeverAppear({
        manifest: SET,
        recorder,
        callThroughSeam: (name, input, principal) =>
          recorder.publish({
            ...event(0),
            tool: name,
            ...(principal === 'human:ui' ? { params: input } : {}),
          }),
      }),
    ).rejects.toThrow(/unmarked input/);
  });

  it('proves each door goes through the seam', async () => {
    const recorder = createRecorder();
    const app = toyApp(recorder.publish);
    const through = (name: string) => app(name, {}, 'human:ui');
    const options = { recorder, verb: 'project.get' };
    await expect(
      assertDoorEmits({ ...options, doors: { rpc: through, rest: through, cli: through } }),
    ).resolves.toEqual({ doors: 3, events: 3 });
    for (const [door, message] of [
      [() => 'answered without the seam', /cli: published 0/],
      [(n: string) => Promise.all([through(n), through(n)]), /cli: published 2/],
      [() => through('system.quit'), /cli: the event names "system.quit"/],
    ] as const) {
      await expect(
        assertDoorEmits({ ...options, doors: { rpc: through, cli: door } }),
      ).rejects.toThrow(message);
    }
    await expect(assertDoorEmits({ ...options, doors: {} })).rejects.toThrow(/no doors/);
  });

  it('proves the service being down, slow or failing costs a call nothing', async () => {
    await expect(
      assertTroubleNeverSlowsCalls({ build: toyApp, verb: 'project.get' }),
    ).resolves.toBeUndefined();
  });

  it('fails when publishing slows or breaks calls, or nothing was published', async () => {
    await expect(
      assertTroubleNeverSlowsCalls({ build: () => () => 1, verb: 'a.b', calls: 1 }),
    ).rejects.toThrow(/nothing was checked/);
    let builds = 0;
    const worse = (how: 'slow' | 'fail') => (publish: (e: ToolEvent) => void) => {
      const troubled = builds++ > 0;
      return async () => {
        publish(event(1));
        if (!troubled) return;
        if (how === 'fail') throw new Error('x');
        await new Promise((r) => setTimeout(r, 30));
      };
    };
    for (const how of ['slow', 'fail'] as const) {
      builds = 0;
      await expect(
        assertTroubleNeverSlowsCalls({ build: worse(how), verb: 'a.b', calls: 2, slackMs: 20 }),
      ).rejects.toThrow(how === 'slow' ? /took/ : /failed/);
    }
  });
});
