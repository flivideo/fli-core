import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  ON_WORD_MIN_WORDS,
  OnWord,
  authorize,
  defineCapability,
  describeCapabilities,
  onWordInput,
  onWordOf,
  onWordStamp,
  permissionOf,
  permissionSummary,
  isHumanOnly,
} from '../src/index.js';

const base = {
  kind: 'command' as const,
  output: z.object({ ok: z.boolean() }),
  sideEffects: 'reversible-write' as const,
  idempotent: true,
  confirmationRequired: false,
  failureModes: [],
};
const Input = z.object({ angle: z.string(), accept: z.boolean().optional(), ...onWordInput });
const onWordVerb = defineCapability({
  ...base,
  description: 'Set the angle.',
  input: Input,
  humanOnly: 'agent-on-word',
});
const mixed = defineCapability({
  ...base,
  description: 'Outline.',
  input: Input,
  humanOnly: { when: (i) => i.accept === true, note: 'accept: true', state: 'agent-on-word' },
});
const good = {
  quote: 'set the angle to the harder question',
  channel: 'codex:zoe',
  turn: 'msg-41',
};

describe('agent-on-word', () => {
  it('migrates the old booleans on read', () => {
    const open = defineCapability({ ...base, description: 'a', input: Input });
    const shut = defineCapability({ ...base, description: 'b', input: Input, humanOnly: true });
    expect(permissionOf(open)).toBe('agent');
    expect(permissionOf(shut)).toBe('human');
    expect(permissionSummary(onWordVerb)).toBe('agent-on-word');
    expect(permissionSummary(mixed)).toBe('by-input');
    expect(isHumanOnly(onWordVerb)).toBe(false);
  });

  it('refuses an agent or the CLI without onWord, with typed details', () => {
    for (const p of ['agent:zoe', 'agent:zoe@exec', 'cli']) {
      const a = authorize('story.angle.set', onWordVerb, p, { angle: 'x' });
      expect(a.ok).toBe(false);
      if (a.ok) continue;
      expect(a.refusal.failureMode).toBe('forbidden');
      expect(a.refusal.details).toMatchObject({
        permission: 'agent-on-word',
        onWord: 'missing',
        humanOnly: false,
      });
    }
  });

  it('lets the whole-verb fence (no input yet) pass; the onWord is read once the input is parsed', () => {
    expect(authorize('story.angle.set', onWordVerb, 'agent:zoe')).toMatchObject({
      ok: true,
      permission: 'agent-on-word',
    });
  });

  it('accepts an agent with a valid onWord and hands it back', () => {
    const a = authorize('story.angle.set', onWordVerb, 'agent:zoe', { angle: 'x', onWord: good });
    expect(a).toMatchObject({ ok: true, kind: 'agent', permission: 'agent-on-word', onWord: good });
  });

  it('needs no onWord from a person', () => {
    expect(authorize('story.angle.set', onWordVerb, 'human:ui', { angle: 'x' })).toMatchObject({
      ok: true,
    });
  });

  it('rejects an empty, too-short or badly-channelled quote', () => {
    for (const bad of [
      { ...good, quote: '' },
      { ...good, quote: '   ' },
      {
        ...good,
        quote: 'yes do it'
          .split(' ')
          .slice(0, ON_WORD_MIN_WORDS - 1)
          .join(' '),
      },
      { ...good, channel: 'Zoe' },
      { ...good, turn: ' ' },
    ]) {
      expect(OnWord.safeParse(bad).success).toBe(false);
      const a = authorize('story.angle.set', onWordVerb, 'agent:zoe', { angle: 'x', onWord: bad });
      expect(a.ok).toBe(false);
      if (!a.ok) expect(a.refusal.details).toMatchObject({ onWord: 'invalid' });
    }
    expect(OnWord.safeParse({ ...good, channel: 'phone' }).success).toBe(true);
    expect(onWordOf({ onWord: good })).toEqual(good);
    expect(onWordOf({})).toBeNull();
  });

  it('applies only to the inputs `when` picks out', () => {
    expect(authorize('story.outline.set', mixed, 'agent:zoe', { angle: 'x' })).toMatchObject({
      ok: true,
      permission: 'agent',
    });
    expect(
      authorize('story.outline.set', mixed, 'agent:zoe', { angle: 'x', accept: true }).ok,
    ).toBe(false);
    expect(
      authorize('story.outline.set', mixed, 'agent:zoe', {
        angle: 'x',
        accept: true,
        onWord: good,
      }),
    ).toMatchObject({ ok: true, permission: 'agent-on-word' });
  });

  it('stamps the change', () => {
    expect(onWordStamp('agent:zoe', OnWord.parse(good), '2026-11-22T05:00:00.000Z')).toEqual({
      by: 'agent:zoe',
      onWordOf: 'david',
      ...good,
      at: '2026-11-22T05:00:00.000Z',
    });
  });

  it('says the state in describe', () => {
    const metas = describeCapabilities({
      'story.angle.set': onWordVerb,
      'story.outline.set': mixed,
    });
    expect(metas[0]).toMatchObject({ permission: 'agent-on-word', humanOnly: false });
    expect(metas[1]).toMatchObject({
      permission: 'by-input',
      humanOnly: { when: 'accept: true', state: 'agent-on-word' },
    });
  });
});
