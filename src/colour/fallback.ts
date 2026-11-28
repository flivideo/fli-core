/* eslint-disable @typescript-eslint/no-non-null-assertion -- the curve's indexing is the four copies', kept verbatim */
import type { Triple } from './lab.js';

/**
 * The suite's FALLBACK colour chain (brief colour-fallback-core, 28 Nov 2026). FliTools owns the colour rule (its
 * docs/colour-rule.md): an app asks it (`video.colourplan`, `video.verify`). This is what runs when FliTools cannot be
 * asked, so a render still happens, with a `colour-fallback` warning, and is still checked. The one copy for FliStudio,
 * FliCut, FliEdit and FliCast; the maths must stay the same as FliTools' (`src/video/colour.ts` there). Change the rule
 * there first.
 *
 * Pure and browser-safe: probe facts in, filter chains, LUT text and verdicts out. It runs nothing and writes nothing;
 * `colour-probe.ts` (main entry) runs the app's ffprobe and writes the LUT.
 *
 * Everything made is SDR BT.709 and tagged so. Homebrew's ffmpeg (8 and 9) has no `zscale` or `libplacebo`, so HDR is
 * converted by a 3D LUT made here and applied by `lut3d`. Per LUT point (R'G'B' as the source signals it):
 *
 *   1. To linear light. HLG: BT.2100's inverse OETF. PQ: its EOTF to nits, then the HLG scene light that shows the same
 *      on a 1000-nit display (inverse OOTF, gamma 1.2); above 1000 nits clips.
 *   2. Tone map on luminance only (BT.2020 weights), read from `HLG_GREY`; R, G, B scale together, so hue is kept.
 *   3. BT.2020 → BT.709 primaries (BT.2087), saturation x `SATURATION`; out-of-gamut values clip.
 *   4. Encode with BT.1886's display gamma, 2.4.
 *
 * `HLG_GREY` and `SATURATION` are measured: Apple's own HDR → SDR export (macOS `avconvert`) of grey and colour
 * patches, so a render looks as macOS shows the source in SDR. 27 Nov 2026, macOS 26.3, 64 patches: mean difference
 * 1.5 / 255, worst 9 / 255. PQ has no such reference here: it is mapped through the same curve.
 *
 * SDR in a wider gamut (BT.2020, Display P3) takes steps 1 (gamma 2.4), 3 (matrix only) and 4. Ordinary SDR needs no
 * LUT: only a BT.601 or full-range picture is re-matrixed to BT.709, video range.
 */

/** The name every fallback warning starts with. */
export const COLOUR_FALLBACK = 'colour-fallback';
/** The code an app refuses with when an output breaks the rule. */
export const COLOUR_CHECK_FAILED = 'colour-check-failed';

/** The warning an app carries when its fallback stood in for FliTools. `app` is its name as a person reads it. */
export const colourFallbackWarning = (app: string, why: string): string =>
  `${COLOUR_FALLBACK}: FliTools could not be asked (${why}). ${app}'s own colour chain was used instead, and the result was checked here.`;

/**
 * The colour method's version. Bump it whenever what `colourChains` or the LUT makes changes, so a cached still made
 * the old way is remade instead of shown.
 */
export const COLOUR_METHOD = 1;

export type FallbackSourceColour = {
  /** `hlg` / `pq` = HDR, `wide` = SDR in a wider gamut: all converted. `sdr` = BT.709 / BT.601. */
  kind: 'hlg' | 'pq' | 'wide' | 'sdr';
  /** The YUV matrix, filled in when the file does not say. */
  matrix: string;
  transfer: string | null;
  primaries: string | null;
  range: 'tv' | 'pc';
  pixFmt: string;
};

/** A video stream as ffprobe reports it. */
export type ProbedColourStream = {
  width?: number;
  height?: number;
  pix_fmt?: string;
  color_range?: string;
  color_space?: string;
  color_transfer?: string;
  color_primaries?: string;
};

/** The ffprobe arguments that read one file's `ProbedColourStream`. */
export const colourProbeArgs = (file: string): string[] => [
  ...['-v', 'error', '-select_streams', 'v:0', '-show_entries'],
  'stream=width,height,pix_fmt,color_range,color_space,color_transfer,color_primaries',
  ...['-of', 'json', file],
];

/** What `ffprobe` printed → the first video stream, or null when there is none. Throws on text that is not JSON. */
export const parseColourProbe = (stdout: string): ProbedColourStream | null =>
  (JSON.parse(stdout) as { streams?: ProbedColourStream[] }).streams?.[0] ?? null;

