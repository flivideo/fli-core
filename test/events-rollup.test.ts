import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { z } from 'zod';
import {
  MAX_OPEN_WINDOWS,
  PrincipalName,
  ToolEvent,
  authorize,
  createObserver,
  defineCapabilities,
  defineCapability,
  flushEvents,
  idsOfCaller,
  installFlushOnExit,
  newTraceId,
  principalFor,
  principalKind,
  publishEventSchema,
  toOpenRpc,
  wireEventSchema,
  type CapabilityContract,
  type ObserverOptions,
  type ToolEventIds,
} from '../src/index.js';
import {
  assertDoorEmits,
  assertEveryVerbEmits,
  assertFailureIsChange,
  assertTroubleNeverSlowsCalls,
  createRecorder,
} from '../src/testing.js';
import { createRollUp } from '../src/rollup.js';

const verb = (extra: Partial<CapabilityContract> = {}): CapabilityContract =>
  defineCapability({
    kind: 'query',
    description: 'A toy verb.',
    input: z.object({ id: z.string().optional(), note: z.string().optional() }),
    output: z.unknown(),
    sideEffects: 'read-only',
    idempotent: true,
    confirmationRequired: false,
    failureModes: [],
    logSafe: ['id'],
    ...extra,
  });

const SET = defineCapabilities({
  'config.get': verb(),
  'context.get': verb(),
  'config.set': verb({ kind: 'command', sideEffects: 'reversible-write' }),
  'work.watch': verb({ kind: 'task' }),
  'secret.get': verb({ humanOnly: true }),
});

const DOCUMENT = toOpenRpc({
  title: 'toy',
  version: '1',
  servers: [],
  capabilities: SET,
  codes: { forbidden: -32001 },
});

const START = Date.parse('2026-11-29T01:00:00.000Z');

/** An observer on fake timers: `t` follows the clock. */
function rig(extra: Partial<ObserverOptions> = {}) {
  vi.useFakeTimers({ now: START });
  const recorder = createRecorder();
  const observer = createObserver({
    owner: 'toy',
    manifest: SET,
    publish: recorder.publish,
    ...extra,
  });
  return { observer, events: recorder.events };
}

const at = (ms: number) => new Date(START + ms).toISOString();

afterEach(() => {
  void flushEvents();
  vi.useRealTimers();
});

describe.each([
  ['capability set', SET],
  ['OpenRPC document', DOCUMENT],
])('read or change, from a %s', (_name, manifest) => {
  const kindOf = (name: string, principal = 'agent:joy') => {
    const { observer, events } = rig({ manifest, rollUpMs: 0 });
    observer.called(name, {}, principal);
    return events[0]?.kind;
  };

  it('is a read only for a read-only verb that is not a task', () => {
    expect(kindOf('config.get')).toBe('read');
    expect(kindOf('config.set')).toBe('change');
    expect(kindOf('work.watch')).toBe('change');
  });

  it('is never a read when the fence refuses the caller', () => {
    expect(kindOf('config.get', 'probe!')).toBe('change');
    expect(kindOf('secret.get')).toBe('change');
    expect(kindOf('secret.get', 'app:flihub-ui')).toBe('change');
    expect(kindOf('secret.get', 'human:ui')).toBe('read');
  });
});

