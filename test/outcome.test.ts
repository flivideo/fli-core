import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  createObserver,
  defineCapabilities,
  defineCapability,
  wireEventSchema,
  type ToolEvent,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const verb = (read: boolean) =>
  defineCapability({
    kind: read ? 'query' : 'command',
    description: 'A toy verb.',
    input: z.object({ project: z.string() }),
    output: z.unknown(),
    sideEffects: read ? 'read-only' : 'reversible-write',
    idempotent: read,
    confirmationRequired: false,
    failureModes: [],
    logSafe: ['project'],
  });
const SET = defineCapabilities({ 'project.get': verb(true), 'project.set': verb(false) });

const rig = (rollUpMs = 0) => {
  const recorder = createRecorder();
  const observer = createObserver({
    owner: 'toy',
    manifest: SET,
    publish: recorder.publish,
    rollUpMs,
  });
  return { observer, events: recorder.events };
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('outcome events: ok, ms, error', () => {
  it('records ok and a duration after the answer, and returns the answer untouched', async () => {
    const { observer, events } = rig();
    const answer = await observer.timed(
      'project.set',
      { project: 'a01' },
      'agent:joy',
      undefined,
      async () => {
        await wait(25);
        return { done: 1 };
      },
    );
    expect(answer).toEqual({ done: 1 });
    expect(events).toHaveLength(1);
    const [e] = events as [ToolEvent];
    expect(e).toMatchObject({
      tool: 'project.set',
      kind: 'change',
      ok: true,
      params: { project: 'a01' },
    });
    expect(e.ms).toBeGreaterThanOrEqual(20);
    expect(e.error).toBeUndefined();
  });

  it('a judged refusal is ok:false with its failure mode, a change, sent at once', async () => {
    const { observer, events } = rig(60_000);
    await observer.timed(
      'project.get',
      { project: 'a01' },
      'agent:joy',
      undefined,
      () => ({ refused: 'forbidden' }),
      (a) => ({ ok: false, error: a.refused }),
    );
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ kind: 'change', ok: false, error: 'forbidden' });
  });

  it('a throw is ok:false, internal, and is rethrown as it was', async () => {
    const { observer, events } = rig();
    const boom = new Error('disk');
    await expect(
      observer.timed('project.set', { project: 'a01' }, 'agent:joy', undefined, () => {
        throw boom;
      }),
    ).rejects.toBe(boom);
    expect(events[0]).toMatchObject({ ok: false, error: 'internal', kind: 'change' });
    expect(JSON.stringify(events[0])).not.toContain('disk');
  });

  it('keeps only a kebab failure mode: a message cannot ride in error', async () => {
    const { observer, events } = rig();
    await observer.timed(
      'project.set',
      {},
      'agent:joy',
      undefined,
      () => 1,
      () => ({
        ok: false,
        error: 'No such file: /Users/x/secret.txt',
      }),
    );
    expect(events[0]).toMatchObject({ ok: false });
    expect(events[0]?.error).toBeUndefined();
  });

  it('a judge that throws leaves the call ok', async () => {
    const { observer, events } = rig();
    await observer.timed(
      'project.set',
      {},
      'agent:joy',
      undefined,
      () => 1,
      () => {
        throw new Error('bad judge');
      },
    );
    expect(events[0]).toMatchObject({ ok: true });
  });

  it('gives run the call ids, and the event carries the same trace', async () => {
    const { observer, events } = rig();
    let seen = '';
    await observer.timed('project.set', {}, 'agent:joy', { trace: 'chain-1' }, (ids) => {
      seen = ids.trace;
    });
    expect(seen).toBe('chain-1');
    expect(events[0]?.ids?.trace).toBe('chain-1');
    const made: string[] = [];
    await observer.timed(
      'project.set',
      {},
      'agent:joy',
      undefined,
      (ids) => void made.push(ids.trace),
    );
    expect(events[1]?.ids?.trace).toBe(made[0]);
  });

  it('identical successful reads still roll up, with the first call’s ms', async () => {
    const { observer, events } = rig(60_000);
    for (let i = 0; i < 3; i++) {
      await observer.timed('project.get', { project: 'a01' }, 'agent:joy', undefined, () => 1);
    }
    expect(events).toHaveLength(0);
    await observer.flush();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ kind: 'read', count: 3, ok: true });
    expect(typeof events[0]?.ms).toBe('number');
  });

  it('an event without outcome (older emitter) still parses, and the outcome fields survive the wire', () => {
    const base = {
      seq: 1,
      receivedAt: '2026-12-02T01:00:00.000Z',
      t: '2026-12-02T01:00:00.000Z',
      owner: 'toy',
      tool: 'project.get',
    };
    expect(wireEventSchema.parse(base).ok).toBeUndefined();
    expect(wireEventSchema.parse({ ...base, ok: false, ms: 12, error: 'forbidden' })).toMatchObject(
      {
        ok: false,
        ms: 12,
        error: 'forbidden',
      },
    );
    // A bad optional field is dropped, never a refusal of the event.
    expect(wireEventSchema.parse({ ...base, ok: 'yes', ms: -3, error: 'Not Kebab' })).toMatchObject(
      {
        tool: 'project.get',
      },
    );
  });

  it('called carries no outcome; refused says ok false, forbidden, and no duration', () => {
    const { observer, events } = rig();
    observer.called('project.set', { project: 'a01' }, 'agent:joy');
    observer.refused('project.set', { project: 'a01' }, 'agent:joy');
    expect(events.map((e) => [e.ok, e.ms, e.error])).toEqual([
      [undefined, undefined, undefined],
      [false, undefined, 'forbidden'],
    ]);
    expect(events[1]?.kind).toBe('change');
  });
});
