import { createServer, get, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  createObserver,
  defineCapabilities,
  defineCapability,
  onAnswer,
  type CallOutcome,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const SET = defineCapabilities({
  'file.stream': defineCapability({
    kind: 'command',
    description: 'A toy verb.',
    input: z.object({}),
    output: z.unknown(),
    sideEffects: 'reversible-write',
    idempotent: false,
    confirmationRequired: false,
    failureModes: [],
  }),
});

let server: Server | undefined;
afterEach(async () => {
  server?.closeAllConnections();
  await new Promise((r) => (server ? server.close(r) : r(0)));
});

const until = async (done: () => boolean) => {
  for (let i = 0; i < 200 && !done(); i++) await new Promise((r) => setTimeout(r, 5));
};

/** A toy HTTP seam: the event is written when the answer ends, or is cut. */
async function seam(handler: (res: ServerResponse) => void | Promise<void>) {
  const recorder = createRecorder();
  const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
  server = createServer((_req, res) => {
    void observer.timed(
      'file.stream',
      {},
      'cli',
      undefined,
      () => new Promise<CallOutcome>((resolve) => onAnswer(res, resolve)),
      (outcome) => outcome,
    );
    // As a web framework does with a handler that throws after its headers: cut the connection.
    void (async () => handler(res))().catch(() => res.destroy());
  });
  await new Promise<void>((r) => server?.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { url, events: recorder.events };
}

const read = (url: string) => fetch(url).then((r) => r.text());

describe('an HTTP answer is ok only when it finished', () => {
  it('a handler that writes, then throws, is one event with ok false', async () => {
    const { url, events } = await seam((res) => {
      res.writeHead(200);
      res.write('half');
      throw new Error('disk');
    });
    await read(url).catch(() => {});
    await until(() => events.length > 0);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ ok: false, error: 'internal' });
    expect(typeof events[0]?.ms).toBe('number');
  });

  it('a stream the caller cuts off is one event with ok false', async () => {
    const { url, events } = await seam((res) => void res.write('half'));
    const request = get(url, (res) => res.once('data', () => request.destroy()));
    await until(() => events.length > 0);
    expect(events.map((e) => [e.ok, e.error])).toEqual([[false, 'internal']]);
  });

  it('a finished answer is judged by its status, or by the app', async () => {
    const good = await seam((res) => void res.end('all'));
    await read(good.url);
    await until(() => good.events.length > 0);
    expect(good.events.map((e) => [e.ok, e.error])).toEqual([[true, undefined]]);
    server?.close();
    const bad = await seam((res) => void res.writeHead(503).end());
    await read(bad.url);
    await until(() => bad.events.length > 0);
    expect(bad.events.map((e) => [e.ok, e.error])).toEqual([[false, 'internal']]);
  });

  it('a caller that leaves before the answer begins does not end the call', async () => {
    let finish = () => {};
    let left = false;
    const { url, events } = await seam((res) => {
      res.once('close', () => (left = true));
      finish = () => void res.end('late');
    });
    const request = get(url);
    request.on('error', () => {});
    await until(() => server !== undefined);
    await new Promise((r) => setTimeout(r, 20));
    request.destroy();
    await until(() => left);
    expect(events).toEqual([]);
    finish();
    await until(() => events.length > 0);
    expect(events.map((e) => e.ok)).toEqual([true]);
  });

  it('never throws into the answer, and reports once', () => {
    let reports = 0;
    const closers: (() => void)[] = [];
    const res = {
      statusCode: 200,
      headersSent: true,
      end: (text: string) => `sent ${text}`,
      once: (_event: 'close', listener: () => void) => closers.push(listener),
    };
    onAnswer(
      res,
      () => {
        reports++;
        throw new Error('report');
      },
      () => {
        throw new Error('judge');
      },
    );
    expect(res.end('x')).toBe('sent x');
    res.end('y');
    closers[0]?.();
    expect(reports).toBe(1);
  });
});