describe('roll-up', () => {
  it('sends 100 identical reads in a minute as one event with count 100', () => {
    const { observer, events } = rig();
    const traces: string[] = [];
    for (let i = 0; i < 100; i++) {
      traces.push(observer.called('config.get', { id: 'a', note: `n ${i}` }, 'agent:joy').trace);
      vi.advanceTimersByTime(500);
    }
    expect(events).toEqual([]);
    vi.advanceTimersByTime(10_000);
    expect(events).toEqual([
      {
        owner: 'toy',
        tool: 'config.get',
        t: at(0),
        principal: 'agent:joy',
        params: { id: 'a' },
        ids: { trace: traces[0] },
        kind: 'read',
        count: 100,
        first: at(0),
        last: at(49_500),
      },
    ]);
    expect(ToolEvent.parse(events[0])).toEqual(events[0]);
  });

  it('sends a change between them at once, and loses nothing', () => {
    const { observer, events } = rig();
    for (let i = 0; i < 50; i++) observer.called('config.get', {}, 'cli');
    observer.called('config.set', { id: 'a' }, 'cli');
    expect(events.map((e) => [e.tool, e.kind])).toEqual([['config.set', 'change']]);
    for (let i = 0; i < 50; i++) observer.called('config.get', {}, 'cli');
    vi.advanceTimersByTime(60_000);
    expect(events.map((e) => [e.tool, e.count])).toEqual([
      ['config.set', undefined],
      ['config.get', 100],
    ]);
  });

  it('never collapses changes, tasks or refusals', () => {
    const { observer, events } = rig();
    for (let i = 0; i < 3; i++) {
      observer.called('config.set', {}, 'cli');
      observer.called('work.watch', {}, 'cli');
      observer.called('secret.get', {}, 'cli');
      observer.called('config.get', {}, 'probe!');
      observer.refused('config.get', {}, 'cli');
    }
    expect(events).toHaveLength(15);
    expect(events.every((e) => e.kind === 'change' && e.count === undefined)).toBe(true);
  });

  it('takes a failed read out of its window and sends it alone', () => {
    const { observer, events } = rig();
    observer.called('config.get', {}, 'cli');
    const bad = observer.called('config.get', {}, 'cli');
    observer.called('config.get', {}, 'cli');
    observer.failed(bad);
    expect(events).toEqual([expect.objectContaining({ kind: 'change', ids: bad })]);
    observer.failed(bad);
    expect(events).toHaveLength(1);
    vi.advanceTimersByTime(60_000);
    expect(events[1]).toMatchObject({ kind: 'read', count: 2 });
  });

  it('sends only the failure when the only read in a window fails', () => {
    const { observer, events } = rig();
    observer.failed(observer.called('config.get', {}, 'cli'));
    vi.advanceTimersByTime(60_000);
    expect(events.map((e) => e.kind)).toEqual(['change']);
  });

  it('still sends a failure that arrives after its window closed', () => {
    const { observer, events } = rig();
    const slow = observer.called('config.get', {}, 'cli');
    vi.advanceTimersByTime(60_000);
    observer.failed(slow);
    expect(events.map((e) => e.kind)).toEqual(['read', 'change']);
  });

  it('does not send a change twice when it fails', () => {
    const { observer, events } = rig();
    observer.failed(observer.called('config.set', {}, 'cli'));
    observer.failed({ trace: 'unknown' });
    expect(events).toHaveLength(1);
  });

  it('keeps reads apart by verb, caller, safe params, original caller and owner', () => {
    const { observer, events } = rig({ owner: (tool) => tool.split('.')[0] as string });
    for (let i = 0; i < 2; i++) {
      observer.called('config.get', { id: 'a' }, 'cli');
      observer.called('config.get', { id: 'b' }, 'cli');
      observer.called('config.get', { id: 'a' }, 'agent:joy');
      observer.called('config.get', { id: 'a' }, 'cli', { user: 'human:ui' });
      observer.called('config.get', { id: 'a' }, 'cli', { run: 'r-1' });
      observer.called('context.get', { id: 'a' }, 'cli');
    }
    vi.advanceTimersByTime(60_000);
    expect(events.map((e) => e.count)).toEqual(Array(6).fill(2));
  });

  it('keeps forwarded chains apart, and rolls up within one chain', () => {
    const { observer, events } = rig();
    const one = newTraceId();
    const two = newTraceId();
    for (const trace of [one, two, one]) observer.called('config.get', {}, 'cli', { trace });
    // A trace that is not one is replaced, so it does not keep reads apart.
    observer.called('config.get', {}, 'cli', { trace: 'not a trace' });
    observer.called('config.get', {}, 'cli');
    vi.advanceTimersByTime(60_000);
    expect(events.map((e) => e.count)).toEqual([2, undefined, 2]);
    expect(events.slice(0, 2).map((e) => e.ids?.trace)).toEqual([one, two]);
  });

  it('starts at the next call when the first one fails', () => {
    const { observer, events } = rig();
    const calls = [0, 1, 2].map(() => {
      const ids = observer.called('config.get', {}, 'cli');
      vi.advanceTimersByTime(1000);
      return ids;
    });
    observer.failed(calls[0] as ToolEventIds);
    vi.advanceTimersByTime(60_000);
    expect(events[1]).toMatchObject({
      t: at(1000),
      ids: calls[1],
      count: 2,
      first: at(1000),
      last: at(2000),
    });
  });

  it('keeps counting when the first calls all fail but a later one worked', () => {
    const { observer, events } = rig();
    const calls = [0, 1, 2].map(() => observer.called('config.get', {}, 'cli'));
    observer.failed(calls[0] as ToolEventIds);
    observer.failed(calls[1] as ToolEventIds);
    vi.advanceTimersByTime(60_000);
    expect(events.map((e) => [e.kind, e.count])).toEqual([
      ['change', undefined],
      ['change', undefined],
      ['read', undefined],
    ]);
  });

  it('does not hold every call of a window', async () => {
    setFlagsFromString('--expose-gc');
    const gc = runInNewContext('gc') as () => void;
    const sent: ToolEvent[] = [];
    const rollUp = createRollUp(60_000, (event) => void sent.push(event));
    const refs: WeakRef<ToolEvent>[] = [];
    for (let i = 0; i < 100; i++) {
      const event: ToolEvent = { owner: 'toy', tool: 'a.b', t: at(i) };
      refs.push(new WeakRef(event));
      rollUp.add('k', event, START + i);
    }
    // A WeakRef holds its target until the current job ends.
    await new Promise((resolve) => setImmediate(resolve));
    gc();
    expect(refs.filter((ref) => ref.deref()).length).toBeLessThan(5);
    rollUp.flush();
    expect(sent).toEqual([expect.objectContaining({ count: 100, first: at(0), last: at(99) })]);
  });

  it('starts a new window after a minute, even when the timer is late', () => {
    const { observer, events } = rig();
    observer.called('config.get', {}, 'cli');
    observer.called('config.get', {}, 'cli');
    vi.setSystemTime(START + 90_000);
    observer.called('config.get', {}, 'cli');
    expect(events).toEqual([expect.objectContaining({ count: 2 })]);
    vi.advanceTimersByTime(60_000);
    expect(events[1]).toMatchObject({ t: at(90_000) });
    expect(events[1]?.count).toBeUndefined();
  });

  it('sends open windows on flush, per observer and for all of them', async () => {
    const one = rig();
    const two = createRecorder();
    const other = createObserver({ owner: 'two', manifest: SET, publish: two.publish });
    one.observer.called('config.get', {}, 'cli');
    one.observer.called('config.get', {}, 'cli');
    other.called('config.get', {}, 'cli');
    await expect(one.observer.flush()).resolves.toBe(true);
    expect(one.events).toEqual([expect.objectContaining({ count: 2 })]);
    expect(two.events).toEqual([]);
    await flushEvents();
    expect(two.events).toHaveLength(1);
    vi.advanceTimersByTime(60_000);
    expect(one.events.length + two.events.length).toBe(2);
  });

  it('sends held reads when the process runs out of work', () => {
    const { observer, events } = rig();
    observer.called('config.get', {}, 'cli');
    process.emit('beforeExit', 0);
    expect(events).toHaveLength(1);
  });

  it('sends the oldest window early rather than hold too many', () => {
    const { observer, events } = rig();
    for (let i = 0; i <= MAX_OPEN_WINDOWS; i++)
      observer.called('config.get', { id: `i${i}` }, 'cli');
    expect(events.map((e) => e.params)).toEqual([{ id: 'i0' }]);
    vi.advanceTimersByTime(60_000);
    expect(events).toHaveLength(MAX_OPEN_WINDOWS + 1);
  });

  it('never throws when publishing a held read fails', () => {
    const { observer } = rig({
      publish: () => {
        throw new Error('boom');
      },
    });
    observer.called('config.get', {}, 'cli');
    expect(() => vi.advanceTimersByTime(60_000)).not.toThrow();
  });
});

