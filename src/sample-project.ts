import { randomUUID } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { CapabilityContract } from './capability.js';
import { BRAND_SETTINGS_FILE } from './brand-settings.js';
import { IDENTITY_FILE } from './app-file.js';
import type { ProjectIdentity } from './identity.js';
import { isAlias, isPersonOnly } from './mcp-tools.js';
import type { CallAnswer, OpenRpcDocument } from './openrpc.js';
import { recordingFileName } from './recording.js';

/**
 * The fixture kit: one sample project every app's tests share, so a verb that needs a project (a recording to cut, a
 * transcript to read, an edit to render) is PROVED against real files, not skipped. Neutral names only (`sample`,
 * `z01-sample`): never a real brand. The media files are placeholders (a few bytes), not decodable audio or video;
 * a verb that must decode brings its own real clip.
 *
 * Use: `const sample = createSampleProject()`, point the app's brand root at `sample.brandRoot`, call the verbs,
 * `sample.reset()` between cases that change the project, `sample.cleanup()` at the end.
 */

export type SampleProjectOptions = {
  /** The parent folder for the brand root. Default: a new folder under the OS temp directory. */
  parent?: string;
  /** Default `sample`. */
  brand?: string;
  /** One lowercase letter and two digits. Default `z01`. */
  code?: string;
  /** Default `sample-project`. */
  name?: string;
  /** How many recordings (chapters 1…n), each with a transcript. Default 3. */
  recordings?: number;
};

export type SampleProject = {
  /** The folder holding the brand root (what to clean up). */
  parent: string;
  /** `<parent>/<brand>`: the folder an app's brand root points at. */
  brandRoot: string;
  /** `<brandRoot>/<code>-<slug>`. */
  projectDir: string;
  identity: ProjectIdentity;
  /** Project-relative paths, `/`-separated. */
  recordings: string[];
  transcripts: string[];
  /** The ids a call would pass: `{ brand, project: '<code>-<slug>', code }`. */
  ids: { brand: string; project: string; code: string };
  /** Put the project back exactly as built (undo whatever a verb changed). */
  reset(): void;
  /** Remove everything this kit made. A parent the caller gave is left in place, only its brand folder is removed. */
  cleanup(): void;
};

const SRT = (slug: string): string =>
  `1\n00:00:00,000 --> 00:00:02,000\nThis is ${slug}, take one.\n\n2\n00:00:02,000 --> 00:00:05,000\nA second line of sample speech.\n\n`;

