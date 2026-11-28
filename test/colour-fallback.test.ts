/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  COLOUR_CHECK_FAILED,
  COLOUR_FALLBACK,
  COLOUR_METHOD,
  SDR709_ENCODE_ARGS,
  SDR709_FROM_RGB_FILTER,
  SDR709_TAG_FILTER,
  checkColourOutput,
  colourChains,
  colourFallbackWarning,
  colourLut,
  colourProbeArgs,
  colourTintFilter,
  convertToSdr709,
  describeColourStream,
  parseColourProbe,
  probeColourStream,
  probeSourceColour,
  verifyColourFile,
  writeColourPlan,
  type ColourProbeRunner,
  type ProbedColourStream,
} from '../src/index.js';

/** Synthetic probe facts: what ffprobe says about a generated clip carrying these tags. */
const HD = { width: 1920, height: 1080, pix_fmt: 'yuv420p', color_range: 'tv' };
const HLG: ProbedColourStream = {
  ...HD,
  pix_fmt: 'yuv420p10le',
  color_space: 'bt2020nc',
  color_transfer: 'arib-std-b67',
  color_primaries: 'bt2020',
};
const PQ: ProbedColourStream = { ...HLG, color_transfer: 'smpte2084' };
const SDR: ProbedColourStream = {
  ...HD,
  color_space: 'bt709',
  color_transfer: 'bt709',
  color_primaries: 'bt709',
};
const P3: ProbedColourStream = { ...SDR, color_primaries: 'smpte432' };
const WIDE2020: ProbedColourStream = {
  ...SDR,
  color_space: 'bt2020nc',
  color_primaries: 'bt2020',
};

const TO_RGB_709 =
  'scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=accurate_rnd+full_chroma_int+bicubic';

describe('describeColourStream', () => {
  it('reads HLG and PQ as HDR, wider-gamut SDR as wide, BT.709 as sdr', () => {
    expect(describeColourStream(HLG)).toEqual({
      kind: 'hlg',
      matrix: 'bt2020nc',
      transfer: 'arib-std-b67',
      primaries: 'bt2020',
      range: 'tv',
      pixFmt: 'yuv420p10le',
    });
    expect(describeColourStream(PQ).kind).toBe('pq');
    expect(describeColourStream(P3).kind).toBe('wide');
    expect(describeColourStream(WIDE2020).kind).toBe('wide');
    expect(describeColourStream(SDR).kind).toBe('sdr');
  });

  it('fills what HDR does not say with BT.2020', () => {
    const c = describeColourStream({ color_transfer: 'arib-std-b67' });
    expect(c).toMatchObject({ primaries: 'bt2020', matrix: 'bt2020nc' });
  });

  it('fills an untagged picture the way players do: BT.709 from 720p up, BT.601 below', () => {
    const matrix = (width: number, height: number) =>
      describeColourStream({ width, height, color_space: 'unknown', color_transfer: 'unspecified' })
        .matrix;
    expect(matrix(1920, 1080)).toBe('bt709');
    expect(matrix(720, 1280)).toBe('bt709');
    expect(matrix(1280, 640)).toBe('bt709');
    expect(matrix(640, 480)).toBe('smpte170m');
    expect(describeColourStream({}).kind).toBe('sdr');
    expect(describeColourStream({ color_primaries: 'bt2020' }).matrix).toBe('bt2020nc');
  });

  it('reads full range from the tag or a yuvj pixel format', () => {
    expect(describeColourStream({ color_range: 'pc' }).range).toBe('pc');
    expect(describeColourStream({ pix_fmt: 'yuvj420p' }).range).toBe('pc');
    expect(describeColourStream({}).range).toBe('tv');
  });
});