describe.each([
  ['capability set', (set: Record<string, CapabilityContract>) => set],
  [
    'OpenRPC document',
    (set: Record<string, CapabilityContract>) =>
      toOpenRpc({
        title: 'toy',
        version: '1',
        servers: [],
        capabilities: set,
        codes: { forbidden: -32001 },
      }),
  ],
])('roll-up of idempotent queries, from a %s', (_name, build) => {
  const preview = (extra: Partial<CapabilityContract> = {}) =>
    verb({ sideEffects: 'external-side-effect', ...extra });
  const PREVIEWS = defineCapabilities({
    'preview.frame': preview(),
    'preview.cache': preview({ sideEffects: 'reversible-write' }),
    'preview.wipe': preview({ sideEffects: 'destructive' }),
    'preview.once': preview({ idempotent: false }),
    'preview.set': preview({ kind: 'command' }),
    'preview.job': preview({ kind: 'task' }),
    'preview.mine': preview({ humanOnly: true }),
    'preview.person': preview({ principals: ['human'] }),
    'preview.word': preview({ humanOnly: 'agent-on-word' }),
    'preview.when': preview({ humanOnly: { when: () => false, note: 'sometimes' } }),
  });
  const setUp = () => rig({ manifest: build(PREVIEWS) });

  it.each(['preview.frame', 'preview.cache'])('sends 50 %s as one counted change', (name) => {
    const { observer, events } = setUp();
    for (let i = 0; i < 50; i++) {
      observer.called(name, { id: 'a' }, 'agent:joy');
      vi.advanceTimersByTime(100);
    }
    expect(events).toEqual([]);
    vi.advanceTimersByTime(60_000);
    expect(events).toEqual([
      expect.objectContaining({
        tool: name,
        kind: 'change',
        count: 50,
        first: at(0),
        last: at(4900),
      }),
    ]);
  });

  it('keeps callers and safe params apart', () => {
    const { observer, events } = setUp();
    for (let i = 0; i < 2; i++) {
      observer.called('preview.frame', { id: 'a' }, 'cli');
      observer.called('preview.frame', { id: 'b' }, 'cli');
      observer.called('preview.frame', { id: 'a' }, 'agent:joy');
    }
    vi.advanceTimersByTime(60_000);
    expect(events.map((e) => e.count)).toEqual([2, 2, 2]);
  });

  it.each([
    'preview.wipe',
    'preview.once',
    'preview.set',
    'preview.job',
    'preview.mine',
    'preview.person',
    'preview.word',
    'preview.when',
  ])('sends every %s at once, even from a person', (name) => {
    const { observer, events } = setUp();
    for (let i = 0; i < 50; i++) observer.called(name, {}, 'human:ui');
    expect(events).toHaveLength(50);
    expect(events.every((e) => e.kind === 'change' && e.count === undefined)).toBe(true);
    observer.failed(observer.called(name, {}, 'human:ui'));
    expect(events).toHaveLength(51);
  });

  it('sends each failure and refusal as its own event', () => {
    const { observer, events } = setUp();
    const calls = Array.from({ length: 5 }, () => observer.called('preview.frame', {}, 'cli'));
    for (const ids of calls.slice(0, 3)) observer.failed(ids);
    observer.refused('preview.frame', {}, 'cli');
    observer.called('preview.frame', {}, 'probe!');
    expect(events).toHaveLength(5);
    expect(events.every((e) => e.kind === 'change' && e.count === undefined)).toBe(true);
    expect(events.slice(0, 3).map((e) => e.ids)).toEqual(calls.slice(0, 3));
    vi.advanceTimersByTime(60_000);
    expect(events).toHaveLength(6);
    expect(events[5]).toMatchObject({ count: 2 });
  });

  it('sends every call at once with roll-up off, and a failure only once', () => {
    const { observer, events } = rig({ manifest: build(PREVIEWS), rollUpMs: 0 });
    observer.failed(observer.called('preview.frame', {}, 'cli'));
    expect(events).toHaveLength(1);
  });
});

