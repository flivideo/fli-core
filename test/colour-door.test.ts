import { execFile, execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  COLOUR_FALLBACK,
  COLOUR_RECIPE_NOT_APPLIED,
  ColourRecipeError,
  SDR709_ENCODE_ARGS,
  flitoolsColourDoor,
  type ColourDoorOptions,
  type ColourRunner,
  type ProbedColourStream,
} from '../src/index.js';

/**
 * The shared colour door (shared-drift move 2): every option the three app copies differed on, and the paths they
 * shared. FliTools is a fake `fetch` (or `rpc`); ffprobe is a fake runner that answers from a table. The pixel checks
 * run a real ffmpeg on generated clips, skipped on a machine without one.
 */

const HD = { width: 1920, height: 1080, pix_fmt: 'yuv420p', color_range: 'tv' };
const HLG: ProbedColourStream = {
  ...HD,
  pix_fmt: 'yuv420p10le',
  color_space: 'bt2020nc',
  color_transfer: 'arib-std-b67',
  color_primaries: 'bt2020',
};
const SDR: ProbedColourStream = {
  ...HD,
  color_space: 'bt709',
  color_transfer: 'bt709',
  color_primaries: 'bt709',
};
const TAGS = { primaries: 'bt709', transfer: 'bt709', space: 'bt709' };
const PLAN = {
  hdr: 'hlg',
  method: 'lut3d',
  tags: TAGS,
  filter: 'F',
  rgbFilter: 'R',
  graphicFilter: 'G',
  finalFilter: 'Z',
  outputArgs: ['-pix_fmt', 'yuv420p'],
  lut: null,
};
const VERDICT = { ok: true, unknown: [], mismatches: [], pixels: { pass: true, note: '' } };

let dir = '';
let source = '';
let output = '';
beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(tmpdir(), 'fli-colour-door-'));
  source = path.join(dir, 'source.mov');
  output = path.join(dir, 'out.mp4');
  await fs.writeFile(source, '');
  await fs.writeFile(output, '');
});
afterAll(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

/** ffprobe that answers from `streams` (by file name), and `duration` for a format query. */
const fakeProbe =
  (streams: Record<string, ProbedColourStream>, duration = '2'): ColourRunner =>
  (args) => {
    if (args.includes('format=duration')) return Promise.resolve({ code: 0, stdout: duration });
    const s = streams[path.basename(args[args.length - 1] as string)];
    return Promise.resolve(
      s ? { code: 0, stdout: JSON.stringify({ streams: [s] }) } : { code: 1, stdout: '' },
    );
  };
const noFfmpeg: ColourRunner = () =>
  Promise.resolve({ code: 1, stdout: '', stderr: 'no ffmpeg in unit tests' });

type Sent = {
  url: string;
  method: string;
  params: Record<string, unknown>;
  headers: Record<string, string>;
};
/** A FliTools that answers `answers[method]` (a `result`, or `{ error }`), and records what it was sent. */
function fakeFliTools(answers: Record<string, unknown>) {
  const sent: Sent[] = [];
  const f = ((url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string) as {
      method: string;
      params: Record<string, unknown>;
    };
    sent.push({
      url,
      method: body.method,
      params: body.params,
      headers: init.headers as Record<string, string>,
    });
    const a = answers[body.method];
    const json = a && typeof a === 'object' && 'error' in a ? a : { result: a };
    return Promise.resolve(new Response(JSON.stringify(json)));
  }) as typeof fetch;
  return { fetch: f, sent };
}

const door = <G extends boolean = true>(over: Partial<ColourDoorOptions<'flitest', G>> = {}) =>
  flitoolsColourDoor<'flitest', G>({
    app: 'FliTest',
    by: 'flitest',
    url: 'http://127.0.0.1:7161',
    principal: 'app:flitest',
    ffmpeg: noFfmpeg,
    ffprobe: fakeProbe({ 'source.mov': HLG, 'out.mp4': SDR }),
    ...over,
  } as ColourDoorOptions<'flitest', G>);