describe('colourChains and colourLut', () => {
  it('leaves ordinary BT.709 in YUV, tagged, with no LUT', () => {
    const c = describeColourStream(SDR);
    expect(colourLut(c)).toBeNull();
    expect(colourChains(c, null)).toEqual({
      toVideo: `scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt709:out_range=tv,format=yuv420p,${SDR709_TAG_FILTER}`,
      toRgb: `${TO_RGB_709},format=rgb24`,
    });
  });

  it('re-matrixes BT.601 through RGB', () => {
    const p = colourChains(describeColourStream({ width: 640, height: 480 }), null);
    expect(p.toRgb).toContain('in_color_matrix=bt601');
    expect(p.toVideo).toContain(`format=gbrp16le,${SDR709_FROM_RGB_FILTER}`);
    expect(p.toVideo).not.toContain('lut3d');
  });

  it.each([
    ['fcc', 'fcc'],
    ['smpte240m', 'smpte240m'],
    ['bt470bg', 'bt601'],
    ['something-new', 'bt709'],
  ])('names matrix %s to swscale as %s', (space, name) => {
    const p = colourChains(describeColourStream({ ...HD, color_space: space }), null);
    expect(p.toRgb).toContain(`in_color_matrix=${name}:`);
  });

  it.each([
    ['HLG', HLG, 'hlg-bt2020.cube'],
    ['PQ', PQ, 'pq-bt2020.cube'],
    ['Display P3', P3, 'wide-smpte432.cube'],
    ['wide BT.2020', WIDE2020, 'wide-bt2020.cube'],
  ])('converts %s through its LUT and ends tagged BT.709', (_name, stream, file) => {
    const c = describeColourStream(stream);
    expect(colourLut(c)?.fileName).toBe(file);
    const p = colourChains(c, `/work/${file}`);
    const lut = `format=gbrp16le,sidedata=mode=delete,lut3d=file='/work/${file}':interp=tetrahedral`;
    expect(p.toRgb.endsWith(`${lut},format=rgb24`)).toBe(true);
    expect(p.toVideo).toContain(`${lut},format=gbrp16le,${SDR709_FROM_RGB_FILTER}`);
    expect(p.toVideo.endsWith(`format=yuv420p,${SDR709_TAG_FILTER}`)).toBe(true);
  });

  it('never gives an unconverted chain for a source that needs a LUT', () => {
    expect(() => colourChains(describeColourStream(HLG), null)).toThrow(/LUT/);
  });

  it('takes BT.2020 for a LUT source that names no primaries', () => {
    const c = { ...describeColourStream(HLG), primaries: null };
    expect(colourLut(c)?.fileName).toBe('hlg-bt2020.cube');
  });
});

describe('the table', () => {
  const grey = (v: number, kind: 'hlg' | 'pq' | 'wide') =>
    convertToSdr709([v, v, v], kind, 'bt2020').map((x) => Math.round(x * 255));

  it('puts HLG greys on the measured curve', () => {
    expect(grey(0, 'hlg')).toEqual([0, 0, 0]);
    expect(grey(0.5, 'hlg')).toEqual([98, 98, 98]);
    expect(grey(0.75, 'hlg')).toEqual([155, 155, 155]);
    expect(grey(1, 'hlg')).toEqual([254, 254, 254]);
  });

  it('clips PQ above 1000 nits and keeps wide-gamut grey where it was', () => {
    expect(grey(1, 'pq')).toEqual(grey(0.76, 'pq'));
    expect(grey(0, 'pq')).toEqual([0, 0, 0]);
    expect(grey(0.5, 'wide')).toEqual([128, 128, 128]);
  });

  // Pinned from the four apps' copies (identical there). A change here is a change of the rule: bump COLOUR_METHOD.
  it('is the same table the four copies made', () => {
    const print = (stream: ProbedColourStream) =>
      createHash('sha256')
        .update(colourLut(describeColourStream(stream))!.text())
        .digest('hex')
        .slice(0, 16);
    expect(COLOUR_METHOD).toBe(1);
    expect([print(HLG), print(PQ), print(P3), print(WIDE2020)]).toMatchInlineSnapshot(`
      [
        "ffa9082001d67503",
        "56d93c9bfd543a06",
        "69393c5d42bd09c6",
        "df91c4e64151cc2a",
      ]
    `);
  });

  it('has 65 points a side', () => {
    const lines = colourLut(describeColourStream(HLG))!.text().trimEnd().split('\n');
    expect(lines[0]).toBe('LUT_3D_SIZE 65');
    expect(lines).toHaveLength(65 ** 3 + 1);
  });
});

