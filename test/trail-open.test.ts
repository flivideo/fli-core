import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  createObserver,
  defineCapabilities,
  defineCapability,
  flushEvents,
  installFlushOnExit,
  type CallOutcome,
  type ToolEvent,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const SET = defineCapabilities({
  'file.upload': defineCapability({
    kind: 'command',
    description: 'A toy verb.',
    input: z.object({ id: z.string().optional() }),
    output: z.unknown(),
    sideEffects: 'reversible-write',
    idempotent: false,
    confirmationRequired: false,
    failureModes: [],
    logSafe: ['id'],
  }),
});

const rig = () => {
  const recorder = createRecorder();
  const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
  return { observer, events: recorder.events };
};

/** A call that answers only when told. */
function held(observer: ReturnType<typeof rig>['observer'], input: { id?: string } = {}) {
  let answer!: (value: string) => void;
  let fail!: (error: Error) => void;
  let outcome: CallOutcome = { ok: true };
  const call = observer.timed(
    'file.upload',
    input,
    'cli',
    undefined,
    () =>
      new Promise<string>((resolve, reject) => {
        answer = resolve;
        fail = reject;
      }),
    () => outcome,
  );
  return {
    call,
    answer: (next: CallOutcome = { ok: true }) => {
      outcome = next;
      answer('done');
      return call;
    },
    fail: () => fail(new Error('boom')),
  };
}

const ends = (events: ToolEvent[]) => events.map((e) => [e.ok, e.error]);
const UNANSWERED = [false, 'unanswered'];

afterEach(async () => {
  await flushEvents();
});

describe('calls still open at a stop', () => {
  it('a call that never answers, then a stop, leaves one unanswered event with its ms', async () => {
    const { observer, events } = rig();
    held(observer);
    expect(events).toHaveLength(0);
    await flushEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ ok: false, error: 'unanswered', kind: 'change' });
    expect(events[0]?.ms).toBeGreaterThanOrEqual(0);
  });

  it('observer.flush only sends: a call open then still gets its own event', async () => {
    const { observer, events } = rig();
    const call = held(observer);
    await observer.flush();
    expect(events).toEqual([]);
    await call.answer();
    await observer.flush();
    expect(ends(events)).toEqual([[true, undefined]]);
  });

  it('an answer or a throw after the stop adds nothing, and the caller still gets it', async () => {
    const { observer, events } = rig();
    const answered = held(observer);
    const thrown = held(observer);
    const stop = flushEvents();
    await expect(answered.answer()).resolves.toBe('done');
    thrown.fail();
    await expect(thrown.call).rejects.toThrow('boom');
    await stop;
    expect(ends(events)).toEqual([UNANSWERED, UNANSWERED]);
  });

  it('two stops write it once', async () => {
    const { observer, events } = rig();
    held(observer);
    await Promise.all([flushEvents(), flushEvents(), observer.flush()]);
    await flushEvents();
    expect(events).toHaveLength(1);
  });

  it('a dropped call, then a stop, leaves no event', async () => {
    const { observer, events } = rig();
    await held(observer).answer({ ok: true, drop: true });
    await flushEvents();
    expect(events).toEqual([]);
  });

  it('a drop after the stop began adds nothing to the one already written', async () => {
    const { observer, events } = rig();
    const call = held(observer);
    const stop = flushEvents();
    await call.answer({ ok: true, drop: true });
    await stop;
    expect(ends(events)).toEqual([UNANSWERED]);
  });

  it('reads an open call’s input when its event is written, not at the start', async () => {
    const { observer, events } = rig();
    const late: { id?: string } = {};
    const stopped: { id?: string } = { id: 'at-start' };
    const call = held(observer, late);
    late.id = 'at-answer';
    await call.answer();
    held(observer, stopped);
    delete stopped.id;
    await flushEvents();
    expect(events.map((e) => e.params)).toEqual([{ id: 'at-answer' }, undefined]);
  });

  describe.each(['SIGTERM', 'SIGINT'] as const)('on %s', (signal) => {
    let remove = () => {};
    beforeEach(() => {
      vi.spyOn(process, 'kill').mockImplementation(() => true);
    });
    afterEach(() => {
      remove();
      process.removeAllListeners(signal);
      vi.restoreAllMocks();
    });

    it('with no handler of the app’s, writes the open call at the signal', () => {
      const { observer, events } = rig();
      remove = installFlushOnExit();
      held(observer);
      process.emit(signal, signal);
      expect(ends(events)).toEqual([UNANSWERED]);
    });

    it('with an app handler, a call that answers before its flushEvents is ok', async () => {
      const { observer, events } = rig();
      process.on(signal, () => {});
      remove = installFlushOnExit();
      const call = held(observer);
      process.emit(signal, signal);
      await call.answer();
      await flushEvents();
      expect(ends(events)).toEqual([[true, undefined]]);
    });

    it('with an app handler, a call that never answers is written by its flushEvents, once', async () => {
      const { observer, events } = rig();
      process.on(signal, () => {});
      remove = installFlushOnExit();
      held(observer);
      process.emit(signal, signal);
      expect(events).toEqual([]);
      await flushEvents();
      await flushEvents();
      expect(ends(events)).toEqual([UNANSWERED]);
    });
  });
});