const tag = (v: string | undefined) =>
  !v || v === 'unknown' || v === 'unspecified' || v === 'reserved' ? null : v;

const HDR: Record<string, 'hlg' | 'pq'> = { 'arib-std-b67': 'hlg', smpte2084: 'pq' };

/** A missing tag is filled the way players fill it: BT.709 from 720p up, BT.601 below; BT.2020 for HDR. */
export function describeColourStream(s: ProbedColourStream): FallbackSourceColour {
  const transfer = tag(s.color_transfer);
  let primaries = tag(s.color_primaries);
  let matrix = tag(s.color_space);
  const pixFmt = s.pix_fmt ?? '';
  const hdr = transfer ? HDR[transfer] : undefined;
  let kind: FallbackSourceColour['kind'];
  if (hdr) {
    kind = hdr;
    primaries ??= 'bt2020';
    matrix ??= 'bt2020nc';
  } else {
    kind = primaries && primaries in TO_709 ? 'wide' : 'sdr';
    if (!matrix) {
      const [w, h] = [s.width ?? 0, s.height ?? 0];
      if (primaries === 'bt2020') matrix = 'bt2020nc';
      else matrix = Math.min(w, h) >= 720 || Math.max(w, h) >= 1280 ? 'bt709' : 'smpte170m';
    }
  }
  const full = s.color_range === 'pc' || pixFmt.startsWith('yuvj');
  return { kind, matrix, transfer, primaries, range: full ? 'pc' : 'tv', pixFmt };
}

// ── the LUT ────────────────────────────────────────────────────────────────────

/** Apple's SDR signal (0..255) for a grey HLG signal of 0.00, 0.05 … 1.00. */
const HLG_GREY = [
  0, 8, 22, 34, 44, 55, 64, 73, 82, 90, 98, 106, 116, 128, 141, 155, 171, 189, 208, 231, 254,
];
const SATURATION = 1.05;
const LUT_SIZE = 65;

const LUMA_2020: Triple = [0.2627, 0.678, 0.0593];
const LUMA_709: Triple = [0.2126, 0.7152, 0.0722];
const TO_709: Record<string, [Triple, Triple, Triple]> = {
  bt2020: [
    [1.660491, -0.587641, -0.07285],
    [-0.12455, 1.1329, -0.008349],
    [-0.018151, -0.100579, 1.11873],
  ],
  smpte432: [
    [1.22494, -0.22494, 0],
    [-0.042057, 1.042057, 0],
    [-0.019638, -0.078636, 1.098274],
  ],
};
const dot = (k: Triple, v: Triple) => k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
const each = (v: Triple, f: (x: number) => number): Triple => [f(v[0]), f(v[1]), f(v[2])];

function hlgToLinear(e: number): number {
  const [a, b, c] = [0.17883277, 0.28466892, 0.55991073];
  return e <= 0.5 ? (e * e) / 3 : (Math.exp((e - c) / a) + b) / 12;
}

function pqToNits(e: number): number {
  const [m1, m2] = [2610 / 16384, (2523 / 4096) * 128];
  const [c1, c2, c3] = [3424 / 4096, (2413 / 4096) * 32, (2392 / 4096) * 32];
  const p = e ** (1 / m2);
  return 10000 * (Math.max(p - c1, 0) / (c2 - c3 * p)) ** (1 / m1);
}

/** Monotone cubic (Fritsch–Carlson) through the points, held flat outside them. */
function monotone(xs: number[], ys: number[]): (x: number) => number {
  const n = xs.length;
  const h = xs.slice(1).map((x, i) => x - xs[i]!);
  const d = h.map((w, i) => (ys[i + 1]! - ys[i]!) / w);
  const m = [d[0]!];
  for (let i = 1; i < n - 1; i++) {
    const [a, b] = [d[i - 1]!, d[i]!];
    const [u, v] = [h[i - 1]!, h[i]!];
    m.push(a * b <= 0 ? 0 : (3 * (u + v)) / ((2 * v + u) / a + (v + 2 * u) / b));
  }
  m.push(d[d.length - 1]!);
  return (value) => {
    const x = Math.min(Math.max(value, xs[0]!), xs[n - 1]!);
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]!) i++;
    const w = h[i]!;
    const t = (x - xs[i]!) / w;
    return (
      (2 * t ** 3 - 3 * t * t + 1) * ys[i]! +
      (t ** 3 - 2 * t * t + t) * w * m[i]! +
      (-2 * t ** 3 + 3 * t * t) * ys[i + 1]! +
      (t ** 3 - t * t) * w * m[i + 1]!
    );
  };
}

