import { afterEach, describe, expect, it, vi } from 'vitest';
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
  principalFor,
  principalKind,
  publishEventSchema,
  toOpenRpc,
  wireEventSchema,
  type CapabilityContract,
  type ObserverOptions,
} from '../src/index.js';
import {
  assertDoorEmits,
  assertEveryVerbEmits,
  assertTroubleNeverSlowsCalls,
  createRecorder,
} from '../src/testing.js';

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