describe('names, warning and tint', () => {
  it('keeps the warning prefix and the refusal code', () => {
    expect(COLOUR_FALLBACK).toBe('colour-fallback');
    expect(COLOUR_CHECK_FAILED).toBe('colour-check-failed');
    expect(colourFallbackWarning('SomeApp', 'it is off')).toBe(
      "colour-fallback: FliTools could not be asked (it is off). SomeApp's own colour chain was used instead, and the result was checked here.",
    );
    expect(SDR709_ENCODE_ARGS).toEqual([
      ...['-colorspace', 'bt709', '-color_primaries', 'bt709'],
      ...['-color_trc', 'bt709', '-color_range', 'tv'],
    ]);
  });

  it('mixes a tint in BT.709', () => {
    expect(colourTintFilter('#ffffff', 0.5)).toBe(
      "format=yuv444p,lutyuv=y='val*0.500+117.500':u='val*0.500+64.000':v='val*0.500+64.000'",
    );
  });

  it('asks ffprobe for the first video stream and reads its answer', () => {
    expect(colourProbeArgs('a.mp4').at(-1)).toBe('a.mp4');
    expect(parseColourProbe(JSON.stringify({ streams: [HLG] }))).toEqual(HLG);
    expect(parseColourProbe('{"streams":[]}')).toBeNull();
    expect(parseColourProbe('{}')).toBeNull();
  });
});

describe('checkColourOutput', () => {
  const hlg = describeColourStream(HLG);
  const sdr = describeColourStream(SDR);
  const video = (s: ProbedColourStream | null, source = sdr) =>
    checkColourOutput(source, s, 'out.mp4', 'video');
  const still = (s: ProbedColourStream) => checkColourOutput(sdr, s, 'out', 'still');

  it('passes a tagged BT.709 video', () => {
    expect(video(SDR)).toEqual({ ok: true, mismatches: [] });
  });

  it('refuses HDR tags, unknown tags and a missing file, naming the HDR source', () => {
    expect(video(HLG, hlg).mismatches).toContain(
      'out.mp4: color_transfer is arib-std-b67, should be bt709',
    );
    expect(video(HLG, hlg).mismatches.at(-1)).toBe('the source is HLG (arib-std-b67)');
    expect(video({ ...SDR, color_transfer: 'unknown' }).mismatches).toEqual([
      'out.mp4: color_transfer is unknown, should be bt709',
    ]);
    expect(video({ ...SDR, color_range: 'pc', pix_fmt: 'yuv444p' }).ok).toBe(false);
    expect(video(null)).toEqual({ ok: false, mismatches: ['out.mp4: missing or unreadable'] });
    const wide = describeColourStream(P3);
    expect(video(P3, { ...wide, transfer: null }).mismatches.at(-1)).toBe(
      'the source is WIDE (wide gamut)',
    );
  });

  it('judges a JPEG by what a JPEG can say', () => {
    const jpeg = { pix_fmt: 'yuvj420p', color_space: 'bt470bg', color_range: 'pc' };
    expect(still(jpeg).ok).toBe(true);
    expect(still({ ...jpeg, color_primaries: 'bt2020' }).ok).toBe(false);
    expect(still({ ...jpeg, color_transfer: 'arib-std-b67' }).ok).toBe(false);
    expect(still({ ...jpeg, color_range: 'tv' }).ok).toBe(false);
  });

  it('wants a PNG to say BT.709', () => {
    const png = { pix_fmt: 'rgb24', color_space: 'gbr', color_range: 'pc' };
    expect(still({ ...png, color_transfer: 'bt709', color_primaries: 'bt709' }).ok).toBe(true);
    expect(still(png).mismatches).toEqual([
      'out: color_transfer is unknown, should be bt709',
      'out: color_primaries is unknown, should be bt709',
    ]);
    expect(still({ ...png, color_transfer: 'smpte2084', color_primaries: 'bt2020' }).ok).toBe(
      false,
    );
  });
});