/** Scene luminance (in a 1/2.4 domain, where the curve is near straight) → Apple's SDR signal for that grey. */
const tone = monotone(
  HLG_GREY.map((_, i) => hlgToLinear(i / 20) ** (1 / 2.4)),
  HLG_GREY.map((v) => v / 255),
);

/** One source R'G'B' (0..1) → BT.709 R'G'B' (0..1): the four steps above. */
export function convertToSdr709(
  rgb: Triple,
  kind: 'hlg' | 'pq' | 'wide',
  primaries: string,
): Triple {
  let lin: Triple;
  if (kind === 'hlg') lin = each(rgb, hlgToLinear);
  else if (kind === 'pq') {
    const shown = each(rgb, (v) => Math.min(pqToNits(v), 1000) / 1000);
    const y = dot(LUMA_2020, shown);
    lin = y > 0 ? each(shown, (v) => v * y ** (1 / 1.2 - 1)) : [0, 0, 0];
  } else lin = each(rgb, (v) => v ** 2.4);
  const hdr = kind !== 'wide';
  if (hdr) {
    const y = dot(LUMA_2020, lin);
    const gain = y > 0 ? tone(y ** (1 / 2.4)) ** 2.4 / y : 0;
    lin = each(lin, (v) => v * gain);
  }
  const matrix = TO_709[primaries];
  if (matrix) lin = [dot(matrix[0], lin), dot(matrix[1], lin), dot(matrix[2], lin)];
  if (hdr) {
    const y = dot(LUMA_709, lin);
    lin = each(lin, (v) => y + (v - y) * SATURATION);
  }
  return each(lin, (v) => Math.min(Math.max(v, 0), 1) ** (1 / 2.4));
}

const cubes = new Map<string, string>();
/** The conversion as a .cube file's text (red changes fastest, as the format asks). */
function cube(kind: 'hlg' | 'pq' | 'wide', primaries: string): string {
  const key = `${kind}-${primaries}`;
  let text = cubes.get(key);
  if (!text) {
    const lines = [`LUT_3D_SIZE ${LUT_SIZE}`];
    const step = (i: number) => i / (LUT_SIZE - 1);
    for (let b = 0; b < LUT_SIZE; b++)
      for (let g = 0; g < LUT_SIZE; g++)
        for (let r = 0; r < LUT_SIZE; r++)
          lines.push(
            convertToSdr709([step(r), step(g), step(b)], kind, primaries)
              .map((v) => v.toFixed(6))
              .join(' '),
          );
    text = `${lines.join('\n')}\n`;
    cubes.set(key, text);
  }
  return text;
}

// ── the chains ─────────────────────────────────────────────────────────────────

/** Put after any conversion: the frames then say what they are, to the filters that follow and to the encoder. */
export const SDR709_TAG_FILTER =
  'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv';
/** An RGB picture (a plate, a photo) into video: BT.709's matrix, never swscale's BT.601 default. */
export const SDR709_FROM_RGB_FILTER =
  'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic';
/** The encoder's side of the same promise. */
export const SDR709_ENCODE_ARGS: string[] = [
  ...['-colorspace', 'bt709', '-color_primaries', 'bt709'],
  ...['-color_trc', 'bt709', '-color_range', 'tv'],
];

export type ColourChains = {
  /** → yuv420p, BT.709, video range, tagged: what a composite is made of. */
  toVideo: string;
  /** → rgb24 as BT.709 shows it: what a still, a poster and a sheet are made of. */
  toRgb: string;
};

export type ColourLut = {
  /** `<kind>-<primaries>.cube` */
  fileName: string;
  /** The `.cube` file's text (made on first call, then cached). */
  text: () => string;
};

/** The table a source of colour `c` needs, or null: ordinary SDR needs none. */
export function colourLut(c: FallbackSourceColour): ColourLut | null {
  const { kind } = c;
  if (kind === 'sdr') return null;
  const primaries = c.primaries ?? 'bt2020';
  return {
    fileName: `${kind}-${primaries.replace(/\W/g, '')}.cube`,
    text: () => cube(kind, primaries),
  };
}

/** ffprobe's matrix name → the scale filter's. */
const matrixName = (m: string) =>
  m.startsWith('bt2020')
    ? 'bt2020'
    : ({
        bt709: 'bt709',
        smpte170m: 'bt601',
        bt470bg: 'bt601',
        fcc: 'fcc',
        smpte240m: 'smpte240m',
      }[m] ?? 'bt709');