describe('colourPlan: FliTools answers', () => {
  it('asks video.colourplan with the principal and the app headers, and answers its chains', async () => {
    const ft = fakeFliTools({ 'video.colourplan': PLAN });
    const p = await door({ fetch: ft.fetch, headers: () => ({ 'x-fli-trace': 't1' }) }).colourPlan(
      source,
      dir,
    );
    expect(p).toEqual({
      kind: 'hlg',
      filter: 'F',
      rgbFilter: 'R',
      graphicFilter: 'G',
      finalFilter: 'Z',
      outputArgs: ['-pix_fmt', 'yuv420p'],
      tags: TAGS,
      by: 'flitools',
      warning: null,
    });
    expect(ft.sent[0]).toMatchObject({
      url: 'http://127.0.0.1:7161/api/rpc',
      method: 'video.colourplan',
      params: { input: source },
      headers: {
        'content-type': 'application/json',
        'x-fli-principal': 'app:flitest',
        'x-fli-trace': 't1',
      },
    });
  });

  it('names the kind from hdr and method: pq, lut3d = wide, matrix = sdr', async () => {
    const kinds = [];
    for (const [hdr, method] of [
      ['pq', 'lut3d'],
      ['none', 'lut3d'],
      ['none', 'matrix'],
    ]) {
      const ft = fakeFliTools({ 'video.colourplan': { ...PLAN, hdr, method } });
      kinds.push((await door({ fetch: ft.fetch }).colourPlan(source, dir)).kind);
    }
    expect(kinds).toEqual(['pq', 'wide', 'sdr']);
  });

  it('sends no principal when none is given', async () => {
    const ft = fakeFliTools({ 'video.colourplan': PLAN });
    await door({ fetch: ft.fetch, principal: undefined }).colourPlan(source, dir);
    expect(ft.sent[0]?.headers).toEqual({ 'content-type': 'application/json' });
  });

  it('accepts a LUT the plan names when this Mac has it', async () => {
    const lut = path.join(dir, 'there.cube');
    await fs.writeFile(lut, 'LUT');
    const ft = fakeFliTools({ 'video.colourplan': { ...PLAN, lut } });
    expect((await door({ fetch: ft.fetch }).colourPlan(source, dir)).by).toBe('flitools');
  });

  it('graphicFilter: false needs none in the answer and carries none (FliCut)', async () => {
    const plan: Partial<typeof PLAN> = { ...PLAN };
    delete plan.graphicFilter;
    const ft = fakeFliTools({ 'video.colourplan': plan });
    const p = await door<false>({ fetch: ft.fetch, graphicFilter: false }).colourPlan(source, dir);
    expect(p.by).toBe('flitools');
    expect('graphicFilter' in p).toBe(false);
  });
});