describe('the kit with roll-up on', () => {
  it('still proves one event per verb, through each door, with the service in trouble', async () => {
    const recorder = createRecorder();
    const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
    const call = (name: string, input: unknown, principal: string) =>
      void observer.called(name, input, principal);
    // A read left over from before must not be counted against the first verb.
    call('config.get', {}, 'human:ui');
    await expect(
      assertEveryVerbEmits({ manifest: SET, recorder, callThroughSeam: call }),
    ).resolves.toEqual({ verbs: 5, events: 10 });
    await expect(
      assertDoorEmits({
        recorder,
        verb: 'config.get',
        doors: { rpc: (v) => call(v, {}, 'human:ui'), cli: (v) => call(v, {}, 'human:ui') },
      }),
    ).resolves.toEqual({ doors: 2, events: 2 });
    await assertTroubleNeverSlowsCalls({
      verb: 'config.get',
      principal: 'human:ui',
      calls: 5,
      build: (publish) => {
        const troubled = createObserver({ owner: 'toy', manifest: SET, publish });
        return (name, input, principal) => void troubled.called(name, input, principal);
      },
    });
  });
});

describe('the kit: a failed read', () => {
  const app = (reportsFailures: boolean, rollUpMs?: number) => {
    const recorder = createRecorder();
    const observer = createObserver({
      owner: 'toy',
      manifest: SET,
      publish: recorder.publish,
      ...(rollUpMs === undefined ? {} : { rollUpMs }),
    });
    const callThroughSeam = async (name: string, input: unknown, principal: string) => {
      const ids = observer.called(name, input, principal);
      try {
        await Promise.reject(new Error('the handler throws'));
      } catch (error) {
        if (reportsFailures) observer.failed(ids);
        throw error;
      }
    };
    return { manifest: SET, recorder, callThroughSeam, verb: 'config.get' };
  };

  it('passes a seam that reports it', async () => {
    await expect(assertFailureIsChange(app(true))).resolves.toBeUndefined();
  });

  it('fails a seam that does not', async () => {
    await expect(assertFailureIsChange(app(false))).rejects.toThrow(/observer\.failed/);
  });

  it('fails when the call is recorded twice', async () => {
    await expect(assertFailureIsChange(app(true, 0))).rejects.toThrow(/published 2 events/);
  });

  it('refuses to pass on a verb or caller that proves nothing', async () => {
    const good = app(true);
    await expect(assertFailureIsChange({ ...good, verb: 'config.set' })).rejects.toThrow(
      /not a read/,
    );
    await expect(assertFailureIsChange({ ...good, verb: 'no.such' })).rejects.toThrow(
      /not in the manifest/,
    );
    await expect(
      assertFailureIsChange({ ...good, verb: 'secret.get', acceptedPrincipal: 'cli' }),
    ).rejects.toThrow(/refuses cli/);
  });
});

