import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  createObserver,
  defineCapabilities,
  defineCapability,
  openRpcText,
  toOpenRpc,
  type CapabilityContract,
  type ObserverManifest,
  type ToolEvent,
} from '../src/index.js';
import { createRecorder } from '../src/testing.js';

const verb = (extra: Partial<CapabilityContract> = {}) =>
  defineCapability({
    kind: 'command',
    description: 'A toy verb.',
    input: z.object({ dryRun: z.boolean().optional() }),
    output: z.object({
      id: z.string().optional(),
      secretNote: z.string().optional(),
      clips: z.array(z.object({ clipId: z.string(), title: z.string() })).optional(),
      job: z.object({ n: z.number() }).optional(),
    }),
    sideEffects: 'reversible-write',
    idempotent: false,
    confirmationRequired: false,
    failureModes: [],
    ...extra,
  });
const SET = defineCapabilities({
  'clip.add': verb({ logRef: { id: 'project', 'clips.clipId': 'clip', 'job.n': 'job' } }),
});

const document = () =>
  toOpenRpc({ title: 'toy', version: '1', servers: [], capabilities: SET, codes: {} });

async function record(
  answer: unknown,
  manifest: ObserverManifest = SET,
  input: Record<string, unknown> = {},
  judge?: (a: unknown) => { ok: boolean; result?: unknown },
): Promise<ToolEvent> {
  const recorder = createRecorder();
  const observer = createObserver({ owner: 'toy', manifest, publish: recorder.publish });
  const got = await observer.timed('clip.add', input, 'cli', undefined, () => answer, judge);
  expect(got).toBe(answer);
  return recorder.events[0] as ToolEvent;
}

const RESULT = {
  id: 'p-1',
  secretNote: 'unmarked-id',
  clips: [
    { clipId: 'c-1', title: 'private words' },
    { clipId: 'c-2', title: 'more' },
    { clipId: 'c-1', title: 'again' },
  ],
  job: { n: 7 },
};
const REFS = [
  { kind: 'project', id: 'p-1' },
  { kind: 'clip', id: 'c-1' },
  { kind: 'clip', id: 'c-2' },
  { kind: 'job', id: '7' },
];

describe('x-log-ref: the records a call made or changed', () => {
  it('copies marked ids from the answer, bare or in the call envelope', async () => {
    expect((await record(RESULT)).refs).toEqual(REFS);
    expect((await record({ ok: true, value: RESULT })).refs).toEqual(REFS);
    expect(
      (await record({ body: RESULT }, SET, {}, () => ({ ok: true, result: RESULT }))).refs,
    ).toEqual(REFS);
  });

  it('never copies an unmarked result field', async () => {
    const event = await record(RESULT);
    expect(JSON.stringify(event)).toContain('c-1');
    expect(JSON.stringify(event)).not.toContain('unmarked-id');
    expect(JSON.stringify(event)).not.toContain('private words');
  });

  it('keeps id-shaped values only, at most 20', async () => {
    const clips = [
      { clipId: 'two words' },
      { clipId: '/Users/a/b' },
      { clipId: { name: 'x' } },
      { clipId: null },
      ...Array.from({ length: 30 }, (_, i) => ({ clipId: `c-${i}` })),
    ];
    const { refs } = await record({ id: 'a person', clips });
    expect(refs).toHaveLength(20);
    expect(refs?.[0]).toEqual({ kind: 'clip', id: 'c-0' });
  });

  it('says nothing for a failed call, a dry run or an answer without the ids', async () => {
    expect(await record(RESULT, SET, {}, () => ({ ok: false }))).not.toHaveProperty('refs');
    expect(await record(RESULT, SET, { dryRun: true })).not.toHaveProperty('refs');
    expect(await record('done')).not.toHaveProperty('refs');
    const trap = {
      get id(): string {
        throw new Error('no');
      },
    };
    expect((await record(trap)).tool).toBe('clip.add');
  });

  it('is written to the manifest, and read back from it', async () => {
    const doc = document();
    expect(doc.methods[0]).toMatchObject({
      result: { 'x-log-ref': { id: 'project', 'clips.clipId': 'clip', 'job.n': 'job' } },
    });
    const fromText = JSON.parse(openRpcText(doc)) as ObserverManifest;
    expect((await record(RESULT, fromText)).refs).toEqual(REFS);
  });

  it('refuses a mark that could record a secret, a bad kind or a field the result has not', () => {
    expect(() => verb({ logRef: { apiKey: 'key' } })).toThrow(/secret/);
    expect(() => verb({ logRef: { id: 'Not A Kind' } })).toThrow(/kind/);
    expect(() => verb({ logRef: { idd: 'project' } })).toThrow(/not a field/);
    const output = z.strictObject({ id: z.string() });
    expect(() => verb({ output, logRef: { idd: 'project' } })).toThrow(/not a field/);
    expect(() => verb({ output: output.optional(), logRef: { idd: 'project' } })).toThrow(
      /not a field/,
    );
    const loose = z.looseObject({ id: z.string() });
    expect(() => verb({ output: loose, logRef: { idd: 'project' } })).not.toThrow();
  });
});