describe('colourPlan: the fallback, and why', () => {
  const reasonFor = async (over: Partial<ColourDoorOptions<'flitest', true>>) => {
    const p = await door(over).colourPlan(source, path.join(dir, 'luts'));
    expect(p.by).toBe('flitest');
    expect(p.warning).toMatch(
      new RegExp(
        `^${COLOUR_FALLBACK}: FliTools could not be asked \\(.*\\)\\. FliTest's own colour chain was used instead`,
      ),
    );
    return /\((.*)\)\. FliTest/.exec(p.warning ?? '')?.[1];
  };

  it("answers the app's own chain for the source, with the LUT written into dir", async () => {
    const p = await door({ url: null }).colourPlan(source, path.join(dir, 'own'));
    expect(p.kind).toBe('hlg');
    expect(p.filter).toContain('lut3d');
    expect(p.graphicFilter).toMatch(/^format=rgba,.*format=yuva420p,/);
    expect(p.finalFilter).toMatch(/^format=yuv420p,/);
    expect(p.outputArgs).toEqual(['-pix_fmt', 'yuv420p', ...SDR709_ENCODE_ARGS]);
    expect(p.tags).toEqual(TAGS);
    expect((await fs.readdir(path.join(dir, 'own'))).length).toBe(1);
  });

  it('graphicFilter: false carries none in the fallback either', async () => {
    const p = await door<false>({ url: null, graphicFilter: false }).colourPlan(source, dir);
    expect('graphicFilter' in p).toBe(false);
  });

  it('an unreadable source plans as untagged HD SDR', async () => {
    const p = await door({ url: null, ffprobe: fakeProbe({}) }).colourPlan(source, dir);
    expect(p.kind).toBe('sdr');
  });

  it('turned off: the default sentence, or the offReason (FliCast)', async () => {
    expect(await reasonFor({ url: null })).toBe('FliTools is turned off');
    expect(await reasonFor({ url: null, offReason: 'off (FLITEST_URL=off)' })).toBe(
      'off (FLITEST_URL=off)',
    );
  });

  it('no answer, a refusal, an empty answer, an unreadable one', async () => {
    const dead = (() => Promise.reject(new Error('ECONNREFUSED'))) as unknown as typeof fetch;
    expect(await reasonFor({ fetch: dead })).toBe(
      'video.colourplan got no answer at http://127.0.0.1:7161: ECONNREFUSED',
    );
    expect(
      await reasonFor({
        fetch: fakeFliTools({ 'video.colourplan': { error: { message: 'No capability' } } }).fetch,
      }),
    ).toBe('FliTools refused video.colourplan: No capability');
    expect(
      await reasonFor({ fetch: fakeFliTools({ 'video.colourplan': { error: {} } }).fetch }),
    ).toBe('FliTools refused video.colourplan: no reason');
    expect(await reasonFor({ fetch: fakeFliTools({}).fetch })).toBe(
      'video.colourplan answered nothing FliTest can read',
    );
    expect(
      await reasonFor({
        fetch: fakeFliTools({ 'video.colourplan': { ...PLAN, finalFilter: '' } }).fetch,
      }),
    ).toBe('video.colourplan answered something FliTest cannot read');
    const noGraphic: Partial<typeof PLAN> = { ...PLAN };
    delete noGraphic.graphicFilter;
    expect(await reasonFor({ fetch: fakeFliTools({ 'video.colourplan': noGraphic }).fetch })).toBe(
      'video.colourplan answered something FliTest cannot read',
    );
  });

  it('a plan that only carries the HDR tags, or names a LUT this Mac lacks', async () => {
    expect(
      await reasonFor({
        fetch: fakeFliTools({ 'video.colourplan': { ...PLAN, method: 'carry' } }).fetch,
      }),
    ).toBe('FliTools could only carry the HDR tags, not convert them');
    const elsewhere = { ...PLAN, lut: '/nowhere/x.cube', ranOn: 'mac-mini-m4' };
    expect(await reasonFor({ fetch: fakeFliTools({ 'video.colourplan': elsewhere }).fetch })).toBe(
      'the plan names a LUT file this Mac does not have (answered on mac-mini-m4)',
    );
  });
});

describe('rpc: the app brings its own call (FliCast)', () => {
  it('is handed the url, method, params and the plan timeout', async () => {
    const calls: unknown[][] = [];
    const rpc = (...a: unknown[]) => (calls.push(a), Promise.resolve(PLAN));
    const p = await door({ rpc, planMs: 1234 }).colourPlan(source, dir);
    expect(p.by).toBe('flitools');
    expect(calls).toEqual([['http://127.0.0.1:7161', 'video.colourplan', { input: source }, 1234]]);
  });

  it('a throw is "no answer at <url>"; nothing is "answered nothing"', async () => {
    const thrown = await door({ rpc: () => Promise.reject(new Error('HTTP 500')) }).colourPlan(
      source,
      dir,
    );
    expect(thrown.warning).toContain(
      '(video.colourplan got no answer at http://127.0.0.1:7161: HTTP 500)',
    );
    const empty = await door({ rpc: () => Promise.resolve(undefined) }).colourPlan(source, dir);
    expect(empty.warning).toContain('(video.colourplan answered nothing FliTest can read)');
    expect(
      (await door({ rpc: () => Promise.reject('plain') }).colourPlan(source, dir)).warning,
    ).toContain(': plain)');
  });
});

