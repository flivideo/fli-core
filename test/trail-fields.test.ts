import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  createObserver,
  defineCapabilities,
  defineCapability,
  wireEventSchema,
  type ObserverOptions,
  type ToolEvent,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const verb = defineCapability({
  kind: 'command',
  description: 'A toy verb.',
  input: z.object({ id: z.string().optional() }),
  output: z.unknown(),
  sideEffects: 'reversible-write',
  idempotent: false,
  confirmationRequired: false,
  failureModes: [],
});
const SET = defineCapabilities({ 'clip.add': verb });

const base = {
  seq: 1,
  receivedAt: '2026-12-02T01:00:00.000Z',
  t: '2026-12-02T01:00:00.000Z',
  owner: 'toy',
  tool: 'clip.add',
};

const eventWith = (mode: ObserverOptions['mode']): ToolEvent => {
  const recorder = createRecorder();
  createObserver({
    owner: 'toy',
    manifest: SET,
    publish: recorder.publish,
    ...(mode === undefined ? {} : { mode }),
  }).called('clip.add', {}, 'cli');
  return recorder.events[0] as ToolEvent;
};

describe('the event’s two new fields', () => {
  it('keeps mode and refs off the wire', () => {
    const refs = [{ kind: 'clip', id: 'c-1' }];
    expect(wireEventSchema.parse({ ...base, mode: 'demo', refs })).toMatchObject({
      mode: 'demo',
      refs,
    });
  });

  it('drops a planted bad mode or refs, never the event', () => {
    const bad = [
      { mode: 'staging' },
      { mode: 7 },
      { refs: 'c-1' },
      { refs: [{ kind: 'Clip Name', id: 'c-1' }] },
      { refs: [{ kind: 'clip', id: 'two words' }] },
      { refs: Array.from({ length: 21 }, (_, i) => ({ kind: 'clip', id: `c-${i}` })) },
    ];
    for (const planted of bad) {
      const parsed = wireEventSchema.parse({ ...base, ...planted });
      expect(parsed.tool).toBe('clip.add');
      expect(parsed.mode).toBeUndefined();
      expect(parsed.refs).toBeUndefined();
    }
  });

  it('an older reader strips them and still reads the event', () => {
    // The fields a 0.62.2 reader knows, as it declared them: an object that strips the rest.
    const older = z.object({
      seq: z.int(),
      receivedAt: z.string(),
      t: z.string(),
      owner: z.string(),
      tool: z.string(),
    });
    const sent = { ...base, mode: 'real', refs: [{ kind: 'clip', id: 'c-1' }] };
    expect(wireEventSchema.parse(sent).mode).toBe('real');
    expect(older.parse(sent)).toEqual(base);
  });

  it('records the mode the app says, fixed or per call, and drops a bad one', () => {
    expect(eventWith('demo').mode).toBe('demo');
    expect(eventWith(() => 'real').mode).toBe('real');
    expect(eventWith(() => 'staging').mode).toBeUndefined();
    expect(
      eventWith(() => {
        throw new Error('no dataset');
      }).tool,
    ).toBe('clip.add');
    expect(eventWith(undefined)).not.toHaveProperty('mode');
  });
});
