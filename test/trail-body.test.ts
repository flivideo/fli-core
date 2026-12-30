import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { flitoolsCall } from '../src/index.js';

let server: Server | undefined;
afterEach(async () => {
  server?.closeAllConnections();
  await new Promise((r) => (server ? server.close(r) : r(0)));
});

async function flitools(answer: (res: ServerResponse) => void): Promise<string> {
  server = createServer((_req, res) => answer(res));
  await new Promise<void>((r) => server?.listen(0, '127.0.0.1', r));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

/** Headers, the start of a body, and never its end. */
const stalled = (status: number) => (res: ServerResponse) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.write('{');
};

const ask = (url: string, more: { bodyTimeoutMs?: number; requestTimeoutMs?: number } = {}) =>
  flitoolsCall('transcribe.find', {}, { app: 'toy', url, requestTimeoutMs: 60_000, ...more });

describe('flitoolsCall reads a body under its own limit', () => {
  it('a 404 whose body never ends fails within the body limit, not the call’s', async () => {
    const url = await flitools(stalled(404));
    const started = performance.now();
    const answer = await ask(url, { bodyTimeoutMs: 200 });
    expect(answer).toMatchObject({ kind: 'unavailable', cause: 'no-door' });
    expect(performance.now() - started).toBeLessThan(3000);
  }, 8000);

  it('any other body that stalls is a timeout', async () => {
    const url = await flitools(stalled(200));
    expect(await ask(url, { bodyTimeoutMs: 200 })).toMatchObject({
      kind: 'unavailable',
      cause: 'timeout',
    });
  }, 8000);

  it('has a limit of seconds when none is given', async () => {
    const url = await flitools(stalled(404));
    const started = performance.now();
    expect(await ask(url)).toMatchObject({ cause: 'no-door' });
    expect(performance.now() - started).toBeLessThan(15_000);
  }, 20_000);

  it('does not limit the wait for the answer to begin', async () => {
    const url = await flitools((res) => {
      setTimeout(() => {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end('{"jsonrpc":"2.0","id":1,"result":1}');
      }, 300);
    });
    expect(await ask(url, { bodyTimeoutMs: 100 })).toEqual({ kind: 'ok', value: 1 });
  });
});