describe('colourPlan with an approved recipe (FliCut)', () => {
  const technical = { exposureStops: 0.5, whiteBalance: null };
  const recipe = { path: '/p/fli.studio.colour/a.recipe.json', digest: 'd-0.5' };
  const recipeDigest = (t: { exposureStops: number }) => `d-${t.exposureStops}`;
  const withRecipe = (echo: unknown) =>
    fakeFliTools({ 'video.colourplan': { ...PLAN, recipe: echo } });

  it('sends the recipe, checks the echo and carries it in the plan', async () => {
    const ft = withRecipe({ status: 'approved', technical });
    const p = await door({ fetch: ft.fetch, recipeDigest }).colourPlan(source, dir, recipe);
    expect(ft.sent[0]?.params).toEqual({ input: source, recipe: recipe.path });
    expect(p.recipe).toEqual(recipe);
  });

  it.each([
    [
      'no echo (an older FliTools)',
      null,
      'FliTools answered a plan without the recipe (an older FliTools?)',
    ],
    ['not approved', { status: 'proposed', technical }, 'the recipe changed after it was approved'],
    [
      'another grade',
      { status: 'approved', technical: { ...technical, exposureStops: 1 } },
      'the recipe changed after it was approved',
    ],
  ])('refuses %s: nothing ungraded in its place', async (_, echo, reason) => {
    const err = await door({ fetch: withRecipe(echo).fetch, recipeDigest })
      .colourPlan(source, dir, recipe)
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ColourRecipeError);
    expect((err as ColourRecipeError).code).toBe(COLOUR_RECIPE_NOT_APPLIED);
    expect((err as Error).message).toBe(
      `${COLOUR_RECIPE_NOT_APPLIED}: source.mov has an approved colour recipe and it could not be applied: ${reason}. Start FliTools, or withdraw the approval in FliStudio.`,
    );
  });

  it('refuses a recipe when FliTools cannot be asked, and when the app gave no recipeDigest', async () => {
    await expect(door({ url: null, recipeDigest }).colourPlan(source, dir, recipe)).rejects.toThrow(
      /Start FliTools/,
    );
    const ft = withRecipe({ status: 'approved', technical });
    await expect(door({ fetch: ft.fetch }).colourPlan(source, dir, recipe)).rejects.toThrow(
      /FliTest cannot check a colour recipe's digest/,
    );
    expect(ft.sent).toEqual([]);
  });
});

describe('verifyVideo: FliTools answers', () => {
  it('a missing output is the verdict, not a reason to doubt FliTools', async () => {
    const ft = fakeFliTools({});
    const v = await door({ fetch: ft.fetch }).verifyVideo(source, path.join(dir, 'nope.mp4'), {
      kind: 'video',
    });
    expect(v).toEqual({
      ok: false,
      mismatches: ['nope.mp4: missing or unreadable'],
      by: 'flitools',
      warning: null,
    });
    expect(ft.sent).toEqual([]);
  });

  it('passes, sending pixels, the plan tags, and the check timeout', async () => {
    const calls: unknown[][] = [];
    const rpc = (...a: unknown[]) => (calls.push(a), Promise.resolve(VERDICT));
    const d = door({ rpc, planMs: 11, checkMs: 22 });
    const v = await d.verifyVideo(source, output, {
      kind: 'video',
      pixels: true,
      plan: { tags: TAGS },
    });
    expect(v).toEqual({ ok: true, mismatches: [], by: 'flitools', warning: null });
    expect(calls[0]).toEqual([
      'http://127.0.0.1:7161',
      'video.verify',
      { source, output, pixels: true, plan: { tags: TAGS } },
      22,
    ]);
    await d.verifyVideo(source, output, { kind: 'still' });
    expect(calls[1]?.[2]).toEqual({ source, output, pixels: false });
    expect(calls[1]?.[3]).toBe(11);
  });

  it('words every mismatch, adds the pix_fmt check for a video, and never passes a failed check silently', async () => {
    const answer = {
      ok: false,
      unknown: ['color_range'],
      mismatches: [{ field: 'color_transfer', expected: 'bt709', actual: 'arib-std-b67' }],
      pixels: { pass: false, note: 'HDR tagged as BT.709' },
    };
    const probe = fakeProbe({ 'source.mov': HLG, 'out.mp4': { ...SDR, pix_fmt: 'yuv420p10le' } });
    const v = await door({
      fetch: fakeFliTools({ 'video.verify': answer }).fetch,
      ffprobe: probe,
    }).verifyVideo(source, output, { kind: 'video' });
    expect(v.mismatches).toEqual([
      'out.mp4: color_range is unknown',
      'out.mp4: color_transfer is arib-std-b67, should be bt709',
      'out.mp4: HDR tagged as BT.709',
      'out.mp4: pix_fmt is yuv420p10le, should be yuv420p',
    ]);
    const unreadable = await door({
      fetch: fakeFliTools({ 'video.verify': { ...VERDICT, ok: false } }).fetch,
      ffprobe: fakeProbe({}),
    }).verifyVideo(source, output, { kind: 'video' });
    expect(unreadable.mismatches).toEqual(['out.mp4: pix_fmt is unknown, should be yuv420p']);
    const bare = await door({
      fetch: fakeFliTools({ 'video.verify': { ...VERDICT, ok: false } }).fetch,
    }).verifyVideo(source, output, { kind: 'still' });
    expect(bare).toEqual({
      ok: false,
      mismatches: ['out.mp4: failed the check'],
      by: 'flitools',
      warning: null,
    });
  });
});