/**
 * The chains for a source of colour `c`. `lutPath` is where `colourLut(c)` was written: required when the source needs a
 * table (it throws without one, never an unconverted HDR chain), ignored when it does not.
 */
export function colourChains(c: FallbackSourceColour, lutPath: string | null): ColourChains {
  const matrix = matrixName(c.matrix);
  let toRgb =
    `scale=in_color_matrix=${matrix}:in_range=${c.range}:out_range=pc` +
    `:flags=accurate_rnd+full_chroma_int+bicubic`;
  if (c.kind !== 'sdr') {
    if (!lutPath) throw new Error(`a ${c.kind} source cannot be converted without its LUT file`);
    // sidedata: mastering-display and Dolby Vision data describe the HDR picture, not the one made here (as FliTools).
    toRgb += `,format=gbrp16le,sidedata=mode=delete,lut3d=file='${lutPath}':interp=tetrahedral,format=rgb24`;
  } else toRgb += ',format=rgb24';
  // Ordinary BT.709 stays in YUV. Anything else goes through RGB: swscale's direct matrix change drifts (5 / 255).
  const toVideo =
    c.kind === 'sdr' && matrix === 'bt709'
      ? `scale=in_color_matrix=bt709:in_range=${c.range}:out_color_matrix=bt709:out_range=tv,format=yuv420p,${SDR709_TAG_FILTER}`
      : `${toRgb.replace(/,format=rgb24$/, '')},format=gbrp16le,${SDR709_FROM_RGB_FILTER},format=yuv420p,${SDR709_TAG_FILTER}`;
  return { toVideo, toRgb };
}

/** An sRGB hex colour as BT.709 video-range Y, Cb, Cr. */
function yuvOf(hex: string): Triple {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Triple;
  const y = dot(LUMA_709, rgb);
  return [16 + 219 * y, 128 + (224 * (rgb[2] - y)) / 1.8556, 128 + (224 * (rgb[0] - y)) / 1.5748];
}

/** A colour laid over video at `opacity`, mixed in BT.709 (drawbox mixes with BT.601's numbers). */
export function colourTintFilter(hex: string, opacity: number): string {
  const mix = yuvOf(hex)
    .map((v, i) => `${'yuv'[i]}='val*${(1 - opacity).toFixed(3)}+${(v * opacity).toFixed(3)}'`)
    .join(':');
  return `format=yuv444p,lutyuv=${mix}`;
}

// ── verify ─────────────────────────────────────────────────────────────────────

export type ColourOutputKind = 'video' | 'still';

export type ColourCheck = { ok: boolean; mismatches: string[] };

/**
 * Does an output obey the rule for a render (`video`) or its poster or sheet (`still`)? `output` is its probe (null =
 * missing or unreadable), `name` what the sentences call it. A JPEG still carries no transfer or primaries, so its tags
 * can only show that it is a full-range JPEG with no HDR or BT.2020 claim; that its pixels were converted is proved by
 * tests, not by this. An RGB still (a PNG) can say what it is, and must.
 */
export function checkColourOutput(
  source: FallbackSourceColour,
  output: ProbedColourStream | null,
  name: string,
  kind: ColourOutputKind,
): ColourCheck {
  if (!output) return { ok: false, mismatches: [`${name}: missing or unreadable`] };
  const mismatches: string[] = [];
  const want = (field: keyof ProbedColourStream, allowed: Array<string | null>) => {
    const got = tag(output[field] as string | undefined);
    if (!allowed.includes(got))
      mismatches.push(
        `${name}: ${field} is ${got ?? 'unknown'}, should be ${allowed.filter(Boolean).join(' or ')}`,
      );
  };
  if (kind === 'video') {
    want('color_transfer', ['bt709']);
    want('color_primaries', ['bt709']);
    want('color_space', ['bt709']);
    want('color_range', ['tv']);
    want('pix_fmt', ['yuv420p']);
  } else if (output.color_space === 'gbr') {
    // a PNG can say what it is, and must (FliTools' rule)
    want('color_transfer', ['bt709']);
    want('color_primaries', ['bt709']);
  } else {
    want('color_transfer', [null, 'bt709', 'iec61966-2-1']);
    want('color_primaries', [null, 'bt709']);
    want('color_space', ['bt470bg', 'smpte170m', null]);
    want('color_range', ['pc']);
  }
  if (mismatches.length && source.kind !== 'sdr')
    mismatches.push(
      `the source is ${source.kind.toUpperCase()} (${source.transfer ?? 'wide gamut'})`,
    );
  return { ok: mismatches.length === 0, mismatches };
}
