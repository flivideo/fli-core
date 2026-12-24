import { describe, expect, it } from 'vitest';
import { flitoolsCall, submitAndWait } from '../src/index.js';

/** The widened client (shared-drift move 1): what FliChat, FliCut and FliHub each needed from their own copy. */

type Seen = {
  url: string;
  headers: Record<string, string>;
  body: { method: string; params: unknown };
  redirect?: string;
};

function fakeFetch(
  answer: (method: string, params: Record<string, unknown>) => Response | Promise<Response>,
) {
  const seen: Seen[] = [];
  const f = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as {
      method: string;
      params: Record<string, unknown>;
    };
    seen.push({
      url,
      headers: init.headers as Record<string, string>,
      body,
      ...(init.redirect ? { redirect: init.redirect } : {}),
    });
    return answer(body.method, body.params);
  }) as unknown as typeof fetch;
  return { f, seen };
}

const rpc = (out: object, status = 200) =>
  new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, ...out }), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const URL_ = 'http://127.0.0.1:7161';
const noSleep = () => Promise.resolve();

describe('the widened FliTools client', () => {
  it('sends the whole principal and extra headers when given, never over the content type', async () => {
    const { f, seen } = fakeFetch(() => rpc({ result: { fine: true } }));
    const out = await flitoolsCall(
      'audio.clean',
      { path: '/a.mp4' },
      {
        app: 'flicut',
        url: URL_,
        principal: 'app:flicut',
        headers: { 'x-fli-trace': 't1', 'content-type': 'text/plain' },
        fetch: f,
      },
    );
    expect(out).toEqual({ kind: 'ok', value: { fine: true } });
    expect(seen[0]?.url).toBe(`${URL_}/api/rpc`);
    expect(seen[0]?.headers['x-fli-principal']).toBe('app:flicut');
    expect(seen[0]?.headers['x-fli-trace']).toBe('t1');
    expect(seen[0]?.headers['content-type']).toBe('application/json');
    // a URL door carries no token, so redirects are left to fetch
    expect(seen[0]?.redirect).toBeUndefined();
  });

  it('names why FliTools could not be asked: no door, not JSON, no answer, timeout', async () => {
    const opts = { app: 'flicut', url: URL_ };
    expect(
      await flitoolsCall(
        'audio.clean',
        {},
        { ...opts, fetch: fakeFetch(() => new Response('nope', { status: 404 })).f },
      ),
    ).toMatchObject({
      kind: 'unavailable',
      cause: 'no-door',
      reason: expect.stringContaining('has no /api/rpc'),
    });

    expect(
      await flitoolsCall(
        'audio.clean',
        {},
        { ...opts, fetch: fakeFetch(() => new Response('<html>', { status: 502 })).f },
      ),
    ).toMatchObject({
      kind: 'unavailable',
      cause: 'not-json',
      reason: expect.stringContaining('answered 502, not JSON'),
    });

    const refused = fakeFetch(() => {
      throw new TypeError('fetch failed');
    });
    expect(await flitoolsCall('audio.clean', {}, { ...opts, fetch: refused.f })).toMatchObject({
      kind: 'unavailable',
      cause: 'no-answer',
      detail: 'fetch failed',
    });

    const slow = fakeFetch(() => {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    });
    expect(await flitoolsCall('audio.clean', {}, { ...opts, fetch: slow.f })).toMatchObject({
      kind: 'unavailable',
      cause: 'timeout',
    });
  });

  it('an HTTP error with no JSON-RPC error is a refusal carrying the status', async () => {
    const { f } = fakeFetch(() => rpc({}, 500));
    expect(await flitoolsCall('x.y', {}, { app: 'flichat', url: URL_, fetch: f })).toEqual({
      kind: 'refused',
      http: expect.objectContaining({ status: 500 }),
      failureMode: 'internal',
      message: 'FliTools answered 500.',
      httpStatus: 500,
    });
  });

  it('polls under its own principal, and reads a done-without-result submit from the status verb', async () => {
    const { f, seen } = fakeFetch((method) =>
      method === 'transcribe.run'
        ? rpc({ result: { id: 'j1', status: 'done' } })
        : rpc({ result: { id: 'j1', status: 'done', result: { text: 'hi' } } }),
    );
    const submitted: string[] = [];
    const out = await submitAndWait(
      'transcribe.run',
      { path: '/a.mp4', wait: false },
      'transcribe.job',
      {
        app: 'flicut',
        url: URL_,
        principal: 'app:flicut',
        pollPrincipal: 'app:flicut-transcribe',
        fetch: f,
        sleep: noSleep,
        onSubmit: (j) => submitted.push(j.id),
      },
    );
    expect(out).toEqual({
      kind: 'ok',
      value: { id: 'j1', status: 'done', result: { text: 'hi' } },
    });
    expect(seen.map((s) => [s.body.method, s.headers['x-fli-principal']])).toEqual([
      ['transcribe.run', 'app:flicut'],
      ['transcribe.job', 'app:flicut-transcribe'],
    ]);
    expect(submitted).toEqual(['j1']);
  });

  it('submits once more when FliTools forgot the job (restart), and only once', async () => {
    let submits = 0;
    let polls = 0;
    const forgetful = fakeFetch((method) => {
      if (method === 'transcribe.run')
        return rpc({ result: { id: `j${++submits}`, status: 'queued' } });
      polls++;
      return submits === 1
        ? rpc({ error: { message: 'No job j1', data: { failureMode: 'job-not-found' } } })
        : rpc({ result: { id: 'j2', status: 'done', result: {} } });
    });
    const out = await submitAndWait('transcribe.run', {}, 'transcribe.job', {
      app: 'flihub',
      url: URL_,
      fetch: forgetful.f,
      sleep: noSleep,
      resubmitIfForgotten: true,
    });
    expect(out).toMatchObject({ kind: 'ok', value: { id: 'j2' } });
    expect(submits).toBe(2);
    expect(polls).toBe(2);

    const alwaysForgets = fakeFetch((method) =>
      method === 'transcribe.run'
        ? rpc({ result: { id: 'j', status: 'queued' } })
        : rpc({ error: { message: 'No job j', data: { failureMode: 'job-not-found' } } }),
    );
    expect(
      await submitAndWait('transcribe.run', {}, 'transcribe.job', {
        app: 'flihub',
        url: URL_,
        fetch: alwaysForgets.f,
        sleep: noSleep,
        resubmitIfForgotten: true,
      }),
    ).toMatchObject({ kind: 'refused', failureMode: 'job-not-found' });
    expect(alwaysForgets.seen.filter((s) => s.body.method === 'transcribe.run')).toHaveLength(2);

    // Without the option a lost job is the refusal at once.
    const once = fakeFetch((method) =>
      method === 'transcribe.run'
        ? rpc({ result: { id: 'j', status: 'queued' } })
        : rpc({ error: { message: 'No job j', data: { failureMode: 'job-not-found' } } }),
    );
    await submitAndWait('transcribe.run', {}, 'transcribe.job', {
      app: 'flihub',
      url: URL_,
      fetch: once.f,
      sleep: noSleep,
    });
    expect(once.seen.filter((s) => s.body.method === 'transcribe.run')).toHaveLength(1);
  });
});
