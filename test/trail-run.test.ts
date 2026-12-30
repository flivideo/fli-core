import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  callHeaders,
  createObserver,
  defineCapabilities,
  defineCapability,
  flitoolsCall,
  readCallIds,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const SET = defineCapabilities({
  'job.start': defineCapability({
    kind: 'command',
    description: 'A toy verb.',
    input: z.object({ jobId: z.string().optional() }),
    output: z.unknown(),
    sideEffects: 'reversible-write',
    idempotent: false,
    confirmationRequired: false,
    failureModes: [],
    logSafe: ['jobId'],
  }),
});

const servers: Server[] = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => s.close(r))));
});

/** A toy app on a spare port: a JSON-RPC door with one verb, which may call another app. */
async function app(owner: string, next?: () => string) {
  const recorder = createRecorder();
  const observer = createObserver({ owner, manifest: SET, publish: recorder.publish });
  const server = createServer((req, res) => {
    void observer
      .timed('job.start', {}, 'cli', readCallIds(req.headers), async (ids) => {
        if (next) await flitoolsCall('job.start', {}, { app: owner, url: next(), ids });
        return 1;
      })
      .then((result) => res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result })));
  });
  servers.push(server);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { url, events: recorder.events };
}

describe('x-fli-run: one run number across apps', () => {
  it('a run number sent to app A, which calls app B, lands on both events', async () => {
    const b = await app('app-b');
    const a = await app('app-a', () => b.url);
    await fetch(a.url, {
      method: 'POST',
      headers: { 'x-fli-run': 'run-42', 'x-fli-trace': 't-1' },
    });
    expect([...a.events, ...b.events].map((e) => [e.owner, e.ids?.run, e.ids?.trace])).toEqual([
      ['app-a', 'run-42', 't-1'],
      ['app-b', 'run-42', 't-1'],
    ]);
  });

  it('drops a bad run number, and makes none up', () => {
    for (const bad of ['two words', 'a/b', 'r'.repeat(81), '']) {
      expect(readCallIds({ 'x-fli-run': bad })).not.toHaveProperty('run');
      expect(callHeaders({ run: bad })).not.toHaveProperty('x-fli-run');
    }
    expect(readCallIds({})).not.toHaveProperty('run');
    expect(callHeaders({ run: 'r-1' })['x-fli-run']).toBe('r-1');
  });

  it('wins over a job id in an input, which stays an input', () => {
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    observer.called('job.start', { jobId: 'job-7' }, 'cli', readCallIds({ 'x-fli-run': 'run-1' }));
    expect(recorder.events[0]).toMatchObject({ ids: { run: 'run-1' }, params: { jobId: 'job-7' } });
  });

  it('never sends on a job id read from an input as the run number', () => {
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    const ids = observer.called('job.start', { jobId: 'job-7' }, 'cli');
    expect(recorder.events[0]?.ids?.run).toBe('job-7');
    expect(callHeaders(ids)).not.toHaveProperty('x-fli-run');
  });
});