describe('the probe helpers', () => {
  const answers =
    (stream: ProbedColourStream, code = 0): ColourProbeRunner =>
    () =>
      Promise.resolve({ code, stdout: JSON.stringify({ streams: [stream] }) });
  const dies: ColourProbeRunner = () => Promise.reject(new Error('no ffprobe'));

  it('reads a stream through the app’s runner, and answers null for any failure', async () => {
    expect(await probeColourStream(answers(HLG), 'a.mov')).toEqual(HLG);
    expect(await probeColourStream(answers(HLG, 1), 'a.mov')).toBeNull();
    expect(await probeColourStream(dies, 'a.mov')).toBeNull();
    const garbled: ColourProbeRunner = () => Promise.resolve({ code: 0, stdout: 'no' });
    expect(await probeColourStream(garbled, 'a.mov')).toBeNull();
  });

  it('answers an unreadable file as untagged SDR', async () => {
    expect(await probeSourceColour(dies, 'a.mov')).toMatchObject({ kind: 'sdr', matrix: 'bt709' });
    expect((await probeSourceColour(answers(PQ), 'a.mov')).kind).toBe('pq');
  });

  it('verifies a file by its base name', async () => {
    const source = describeColourStream(SDR);
    expect(await verifyColourFile(dies, source, '/x/out.mp4', 'video')).toEqual({
      ok: false,
      mismatches: ['out.mp4: missing or unreadable'],
    });
    expect((await verifyColourFile(answers(SDR), source, '/x/out.mp4', 'video')).ok).toBe(true);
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

/** The chains through a real ffmpeg, on generated clips (testsrc2 + tags). Skipped on a machine without one. */
describe.skipIf(!hasFfmpeg)('with a real ffmpeg', () => {
  const exec = promisify(execFile);
  const ffprobe: ColourProbeRunner = async (args) => ({
    code: 0,
    stdout: (await exec('ffprobe', args)).stdout,
  });
  const ffmpeg = (...args: string[]) =>
    exec('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', ...args]);
  let dir = '';
  beforeAll(async () => {
    dir = await fs.mkdtemp(path.join(tmpdir(), 'fli-colour-'));
  });
  afterAll(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it.each([
    ['hlg', 'bt2020nc', 'arib-std-b67', 'bt2020'],
    ['pq', 'bt2020nc', 'smpte2084', 'bt2020'],
    ['wide', 'bt709', 'bt709', 'smpte432'],
    ['sdr', 'bt709', 'bt709', 'bt709'],
    ['sdr', 'unknown', 'unknown', 'unknown'],
  ])('%s (%s, %s, %s) comes out tagged BT.709 and passes the check', async (...row) => {
    const [kind, space, transfer, primaries] = row;
    const source = path.join(dir, `${kind}-${space}.mp4`);
    const out = path.join(dir, `${kind}-${space}-out.mp4`);
    await ffmpeg(
      ...['-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=5:duration=0.4', '-vf'],
      `format=yuv420p,setparams=colorspace=${space}:color_trc=${transfer}:color_primaries=${primaries}`,
      ...['-c:v', 'libx264', source],
    );
    const c = await probeSourceColour(ffprobe, source);
    expect(c.kind).toBe(kind);
    const plan = await writeColourPlan(c, dir);
    await ffmpeg('-i', source, '-vf', plan.toVideo, ...SDR709_ENCODE_ARGS, '-c:v', 'libx264', out);
    expect(await verifyColourFile(ffprobe, c, out, 'video')).toEqual({ ok: true, mismatches: [] });
    for (const still of [path.join(dir, `${kind}.jpg`), path.join(dir, `${kind}.png`)]) {
      const rgbTags = 'setparams=color_primaries=bt709:color_trc=bt709:range=pc';
      const end = still.endsWith('.png')
        ? rgbTags
        : `scale=out_color_matrix=bt601:out_range=pc,format=yuvj420p,${rgbTags}:colorspace=bt470bg`;
      await ffmpeg('-i', source, '-frames:v', '1', '-vf', `${plan.toRgb},${end}`, still);
      expect(await verifyColourFile(ffprobe, c, still, 'still')).toEqual({
        ok: true,
        mismatches: [],
      });
    }
  });
});
