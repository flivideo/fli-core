import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  controlFilePath,
  flitoolsCall,
  transcribe,
  waitForJob,
  writeControlFile,
} from '../src/index.js';
import { tempDir } from './helpers/fixtures.js';

/**
 * AUD-02 (7 Dec 2026 audit): `timeoutMs` meant two things. One HTTP call was cut off at 10 s whatever it was, so
 * `transcribe()` with no `wait` (FliTools waits by default) gave up while the job ran on; and `waitForJob`'s whole-job
 * deadline (45 min) was also the limit on every poll, so one stuck poll hung for 45 minutes.
 * Now: `requestTimeoutMs` = one call, `waitMs` = the whole wait. Old callers keep their meaning.
 */

let server: Server | null = null;
afterEach(async () => {
  vi.restoreAllMocks();
  await new Promise((r) => (server ? server.close(r) : r(null)));
  server = null;
});

/** A stub FliTools. `hang` names verbs that never answer; everything else answers `result` at once. */
async function stub(result: unknown, hang: string[] = []): Promise<string> {
  const home = await tempDir();
  const s = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const body = JSON.parse(raw) as { id: number; method: string };
      if (hang.includes(body.method)) return; // never answers
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result }));
    });
  });
  server = s;
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', () => r()));
  const port = (s.address() as AddressInfo).port;
  await writeControlFile(controlFilePath('flitools', { home }), {
    port,
    token: 't'.repeat(32),
    pid: process.pid,
  });
  return home;
}
afterEach(() => server?.closeAllConnections());

/** Every AbortSignal.timeout the client asks for, in order. */
function timeoutsAsked(): number[] {
  const asked: number[] = [];
  const real = AbortSignal.timeout.bind(AbortSignal);
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms: number) => {
    asked.push(ms);
    return real(ms);
  });
  return asked;
}

describe('transcribe() with no `wait` (FliTools waits for the transcript)', () => {
  it('gives the call the whole wait budget, not 10 s', async () => {
    const home = await stub({ text: 'hello' });
    const asked = timeoutsAsked();
    const out = await transcribe('/p/a.mov', { app: 'flihub', home });
    expect(out).toEqual({ kind: 'ok', value: { text: 'hello' } });
    expect(asked).toEqual([45 * 60_000]);
  });

  it('takes its budget from `waitMs`', async () => {
    const home = await stub({ text: 'hello' });
    const asked = timeoutsAsked();
    await transcribe('/p/a.mov', { app: 'flihub', home, waitMs: 120_000 });
    expect(asked).toEqual([120_000]);
  });

  it('with `wait: false` is an ordinary call: 10 s', async () => {
    const home = await stub({ id: 'j1', status: 'queued' });
    const asked = timeoutsAsked();
    await transcribe('/p/a.mov', { app: 'flihub', home, wait: false });
    expect(asked).toEqual([10_000]);
  });
});

describe('waitForJob: the per-call limit and the whole-job deadline are separate', () => {
  it('a long whole-job deadline does not make each poll wait that long', async () => {
    const home = await stub({ id: 'j1', status: 'running' });
    const asked = timeoutsAsked();
    let t = 0;
    await waitForJob('audio.job', 'j1', {
      app: 'flicut',
      home,
      timeoutMs: 45 * 60_000, // the old name for the whole-job deadline, still honoured
      pollMs: 1000,
      now: () => t,
      sleep: async (ms) => void (t += ms * 60 * 15), // three polls reach the deadline
    });
    expect(asked.length).toBeGreaterThan(0);
    for (const ms of asked) expect(ms).toBe(10_000);
  });

  it('a poll that never answers ends at `requestTimeoutMs`, not at the job deadline', async () => {
    const home = await stub(null, ['audio.job']);
    const started = Date.now();
    const out = await waitForJob('audio.job', 'j1', {
      app: 'flicut',
      home,
      waitMs: 60 * 60_000,
      requestTimeoutMs: 200,
      sleep: () => Promise.resolve(),
    });
    expect(out.kind).toBe('unavailable');
    expect(Date.now() - started).toBeLessThan(5_000);
  });
});

describe('old callers keep working', () => {
  it('flitoolsCall still reads `timeoutMs` as the limit on one call', async () => {
    const home = await stub({ ok: true });
    const asked = timeoutsAsked();
    await flitoolsCall('system.health', {}, { app: 'x', home, timeoutMs: 1234 });
    expect(asked).toEqual([1234]);
  });
});