describe('flush on exit', () => {
  const SIGNALS = ['SIGTERM', 'SIGINT'] as const;
  let remove: (() => void) | undefined;
  /** The test runner's own listeners, set aside so each case controls who is listening. */
  let others: [(typeof SIGNALS)[number], NodeJS.SignalsListener][] = [];
  let kill: MockInstance<typeof process.kill>;

  beforeEach(() => {
    others = SIGNALS.flatMap((s) => process.listeners(s).map((l) => [s, l] as (typeof others)[0]));
    for (const s of SIGNALS) process.removeAllListeners(s);
    kill = vi.spyOn(process, 'kill').mockImplementation(() => true);
  });

  afterEach(() => {
    remove?.();
    for (const s of SIGNALS) process.removeAllListeners(s);
    for (const [s, l] of others) process.on(s, l);
    kill.mockRestore();
  });

  const settled = () => new Promise((resolve) => setImmediate(resolve));

  it.each(SIGNALS)('sends held reads on %s, then ends by that signal', async (signal) => {
    const { observer, events } = rig();
    remove = installFlushOnExit();
    observer.called('config.get', {}, 'cli');
    observer.called('config.get', {}, 'cli');
    vi.useRealTimers();
    process.emit(signal, signal);
    expect(events).toEqual([expect.objectContaining({ count: 2 })]);
    process.emit(signal, signal);
    await settled();
    expect(kill.mock.calls).toEqual([[process.pid, signal]]);
    expect(process.listenerCount(signal)).toBe(0);
  });

  it.each(['on', 'once'] as const)(
    'leaves the ending to an app that listens with %s, after the reads are queued',
    async (how) => {
      const { observer, events } = rig();
      let queuedFirst = 0;
      process[how]('SIGTERM', () => void (queuedFirst = events.length));
      remove = installFlushOnExit();
      observer.called('config.get', {}, 'cli');
      vi.useRealTimers();
      process.emit('SIGTERM', 'SIGTERM');
      await settled();
      expect(queuedFirst).toBe(1);
      expect(kill).not.toHaveBeenCalled();
    },
  );

  it('is installed once, and can be removed', () => {
    remove = installFlushOnExit();
    expect(installFlushOnExit()).toBe(remove);
    expect(SIGNALS.map((s) => process.listenerCount(s))).toEqual([1, 1]);
    remove();
    expect(SIGNALS.map((s) => process.listenerCount(s))).toEqual([0, 0]);
  });

  it('ends the process once when a second copy of the package installed one too', async () => {
    remove = installFlushOnExit();
    vi.resetModules();
    const copy = await import('../src/publisher.js');
    const removeCopy = copy.installFlushOnExit();
    process.emit('SIGTERM', 'SIGTERM');
    await settled();
    expect(kill).toHaveBeenCalledTimes(1);
    removeCopy();
  });
});

