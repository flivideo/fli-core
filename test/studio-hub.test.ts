import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import {
  clearPlace,
  controlFilePath,
  hubCall,
  sendTell,
  setPlace,
  writeControlFile,
  type TellMessage,
} from '../src/index.js';
import { tempDir } from './helpers/fixtures.js';

const TOKEN = 'k'.repeat(32);
let server: Server | null = null;
const seen: Array<{
  auth?: string;
  principal?: string;
  body: { method: string; params: Record<string, unknown> };
}> = [];

afterEach(async () => {
  seen.length = 0;
  await new Promise((r) => (server ? server.close(r) : r(null)));
  server = null;
});

/** A stand-in hub door: answers like the real one and publishes its control file in `home`. */
async function fakeHub(
  home: string,
  answer: (method: string, params: Record<string, unknown>) => unknown,
  status = 200,
) {
  const stub = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const body = JSON.parse(raw) as {
        id: number;
        method: string;
        params: Record<string, unknown>;
      };
      seen.push({
        auth: req.headers.authorization,
        principal: req.headers['x-fli-principal'] as string,
        body,
      });
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({
          jsonrpc: '2.0',
          id: body.id,
          ...(answer(body.method, body.params) as object),
        }),
      );
    });
  });
  server = stub;
  await new Promise<void>((r) => stub.listen(0, '127.0.0.1', () => r()));
  const port = (stub.address() as AddressInfo).port;
  await writeControlFile(controlFilePath('flistudio', { home }), {
    port,
    token: TOKEN,
    pid: process.pid,
  });
  return port;
}

const MESSAGE: TellMessage = {
  v: 1,
  app: 'example-app',
  open: { kind: 'cut', id: 'main', label: 'Main cut' },
  moment: {
    capturedAt: '2026-01-02T03:04:05.000+00:00',
    origin: 'key',
    position: { unit: 'seconds', value: 83.2, label: '01:23' },
  },
  said: { text: 'the join clips a word', channel: 'ui' },
  from: 'human:ui',
  to: null,
  detail: { 'example-app': { at: 83.2 } },
};

describe('the hub client (place.set, tell.send)', () => {
  it('says a place as agent:<app> with the control file token', async () => {
    const home = await tempDir();
    await fakeHub(home, () => ({
      result: { app: 'example-app', at: 'x', cleared: false, apps: ['example-app'] },
    }));
    const r = await setPlace(
      {
        brand: 'b',
        project: 'p1',
        open: { kind: 'cut', id: 'main' },
        position: { unit: 'seconds', value: 5 },
      },
      { app: 'example-app', home },
    );
    expect(r.kind).toBe('ok');
    expect(seen[0]).toEqual({
      auth: `Bearer ${TOKEN}`,
      principal: 'agent:example-app',
      body: expect.objectContaining({
        method: 'place.set',
        params: {
          app: 'example-app',
          brand: 'b',
          project: 'p1',
          open: { kind: 'cut', id: 'main' },
          position: { unit: 'seconds', value: 5 },
        },
      }),
    });
  });

  it('clears a place', async () => {
    const home = await tempDir();
    await fakeHub(home, () => ({
      result: { app: 'example-app', at: 'x', cleared: true, apps: [] },
    }));
    await clearPlace({ app: 'example-app', home });
    expect(seen[0]?.body.params).toEqual({ app: 'example-app', clear: true });
  });

  it('sends a Tell and answers the saved note', async () => {
    const home = await tempDir();
    const note = {
      schema: 2,
      id: 'n1',
      at: '2026-01-02T03:04:06.000+00:00',
      by: 'human:ui',
      kind: 'note',
      channel: 'ui',
      where: { brand: 'b', project: 'p1' },
      target: { app: 'example-app', entityType: 'moment', entityId: 'main@83.2' },
      text: 'the join clips a word',
      meta: { tell: MESSAGE },
    };
    const value = {
      note,
      file: '/x/fli.notes.jsonl',
      thread: 'b/p1',
      published: true,
    };
    await fakeHub(home, () => ({ result: value }));
    const r = await sendTell(
      { brand: 'b', project: 'p1', message: MESSAGE, words: 'and so we' },
      { app: 'example-app', home },
    );
    expect(r).toMatchObject({ kind: 'ok', value });
    expect(seen[0]?.body.method).toBe('tell.send');
    expect(seen[0]?.body.params).toEqual({
      brand: 'b',
      project: 'p1',
      message: MESSAGE,
      words: 'and so we',
    });
  });

  it('is quiet when FliStudio is not running: unavailable, not-running, nothing thrown', async () => {
    const home = await tempDir();
    const r = await sendTell(
      { brand: 'b', project: 'p1', message: MESSAGE },
      { app: 'example-app', home },
    );
    expect(r).toMatchObject({ kind: 'unavailable', cause: 'not-running' });
  });

  it('a stale control file is not-running', async () => {
    const home = await tempDir();
    await writeControlFile(controlFilePath('flistudio', { home }), {
      port: 1,
      token: TOKEN,
      pid: 999_999_999,
    });
    expect(await setPlace({}, { app: 'example-app', home })).toMatchObject({
      kind: 'unavailable',
      cause: 'not-running',
    });
  });

  it('a door that is gone is no-answer', async () => {
    const home = await tempDir();
    await fakeHub(home, () => ({ result: {} }));
    await new Promise((r) => server?.close(r));
    server = null;
    expect(await setPlace({}, { app: 'example-app', home })).toMatchObject({
      kind: 'unavailable',
      cause: 'no-answer',
    });
  });

  it('a refusal keeps its failure mode', async () => {
    const home = await tempDir();
    await fakeHub(home, () => ({
      error: { code: -32010, message: 'No project', data: { failureMode: 'project-not-found' } },
    }));
    expect(
      await sendTell({ brand: 'b', project: 'zz', message: MESSAGE }, { app: 'example-app', home }),
    ).toEqual({
      kind: 'refused',
      failureMode: 'project-not-found',
      message: 'No project',
    });
  });

  it('an answer outside the contract is a refusal, never a value', async () => {
    const home = await tempDir();
    await fakeHub(home, () => ({ result: { note: { id: 'n1' } } }));
    expect(
      await sendTell({ brand: 'b', project: 'p1', message: MESSAGE }, { app: 'example-app', home }),
    ).toMatchObject({ kind: 'refused', failureMode: 'internal' });
  });

  it('a 404 is no-door', async () => {
    const home = await tempDir();
    await fakeHub(home, () => ({}), 404);
    expect(await hubCall('place.set', {}, { app: 'example-app', home })).toMatchObject({
      kind: 'unavailable',
      cause: 'no-door',
    });
  });
});