/** Build the sample project on disk, synchronously (a test's setup needs it before the first call). */
export function createSampleProject(options: SampleProjectOptions = {}): SampleProject {
  const brand = options.brand ?? 'sample';
  const code = options.code ?? 'z01';
  const slug = (options.name ?? 'sample-project').toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
  if (!/^[a-z]\d{2}$/.test(code))
    throw new Error(`sample project: "${code}" is not a project code`);
  if (!/^[a-z][a-z0-9-]*$/.test(brand))
    throw new Error(`sample project: "${brand}" is not a brand`);
  const given = options.parent !== undefined;
  const parent = options.parent ?? mkdtempSync(path.join(os.tmpdir(), 'fli-sample-'));
  const brandRoot = path.join(parent, brand);
  const folder = `${code}-${slug}`;
  const projectDir = path.join(brandRoot, folder);

  const identity: ProjectIdentity = {
    schema: 1,
    id: randomUUID(),
    brand,
    code,
    name: options.name ?? 'Sample project',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const put = (relative: string, content: string): void => {
    const file = path.join(projectDir, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  };

  mkdirSync(projectDir, { recursive: true });
  writeFileSync(
    path.join(brandRoot, BRAND_SETTINGS_FILE),
    `${JSON.stringify({ schema: 1, brand, colour: '#336699' }, null, 2)}\n`,
  );
  put(IDENTITY_FILE, `${JSON.stringify(identity, null, 2)}\n`);

  const recordings: string[] = [];
  const transcripts: string[] = [];
  const names = ['intro', 'middle', 'outro', 'extra', 'bonus', 'recap', 'notes', 'close'];
  const count = Math.max(1, Math.min(options.recordings ?? 3, 99));
  for (let n = 1; n <= count; n++) {
    const word = names[(n - 1) % names.length] as string;
    const base = recordingFileName({
      chapter: n,
      segment: 1,
      slug: n > names.length ? `${word}${n}` : word,
      tags: [],
      ext: 'mov',
    });
    recordings.push(`recordings/${base}`);
    put(`recordings/${base}`, 'sample placeholder, not decodable\n');
    const srt = `transcripts/${base.replace(/\.mov$/, '.srt')}`;
    transcripts.push(srt);
    put(srt, SRT(word));
  }
  put('videos/01-sample/01-cut.mp4', 'sample placeholder, not decodable\n');

  // The pristine copy lives beside the brand root, so a verb that rewrites the whole brand root cannot touch it.
  const pristine = path.join(parent, `.${brand}-pristine`);
  cpSync(brandRoot, pristine, { recursive: true });

  return {
    parent,
    brandRoot,
    projectDir,
    identity,
    recordings,
    transcripts,
    ids: { brand, project: folder, code },
    reset() {
      rmSync(brandRoot, { recursive: true, force: true });
      cpSync(pristine, brandRoot, { recursive: true });
    },
    cleanup() {
      rmSync(pristine, { recursive: true, force: true });
      rmSync(given ? brandRoot : parent, { recursive: true, force: true });
    },
  };
}

// ── proving, not skipping ────────────────────────────────────────────────────────────────────────────────────────────

/** What a proved verb must do. `ok` may check the value; `refused` names the failure mode it must answer. */
export type ProvenCase = {
  verb: string;
  input: Record<string, unknown> | ((sample: SampleProject) => Record<string, unknown>);
  expect: { ok: true; check?: (value: unknown) => void } | { refused: string };
};

export type ProvenOptions = {
  manifest: OpenRpcDocument | Readonly<Record<string, CapabilityContract>>;
  sample: SampleProject;
  /** The app's real seam, as an agent: the answer, not a transport. */
  call: (verb: string, input: Record<string, unknown>) => Promise<CallAnswer> | CallAnswer;
  cases: readonly ProvenCase[];
  /**
   * Verbs that are NOT proved, each with why. Every callable verb must be in `cases` or here, so a new verb cannot
   * slip in unproved, and a skip is a written reason a reader can challenge.
   */
  skipped?: Readonly<Record<string, string>>;
};

export type ProvenReport = { proved: number; skipped: number };

const verbsOf = (manifest: ProvenOptions['manifest']): string[] =>
  Array.isArray((manifest as { methods?: unknown }).methods)
    ? (manifest as OpenRpcDocument).methods
        .filter((m) => !isAlias(m) && !isPersonOnly(m))
        .map((m) => m.name)
    : Object.entries(manifest as Record<string, CapabilityContract>)
        .filter(([, c]) => c.humanOnly !== true)
        .map(([name]) => name);

/**
 * Every verb an agent may call is either proved against the sample project or skipped with a reason. Each case runs on
 * a freshly reset project. Throws, listing everything wrong at once.
 */
export async function assertEveryVerbProven(options: ProvenOptions): Promise<ProvenReport> {
  const { sample, call, cases } = options;
  const skipped = options.skipped ?? {};
  const known = new Set(verbsOf(options.manifest));
  const problems: string[] = [];
  const covered = new Set(cases.map((c) => c.verb));
  for (const verb of known) {
    if (!covered.has(verb) && !Object.hasOwn(skipped, verb)) {
      problems.push(`${verb}: no case and no reason to skip it`);
    }
  }
  for (const verb of Object.keys(skipped)) {
    if (!known.has(verb)) problems.push(`${verb}: skipped, but it is not a callable verb`);
    else if (covered.has(verb)) problems.push(`${verb}: both proved and skipped`);
    else if ((skipped[verb] ?? '').trim().length < 10) {
      problems.push(`${verb}: the reason for skipping is not a reason`);
    }
  }
  for (const c of cases) {
    if (!known.has(c.verb)) {
      problems.push(`${c.verb}: a case for a verb that is not callable`);
      continue;
    }
    sample.reset();
    const input = typeof c.input === 'function' ? c.input(sample) : c.input;
    let answer: CallAnswer;
    try {
      answer = await call(c.verb, input);
    } catch (error) {
      problems.push(`${c.verb}: threw ${(error as Error).message}`);
      continue;
    }
    if ('refused' in c.expect) {
      const mode = answer.ok ? 'ok' : answer.error.failureMode;
      if (mode !== c.expect.refused)
        problems.push(`${c.verb}: wanted ${c.expect.refused}, got ${mode}`);
    } else if (!answer.ok) {
      problems.push(
        `${c.verb}: wanted ok, refused ${answer.error.failureMode}: ${answer.error.message}`,
      );
    } else {
      try {
        c.expect.check?.(answer.value);
      } catch (error) {
        problems.push(`${c.verb}: the answer was wrong: ${(error as Error).message}`);
      }
    }
  }
  sample.reset();
  if (problems.length > 0) {
    throw new Error(
      `assertEveryVerbProven: ${problems.length} problem(s)\n${problems.map((p) => `  - ${p}`).join('\n')}`,
    );
  }
  return { proved: cases.length, skipped: Object.keys(skipped).length };
}