describe('the new event fields', () => {
  const base = { owner: 'toy', tool: 'a.b', t: at(0) };

  it('are optional, so an older event still reads', () => {
    expect(publishEventSchema.parse(base)).toEqual(base);
  });

  it('are dropped when bad, never refusing the event', () => {
    const bad = { ...base, kind: 'poll', count: 0, first: 'then', last: 5 };
    expect(wireEventSchema.parse({ ...bad, seq: 1, receivedAt: at(0) })).toEqual({
      ...base,
      seq: 1,
      receivedAt: at(0),
    });
  });
});

describe('our own callers', () => {
  it('are named for a screen and for a poller', () => {
    expect(principalFor('ui')).toBe('human:ui');
    expect(principalFor('poller', 'flihub')).toBe('app:flihub-ui');
    expect(() => principalFor('poller', '')).toThrow();
    expect(() => principalFor('poller', 'Fli Hub')).toThrow();
    expect(() => principalFor('poller' as 'ui')).toThrow();
  });

  it('records an app name as itself and fences it as an agent', () => {
    const name = principalFor('poller', 'flihub');
    expect(PrincipalName.parse(name)).toBe(name);
    expect(principalKind(name)).toBe('agent');
    expect(idsOfCaller(name)).toEqual({ agent: name });
    expect(authorize('config.get', SET['config.get'], name).ok).toBe(true);
    expect(authorize('secret.get', SET['secret.get'], name).ok).toBe(false);
    for (const bad of ['app', 'app:', 'app:a b']) expect(principalKind(bad)).toBeNull();
  });
});
