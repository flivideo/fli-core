/**
 * `FLI_RUN` ties one job's `fli` calls together: the command sends it as `x-fli-run` on every request it makes, and
 * nothing else reads it. Every test runs against real servers on loopback ports, never a real app.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logRefMarks } from '../src/contracts.js';
import { runFli } from '../src/fli-cli.js';
import { flitoolsCall } from '../src/flitools.js';
import { sentCallIds } from '../src/wire.js';

const verb = (name: string) => ({
  name,
  summary: name,
  params: [],
  'x-side-effects': 'read-only',
});
const MANIFEST = {
  openrpc: '1.3.2',
  info: { title: 'Stub', version: '1.0.0' },
  methods: [verb('job.start'), verb('job.status'), verb('other.call')],
};

/** One request as an app saw it: the JSON-RPC method (or the path of a GET) and its run number. */
type Seen = { what: string; run: string | undefined };

const servers: Server[] = [];
let root = '';

type Served = { url: string; port: number; seen: Seen[] };

/** An app's door. `discover: false` makes `fli` fall back to the `openrpc.json` beside it. */
async function app(
  options: { discover?: boolean; onCall?: (req: IncomingMessage) => Promise<unknown> } = {},
): Promise<Served> {
  const seen: Seen[] = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += String(chunk)));
    req.on('end', () => {
      void (async () => {
        const rpc = req.method === 'POST' ? (JSON.parse(body) as { method: string }) : undefined;
        const run = req.headers['x-fli-run'] as string | undefined;
        seen.push({ what: rpc?.method ?? `GET ${req.url}`, run });
        const reply = (value: unknown) => res.end(JSON.stringify(value));
        const noDiscover = rpc?.method === 'rpc.discover' && options.discover === false;
        if (!rpc) return reply(MANIFEST);
        if (noDiscover) return reply({ jsonrpc: '2.0', id: 1, error: { code: -32601 } });
        if (rpc.method === 'rpc.discover')
          return reply({ jsonrpc: '2.0', id: 1, result: MANIFEST });
        const result = (await options.onCall?.(req)) ?? { done: true };
        return reply({ jsonrpc: '2.0', id: 1, result });
      })();
    });
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}`, port, seen };
}

/** An app `fli` can find: its door and its control file. */
async function running(options: Parameters<typeof app>[0] = {}): Promise<Served> {
  const served = await app(options);
  mkdirSync(join(root, 'stub'), { recursive: true });
  writeFileSync(
    join(root, 'stub', 'control.json'),
    JSON.stringify({ port: served.port, token: 'a'.repeat(32), pid: process.pid }),
  );
  return served;
}

async function fli(argv: string[], run?: string) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runFli(argv, {
    env: { FLI_APPS_ROOT: root, HOME: root, ...(run === undefined ? {} : { FLI_RUN: run }) },
    out: (line) => out.push(line),
    err: (line) => err.push(line),
  });
  return { code, out, err };
}

const runsOf = (seen: Seen[]) => seen.map((s) => [s.what, s.run]);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'fli-run-'));
});
afterEach(async () => {
  vi.unstubAllEnvs();
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  rmSync(root, { recursive: true, force: true });
});

describe('FLI_RUN', () => {
  it('two calls of one job carry the same number, a job start and its poll', async () => {
    const { seen } = await running();
    expect((await fli(['stub', 'job', 'start'], 'run-42')).code).toBe(0);
    expect((await fli(['stub', 'job', 'status'], 'run-42')).code).toBe(0);
    expect(runsOf(seen)).toEqual([
      ['rpc.discover', 'run-42'],
      ['job.start', 'run-42'],
      ['rpc.discover', 'run-42'],
      ['job.status', 'run-42'],
    ]);
  });

  it('another job carries another number', async () => {
    const { seen } = await running();
    await fli(['stub', 'job', 'start'], 'run-42');
    await fli(['stub', 'job', 'start'], 'run-43');
    expect(seen.filter((s) => s.what === 'job.start').map((s) => s.run)).toEqual([
      'run-42',
      'run-43',
    ]);
  });

  it('is on the manifest read from openrpc.json too', async () => {
    const { seen } = await running({ discover: false });
    expect((await fli(['stub', 'job', 'start'], 'run-42')).code).toBe(0);
    expect(seen.map((s) => s.what)).toContain('GET /api/openrpc.json');
    expect(seen.every((s) => s.run === 'run-42')).toBe(true);
  });

  it('goes on to the app that the called app calls', async () => {
    const second = await app();
    await running({
      onCall: async (req) => {
        await flitoolsCall(
          'audio.clean',
          {},
          { app: 'stub', url: second.url, ids: sentCallIds(req.headers) },
        );
      },
    });
    await fli(['stub', 'other', 'call'], 'run-42');
    expect(runsOf(second.seen)).toEqual([['audio.clean', 'run-42']]);
  });

  it.each([
    ['not set', undefined],
    ['empty', ''],
  ])('%s: no run number is sent and none is made up', async (_, run) => {
    const { seen } = await running();
    const answer = await fli(['stub', 'job', 'start'], run);
    expect(answer.code).toBe(0);
    expect(answer.err).toEqual([]);
    expect(seen.map((s) => s.run)).toEqual([undefined, undefined]);
  });

  it.each(['two words', 'secret/value', 'x'.repeat(81), 'run-1\n'])(
    'a value fli-core would refuse (%j) is not sent: one warning, the call unchanged',
    async (bad) => {
      const { seen } = await running();
      const plain = await fli(['stub', 'job', 'start', '--json']);
      seen.length = 0;
      const answer = await fli(['stub', 'job', 'start', '--json'], bad);
      expect(seen.map((s) => [s.what, s.run])).toEqual([
        ['rpc.discover', undefined],
        ['job.start', undefined],
      ]);
      expect(answer.code).toBe(plain.code);
      expect(answer.out).toEqual(plain.out);
      expect(answer.err).toHaveLength(1);
      expect(answer.err[0]).toContain('FLI_RUN');
      expect(answer.err[0]).not.toContain(bad);
      expect(answer.err[0]).not.toContain('\n');
    },
  );

  it('says nothing about a bad value when no app is called', async () => {
    expect((await fli(['apps'], 'two words')).err).toEqual([]);
  });

  it('is in the help', async () => {
    const out: string[] = [];
    await runFli(['help'], { env: {}, out: (line) => out.push(line) });
    expect(out.join('\n')).toContain('FLI_RUN');
  });

  it('is never read by the library client an app imports', async () => {
    vi.stubEnv('FLI_RUN', 'run-from-a-shell');
    const served = await app();
    await flitoolsCall('a.b', {}, { app: 'x', url: served.url });
    await flitoolsCall('c.d', {}, { app: 'x', url: served.url, ids: { trace: 't-1' } });
    expect(runsOf(served.seen)).toEqual([
      ['a.b', undefined],
      ['c.d', undefined],
    ]);
  });
});

describe('logRefMarks on /contracts', () => {
  it('keeps the marks that may be used', () => {
    expect(logRefMarks({ clipId: 'clip', token: 'clip', other: 'Not Kebab' })).toEqual([
      ['clipId', 'clip'],
    ]);
  });
});
