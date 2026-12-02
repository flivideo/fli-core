import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseRecording } from '../src/recording.js';
import { readIdentity } from '../src/identity.js';
import { type CallAnswer } from '../src/openrpc.js';
import { isAlias, isPersonOnly } from '../src/mcp-tools.js';
import { manifest } from './helpers/mcp-fixture.js';
import { assertEveryVerbProven, createSampleProject } from '../src/testing.js';

describe('createSampleProject', () => {
  it('builds a brand root, a project with an identity, recordings and their transcripts', async () => {
    const s = createSampleProject({ recordings: 4 });
    try {
      expect(existsSync(path.join(s.brandRoot, 'fli.brand.json'))).toBe(true);
      const id = await readIdentity(s.projectDir);
      expect(id).toMatchObject({ kind: 'valid' });
      expect(s.ids).toEqual({ brand: 'sample', project: 'z01-sample-project', code: 'z01' });
      expect(s.recordings).toHaveLength(4);
      for (const r of s.recordings) {
        expect(parseRecording(path.basename(r))).not.toBeNull();
        expect(existsSync(path.join(s.projectDir, r))).toBe(true);
      }
      for (const t of s.transcripts) {
        expect(readFileSync(path.join(s.projectDir, t), 'utf8')).toContain('-->');
      }
    } finally {
      s.cleanup();
    }
  });

  it('reset undoes changes and deletions; cleanup removes everything it made', () => {
    const s = createSampleProject();
    const file = path.join(s.projectDir, s.recordings[0] as string);
    writeFileSync(file, 'changed');
    rmSync(path.join(s.projectDir, s.transcripts[1] as string));
    s.reset();
    expect(readFileSync(file, 'utf8')).toContain('placeholder');
    expect(existsSync(path.join(s.projectDir, s.transcripts[1] as string))).toBe(true);
    s.cleanup();
    expect(existsSync(s.parent)).toBe(false);
  });

  it('never uses a real brand, and refuses a bad code', () => {
    expect(() => createSampleProject({ code: 'A1' })).toThrow(/project code/);
    const s = createSampleProject();
    expect(s.identity.brand).toBe('sample');
    s.cleanup();
  });
});

describe('assertEveryVerbProven', () => {
  const doc = manifest();
  it('knows the verbs it is about to prove', () => {
    expect(doc.methods.map((m) => m.name)).toEqual(
      expect.arrayContaining(['cut.list', 'settings.get']),
    );
  });

  const everyOther = Object.fromEntries(
    doc.methods
      .filter((m) => !isAlias(m) && !isPersonOnly(m))
      .filter((m) => !['cut.list', 'settings.get'].includes(m.name))
      .map((m) => [m.name, 'needs a rendered edit, covered by the app’s own render test']),
  );
  const answer = (verb: string): CallAnswer =>
    verb === 'cut.list'
      ? { ok: true, value: { cuts: ['x'] } }
      : { ok: true, value: { lang: 'en' } };

  it('passes when each callable verb is proved or skipped with a reason', async () => {
    const s = createSampleProject();
    try {
      const report = await assertEveryVerbProven({
        manifest: doc,
        sample: s,
        call: (verb) => answer(verb),
        cases: [
          { verb: 'cut.list', input: (x) => ({ edit: x.ids.project }), expect: { ok: true } },
          {
            verb: 'settings.get',
            input: {},
            expect: { ok: true, check: (v) => expect(v).toEqual({ lang: 'en' }) },
          },
        ],
        skipped: everyOther,
      });
      expect(report.proved).toBe(2);
    } finally {
      s.cleanup();
    }
  });

  it('fails, listing everything: an unproved verb, a wrong answer, a bare skip, a case for nothing', async () => {
    const s = createSampleProject();
    try {
      const [first] = Object.keys(everyOther) as [string];
      const rest = Object.fromEntries(Object.entries(everyOther).filter(([k]) => k !== first));
      await expect(
        assertEveryVerbProven({
          manifest: doc,
          sample: s,
          call: (verb) => answer(verb),
          cases: [
            { verb: 'cut.list', input: {}, expect: { refused: 'forbidden' } },
            {
              verb: 'settings.get',
              input: {},
              expect: {
                ok: true,
                check: () => {
                  throw new Error('nope');
                },
              },
            },
            { verb: 'ghost.verb', input: {}, expect: { ok: true } },
          ],
          skipped: { ...rest, 'export.start': 'x' },
        }),
      ).rejects.toThrow(
        /no case and no reason to skip[\s\S]*not a reason[\s\S]*wanted forbidden, got ok[\s\S]*the answer was wrong: nope[\s\S]*not callable/,
      );
    } finally {
      s.cleanup();
    }
  });

  it('resets the project before each case', async () => {
    const s = createSampleProject();
    const seen: boolean[] = [];
    const gone = path.join(s.projectDir, s.transcripts[0] as string);
    try {
      await assertEveryVerbProven({
        manifest: doc,
        sample: s,
        call: () => {
          seen.push(existsSync(gone));
          rmSync(gone);
          return { ok: true, value: null };
        },
        cases: [
          { verb: 'cut.list', input: {}, expect: { ok: true } },
          { verb: 'settings.get', input: {}, expect: { ok: true } },
        ],
        skipped: everyOther,
      });
      expect(existsSync(gone)).toBe(true);
    } finally {
      s.cleanup();
    }
    expect(seen).toEqual([true, true]);
  });
});