describe('verifyVideo: the fallback', () => {
  it('checks the tags here when FliTools cannot be asked, and says so', async () => {
    const v = await door({ url: null }).verifyVideo(source, output, { kind: 'video' });
    expect(v).toEqual({
      ok: true,
      mismatches: [],
      by: 'flitest',
      warning: `${COLOUR_FALLBACK}: FliTools could not be asked (FliTools is turned off). FliTest's own colour chain was used instead, and the result was checked here.`,
    });
  });

  it('an unreadable verify answer falls back too', async () => {
    const v = await door({
      fetch: fakeFliTools({ 'video.verify': { ok: true } }).fetch,
    }).verifyVideo(source, output, {
      kind: 'video',
    });
    expect(v.warning).toContain('(video.verify answered something FliTest cannot read)');
  });

  it('a pixel check that cannot read a frame is a mismatch, not a pass', async () => {
    const v = await door({ url: null }).verifyVideo(source, output, {
      kind: 'video',
      pixels: true,
    });
    expect(v.ok).toBe(false);
    expect(v.mismatches).toEqual(['out.mp4: ffmpeg could not read a frame of out.mp4']);
  });
});

describe('verifyVideo with a recipe (FliCut)', () => {
  const recipe = '/p/a.recipe.json';
  it('sends it and reports gradeProven', async () => {
    const ft = fakeFliTools({
      'video.verify': { ...VERDICT, recipe: { status: 'approved' }, gradeProven: true },
    });
    const v = await door({ fetch: ft.fetch }).verifyVideo(source, output, {
      kind: 'still',
      recipe,
    });
    expect(ft.sent[0]?.params).toMatchObject({ recipe });
    expect(v).toEqual({
      ok: true,
      mismatches: [],
      by: 'flitools',
      warning: null,
      gradeProven: true,
    });
    const unsure = await door({
      fetch: fakeFliTools({ 'video.verify': { ...VERDICT, recipe: {}, gradeProven: null } }).fetch,
    }).verifyVideo(source, output, { kind: 'still', recipe });
    expect(unsure.gradeProven).toBe(false);
  });

  it('fails, with no local fallback, when the recipe was not checked', async () => {
    const old = await door({ fetch: fakeFliTools({ 'video.verify': VERDICT }).fetch }).verifyVideo(
      source,
      output,
      {
        kind: 'still',
        recipe,
      },
    );
    expect(old).toEqual({
      ok: false,
      mismatches: [
        'out.mp4: the colour recipe could not be checked: video.verify did not check against the recipe (an older FliTools?)',
      ],
      by: 'flitest',
      warning: null,
    });
    const off = await door({ url: null }).verifyVideo(source, output, { kind: 'still', recipe });
    expect(off.mismatches).toEqual([
      'out.mp4: the colour recipe could not be checked: FliTools is turned off',
    ]);
  });
});

