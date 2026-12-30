import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  answerJsonRpc,
  createObserver,
  defineCapabilities,
  defineCapability,
  recordRefused,
  tellRefused,
  type JsonRpcOptions,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const verb = defineCapability({
  kind: 'command',
  description: 'A toy verb.',
  input: z.object({ id: z.string().optional(), note: z.string().optional() }),
  output: z.unknown(),
  sideEffects: 'reversible-write',
  idempotent: false,
  confirmationRequired: false,
  failureModes: [],
  logSafe: ['id'],
});
const SET = defineCapabilities({ 'clip.add': verb, 'clip.cut': verb });

const rig = (more: Partial<JsonRpcOptions> = {}) => {
  const recorder = createRecorder();
  const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
  const ran: string[] = [];
  const refused = recordRefused(observer, {
    trace: 't-1',
    run: 'r-1',
    user: 'human:someone',
    agent: 'agent:x',
  });
  const answer = (body: unknown) =>
    answerJsonRpc(
      body,
      async (method) => {
        ran.push(method);
        return { ok: true, value: 1 };
      },
      { codes: {}, refused, ...more },
    );
  return { answer, refused, ran, events: recorder.events };
};

const request = (method: unknown, params: unknown, id: unknown = 1) => ({
  jsonrpc: '2.0',
  method,
  params,
  ...(id === undefined ? {} : { id }),
});

/** Everything an event of a refusal may say. */
const said = (tool: string, params?: Record<string, unknown>, error = 'invalid-input') => ({
  owner: 'toy',
  tool,
  t: expect.any(String),
  principal: 'agent:anonymous',
  ...(params ? { params } : {}),
  ids: { trace: 't-1', run: 'r-1' },
  kind: 'change',
  ok: false,
  error,
});

describe('a request refused before the seam leaves one event', () => {
  it('positional params: the verb and no other text', async () => {
    const { answer, ran, events } = rig();
    const reply = await answer(request('clip.add', ['private words']));
    expect(reply).toMatchObject({ error: { data: { failureMode: 'invalid-input' } } });
    expect(ran).toEqual([]);
    expect(events).toEqual([said('clip.add')]);
  });

  it('a bad envelope and a refused notification: marked params only', async () => {
    const { answer, events } = rig({ refuseNotifications: true });
    await answer({ method: 'clip.add', params: { id: 'c-1', note: 'private words' }, id: 1 });
    const params = { id: 'c-2', note: 'private words' };
    await answer({ jsonrpc: '2.0', method: 'clip.cut', params });
    expect(events).toEqual([said('clip.add', { id: 'c-1' }), said('clip.cut', { id: 'c-2' })]);
  });

  it('a batch of two claiming a person, refused for its caller', () => {
    const { refused, events } = rig();
    tellRefused(
      [
        request('clip.add', { id: 'c-1', note: 'private words' }),
        request('clip.cut', { note: 'private words' }),
      ],
      refused,
    );
    expect(events).toEqual([
      said('clip.add', { id: 'c-1' }, 'forbidden'),
      said('clip.cut', undefined, 'forbidden'),
    ]);
  });

  it('carries the app’s own name for bad input, in kebab', async () => {
    const { answer, events } = rig({ names: { invalidInput: 'badInput' } });
    await answer(request('clip.add', []));
    expect(events).toEqual([said('clip.add', undefined, 'bad-input')]);
  });

  it('says nothing for an unknown name, no name, or a call that runs', async () => {
    const { answer, refused, ran, events } = rig();
    await answer(request('private words', []));
    await answer(request(7, []));
    await answer('private words');
    await answer([]);
    tellRefused([[request('clip.add', {})], null, 'x'], refused);
    expect(events).toEqual([]);
    await answer(request('clip.add', {}));
    expect(ran).toEqual(['clip.add']);
    expect(events).toEqual([]);
  });

  it('a listener that throws never changes the answer', async () => {
    const { answer } = rig();
    const plain = await answer(request('clip.add', []));
    const thrown = await rig({
      refused: () => {
        throw new Error('no');
      },
    }).answer(request('clip.add', []));
    expect(thrown).toEqual(plain);
  });
});
