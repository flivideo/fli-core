import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  createObserver,
  defineCapabilities,
  defineCapability,
  readCallIds,
  sentCallIds,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const SET = defineCapabilities({
  'job.get': defineCapability({
    kind: 'query',
    description: 'A toy poll.',
    input: z.object({ id: z.string() }),
    output: z.unknown(),
    sideEffects: 'read-only',
    idempotent: true,
    confirmationRequired: false,
    failureModes: [],
    logSafe: ['id'],
  }),
});

const rig = () => {
  const recorder = createRecorder();
  const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
  const poll = (ids: ReturnType<typeof sentCallIds>) =>
    observer.timed('job.get', { id: 'j-1' }, 'cli', ids, () => 1);
  return { observer, poll, events: recorder.events };
};

describe('a trace the caller sent, or one made at the door', () => {
  it('readCallIds says which it is', () => {
    expect(readCallIds({})).toMatchObject({ traceMade: true });
    expect(readCallIds({ 'x-fli-trace': 'not a trace' })).toMatchObject({ traceMade: true });
    expect(readCallIds({ 'x-fli-trace': 't-1' })).toEqual({ trace: 't-1' });
  });

  it('two polls with no trace sent are one event', async () => {
    const { observer, poll, events } = rig();
    await poll(sentCallIds({}));
    await poll(sentCallIds({}));
    await observer.flush();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ count: 2 });
  });

  it('keeps a sent trace, caller and run', async () => {
    const headers = {
      'x-fli-trace': 't-1',
      'x-fli-run': 'r-1',
      'x-fli-on-behalf-of': 'human:ui',
    };
    expect(sentCallIds(headers)).toEqual({ trace: 't-1', run: 'r-1', user: 'human:ui' });
    expect(sentCallIds({ 'x-fli-run': 'r-1' })).toEqual({ run: 'r-1' });
    const { observer, poll, events } = rig();
    await poll(sentCallIds({ 'x-fli-trace': 't-1' }));
    await poll(sentCallIds({ 'x-fli-trace': 't-2' }));
    await observer.flush();
    expect(events.map((e) => e.ids?.trace)).toEqual(['t-1', 't-2']);
  });

  it('a batch door that keeps readCallIds still ties its calls, apart from other batches', async () => {
    const { observer, poll, events } = rig();
    for (let batch = 0; batch < 2; batch++) {
      const shared = readCallIds({});
      await poll(shared);
      await poll(shared);
    }
    await observer.flush();
    expect(events.map((e) => e.count)).toEqual([2, 2]);
    expect(events[0]?.ids?.trace).not.toBe(events[1]?.ids?.trace);
  });
});