describe('matchedPixels', () => {
  it('says which frame could not be sampled', async () => {
    await expect(
      door({ url: null }).matchedPixels(
        { source, sourceAt: 1.25, outputAt: 1, geometry: 'null' },
        output,
        path.join(dir, 'm'),
        {
          tags: TAGS,
        },
      ),
    ).rejects.toThrow(
      'colour-check-failed: no frame of source.mov at 1.25 s to compare: no ffmpeg in unit tests',
    );
    const noStderr: ColourRunner = () => Promise.resolve({ code: 1, stdout: '' });
    await expect(
      door({ url: null, ffmpeg: noStderr }).matchedPixels(
        { source, sourceAt: -1, outputAt: 0, geometry: 'null' },
        output,
        path.join(dir, 'm'),
        { tags: TAGS },
      ),
    ).rejects.toThrow(/at -1\.00 s to compare: $/);
  });
});

const hasFfmpeg = (() => {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    execFileSync('ffprobe', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();

/** The pixel checks through a real ffmpeg, on a generated HLG clip. Skipped on a machine without one. */
describe.skipIf(!hasFfmpeg)('with a real ffmpeg: the pixel gates', () => {
  const exec = promisify(execFile);
  const run =
    (bin: string): ColourRunner =>
    (args) =>
      exec(bin, args, { maxBuffer: 64 * 1024 * 1024 }).then(
        (r) => ({ code: 0, stdout: r.stdout, stderr: r.stderr }),
        (e: { code?: number; stdout?: string; stderr?: string }) => ({
          code: typeof e.code === 'number' ? e.code : 1,
          stdout: e.stdout ?? '',
          stderr: e.stderr ?? '',
        }),
      );
  const ff = (...args: string[]) =>
    exec('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', ...args]);
  const real = () => door({ url: null, ffmpeg: run('ffmpeg'), ffprobe: run('ffprobe') });
  let hlg = '';
  let retagged = '';
  let converted = '';
  beforeAll(async () => {
    hlg = path.join(dir, 'hlg.mov');
    retagged = path.join(dir, 'retagged.mp4');
    converted = path.join(dir, 'converted.mp4');
    await ff(
      ...['-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=10:duration=1', '-vf'],
      'format=yuv420p10le,setparams=colorspace=bt2020nc:color_primaries=bt2020:color_trc=arib-std-b67:range=tv',
      ...['-c:v', 'libx265', '-preset', 'ultrafast', '-x265-params', 'log-level=error', hlg],
    );
    await ff(
      ...[
        '-i',
        hlg,
        '-vf',
        'format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv',
      ],
      ...['-c:v', 'libx264', '-preset', 'ultrafast', retagged],
    );
    const plan = await real().colourPlan(hlg, path.join(dir, 'real-luts'));
    await ff(
      '-i',
      hlg,
      '-vf',
      plan.filter,
      ...plan.outputArgs,
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      converted,
    );
  }, 120_000);

  it('the local pixel check fails HDR pixels only re-tagged BT.709, and passes converted ones', async () => {
    const bad = await real().verifyVideo(hlg, retagged, { kind: 'video', pixels: true });
    expect(bad.mismatches).toEqual([
      'retagged.mp4: the pixels look like the source unconverted: HDR tagged as BT.709',
    ]);
    const good = await real().verifyVideo(hlg, converted, { kind: 'video', pixels: true });
    expect(good.mismatches).toEqual([]);
  }, 60_000);

  it('an SDR source needs no pixel check', async () => {
    const v = await real().verifyVideo(converted, converted, { kind: 'video', pixels: true });
    expect(v.ok).toBe(true);
  }, 60_000);

  it('matchedPixels samples one frame of each and names the render and time in the verdict', async () => {
    const m = { source: hlg, sourceAt: 0.5, outputAt: 0.5, geometry: 'null' };
    const bad = await real().matchedPixels(m, retagged, path.join(dir, 'm'), { tags: TAGS });
    expect(bad.mismatches).toEqual([
      'retagged.mp4 at 0.50 s: the pixels look like the source unconverted: HDR tagged as BT.709',
    ]);
    const good = await real().matchedPixels(m, converted, path.join(dir, 'm'), { tags: TAGS });
    expect(good.mismatches).toEqual([]);
  }, 60_000);
});
