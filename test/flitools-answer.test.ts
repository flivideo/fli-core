import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { flitoolsCall, type FliToolsAnswer } from '../src/index.js';
import { tempDir } from './helpers/fixtures.js';

/**
 * The answer as it came (shared-drift B5). `flitoolsCall` reads the body whatever the HTTP status; `refused` and
 * `unavailable` carry `http: { status, body }`, so an app can word its own sentence without reading the reply itself.
 */

let server: Server | null = null;
afterEach(async () => {
  server?.closeAllConnections();
  await new Promise((r) => (server ? server.close(r) : r(null)));
  server = null;
});

async function door(reply: (res: ServerResponse) => void): Promise<string> {
  const s = createServer((req, res) => {
    req.resume();
    req.on('end', () => reply(res));
  });
  server = s;
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', () => r()));
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
}

const send = (status: number, text: string) => (res: ServerResponse) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(text);
};
const stall = (status: number) => (res: ServerResponse) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.write('{"result":');
};

async function ask(reply: (res: ServerResponse) => void): Promise<FliToolsAnswer<unknown>> {
  const url = await door(reply);
  return flitoolsCall('x.y', {}, { app: 'x', url, requestTimeoutMs: 300 });
}

const rpc = (rest: object) => JSON.stringify({ jsonrpc: '2.0', id: 1, ...rest });
const refusal = {
  error: { code: -32000, message: 'no such file', data: { failureMode: 'file-not-found' } },
};

describe('the answer as it came', () => {
  it('an ok answer is as it was, with no `http`', async () => {
    expect(await ask(send(200, rpc({ result: { a: 1 } })))).toEqual({
      kind: 'ok',
      value: { a: 1 },
    });
  });

  it('a refusal carries the status and the whole body, numeric code and all', async () => {
    expect(await ask(send(200, rpc(refusal)))).toEqual({
      kind: 'refused',
      failureMode: 'file-not-found',
      message: 'no such file',
      http: { status: 200, body: { jsonrpc: '2.0', id: 1, ...refusal } },
    });
  });

  it('a refusal with no message keeps fli-core’s words, and the body shows there were none', async () => {
    const out = await ask(send(200, rpc({ error: { code: -32000 } })));
    expect(out).toMatchObject({ kind: 'refused', message: 'FliTools refused.' });
    expect(out).toHaveProperty('http.body.error', { code: -32000 });
  });

  it('a refusal on an error status carries that status', async () => {
    const out = await ask(send(403, rpc(refusal)));
    expect(out).toHaveProperty('http.status', 403);
    expect(out).not.toHaveProperty('httpStatus');
  });

  it('a 404 with a body is still no-door, and hands the body back', async () => {
    const out = await ask(send(404, '{"error":{"message":"No route"}}'));
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'no-door' });
    expect((out as { reason: string }).reason).toMatch(/ has no \/api\/rpc\.$/);
    expect(out).toHaveProperty('http', { status: 404, body: { error: { message: 'No route' } } });
    expect(out).not.toHaveProperty('detail');
  });

  it('a 404 that is not JSON is still no-door, with the parser’s words', async () => {
    const out = await ask(send(404, 'Not Found'));
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'no-door' });
    expect((out as { detail: string }).detail).toMatch(/JSON/);
    expect(out).toHaveProperty('http', { status: 404 });
  });

  it('a 500 with no error in its body hands the body back, result and all', async () => {
    expect(await ask(send(500, '{"result":{"a":1}}'))).toEqual({
      kind: 'refused',
      failureMode: 'internal',
      message: 'FliTools answered 500.',
      httpStatus: 500,
      http: { status: 500, body: { result: { a: 1 } } },
    });
  });

  it.each([200, 500])('a %i that is not JSON has the status and the parser’s words', async (s) => {
    const out = await ask(send(s, '<html>'));
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'not-json', http: { status: s } });
    expect((out as { detail: string }).detail).toMatch(/JSON/);
    expect(out).not.toHaveProperty('http.body');
  });

  it.each([200, 500])('a %i body of null is an answer, not a throw', async (s) => {
    const out = await ask(send(s, 'null'));
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'not-json' });
    expect((out as { reason: string }).reason).toMatch(
      new RegExp(` answered ${s} with nothing in it\\.$`),
    );
    expect(out).toHaveProperty('http', { status: s, body: null });
  });

  it('no answer has no `http`', async () => {
    const out = await ask((res) => res.socket?.destroy());
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'no-answer' });
    expect(out).not.toHaveProperty('http');
  });

  it('headers that never come time out, with no `http`', async () => {
    const out = await ask(() => {});
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'timeout' });
    expect(out).not.toHaveProperty('http');
  });

  it.each([200, 500])('the time limit covers a %i body that never ends', async (s) => {
    const started = Date.now();
    const out = await ask(stall(s));
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'timeout', http: { status: s } });
    expect((out as { reason: string }).reason).toMatch(/stopped answering/);
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it('the time limit covers a 404 body that never ends, and it is still no-door', async () => {
    const started = Date.now();
    const out = await ask(stall(404));
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'no-door', http: { status: 404 } });
    expect(out).toHaveProperty('detail');
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it('not running has no `http`', async () => {
    const out = await flitoolsCall('x.y', {}, { app: 'x', home: await tempDir() });
    expect(out).toMatchObject({ kind: 'unavailable', cause: 'not-running' });
    expect(out).not.toHaveProperty('http');
  });
});
