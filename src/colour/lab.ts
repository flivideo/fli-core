/**
 * Colour spaces for measuring: RGB ↔ XYZ ↔ CIELAB and CIEDE2000. Pure; browser-safe.
 *
 * THE MEASURING CONVENTION: every Lab, ΔE00, hue and chroma number is taken on the converted BT.709 picture, decoded to
 * display light with BT.1886 (v^2.4), BT.709 RGB → XYZ, white D65 with Yn = 1 (L* 100 = SDR white). A reference and a
 * new clip measured under different conventions can disagree by more than the pass limits.
 */

import { z } from 'zod';

export type Triple = [number, number, number];
export type Matrix = [Triple, Triple, Triple];
/** A chromaticity [x, y]. */
export type Xy = [number, number];

export const ColourPrimaries = z.enum(['bt709', 'bt2020', 'smpte432']);
export type ColourPrimaries = z.infer<typeof ColourPrimaries>;

export const D65: Xy = [0.3127, 0.329];
export const BT1886_GAMMA = 2.4;

const CHROMATICITIES: Record<ColourPrimaries, [Xy, Xy, Xy]> = {
  bt709: [
    [0.64, 0.33],
    [0.3, 0.6],
    [0.15, 0.06],
  ],
  bt2020: [
    [0.708, 0.292],
    [0.17, 0.797],
    [0.131, 0.046],
  ],
  smpte432: [
    [0.68, 0.32],
    [0.265, 0.69],
    [0.15, 0.06],
  ],
};

export const dot3 = (a: Triple, b: Triple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const apply = (m: Matrix, v: Triple): Triple => [
  dot3(m[0], v),
  dot3(m[1], v),
  dot3(m[2], v),
];

export function multiply(a: Matrix, b: Matrix): Matrix {
  const column = (j: number): Triple => [b[0][j as 0], b[1][j as 0], b[2][j as 0]];
  const row = (r: Triple): Triple => [dot3(r, column(0)), dot3(r, column(1)), dot3(r, column(2))];
  return [row(a[0]), row(a[1]), row(a[2])];
}

export function invert(m: Matrix): Matrix {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (Math.abs(det) < 1e-12) throw new RangeError('this matrix cannot be inverted');
  const s = 1 / det;
  return [
    [(e * i - f * h) * s, (c * h - b * i) * s, (b * f - c * e) * s],
    [(f * g - d * i) * s, (a * i - c * g) * s, (c * d - a * f) * s],
    [(d * h - e * g) * s, (b * g - a * h) * s, (a * e - b * d) * s],
  ];
}

/** A chromaticity as XYZ with Y = 1. */
export const xyToXyz = ([x, y]: Xy): Triple => [x / y, 1, (1 - x - y) / y];

export const xyzToXy = ([x, y, z]: Triple): Xy => [x / (x + y + z), y / (x + y + z)];

/** Linear RGB in the given primaries (D65 white) → XYZ, derived from the chromaticities. */
export function rgbToXyzMatrix(primaries: ColourPrimaries): Matrix {
  const [r, g, b] = CHROMATICITIES[primaries].map(xyToXyz) as [Triple, Triple, Triple];
  const columns: Matrix = [
    [r[0], g[0], b[0]],
    [r[1], g[1], b[1]],
    [r[2], g[2], b[2]],
  ];
  const s = apply(invert(columns), xyToXyz(D65));
  const scale = (row: Triple): Triple => [row[0] * s[0], row[1] * s[1], row[2] * s[2]];
  return [scale(columns[0]), scale(columns[1]), scale(columns[2])];
}

const TO_XYZ_709 = rgbToXyzMatrix('bt709');
const FROM_XYZ_709 = invert(TO_XYZ_709);
const WHITE = xyToXyz(D65);

const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;
const labF = (t: number): number => (t > EPSILON ? Math.cbrt(t) : (KAPPA * t + 16) / 116);
const labInverse = (f: number): number => (f ** 3 > EPSILON ? f ** 3 : (116 * f - 16) / KAPPA);

export function xyzToLab(xyz: Triple): Triple {
  const fx = labF(xyz[0] / WHITE[0]);
  const fy = labF(xyz[1] / WHITE[1]);
  const fz = labF(xyz[2] / WHITE[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function labToXyz([l, a, b]: Triple): Triple {
  const fy = (l + 16) / 116;
  return [
    WHITE[0] * labInverse(fy + a / 500),
    WHITE[1] * labInverse(fy),
    WHITE[2] * labInverse(fy - b / 200),
  ];
}

/** A BT.709 picture's R'G'B' (0..1) → Lab, under the measuring convention. */
export function displayRgbToLab([r, g, b]: Triple): Triple {
  return xyzToLab(apply(TO_XYZ_709, [r ** BT1886_GAMMA, g ** BT1886_GAMMA, b ** BT1886_GAMMA]));
}

/** Lab → BT.709 R'G'B' (0..1), clipped to the gamut. */
export function labToDisplayRgb(lab: Triple): Triple {
  const lin = apply(FROM_XYZ_709, labToXyz(lab));
  const enc = (v: number): number => Math.min(Math.max(v, 0), 1) ** (1 / BT1886_GAMMA);
  return [enc(lin[0]), enc(lin[1]), enc(lin[2])];
}

export const chromaOf = (lab: Triple): number => Math.hypot(lab[1], lab[2]);

/** Hue angle in degrees, 0..360. */
export const hueOf = (lab: Triple): number =>
  ((Math.atan2(lab[2], lab[1]) * 180) / Math.PI + 360) % 360;

/** The signed shortest turn from `from` to `to`, in degrees (-180..180]. */
export function hueDifference(from: number, to: number): number {
  const d = (((to - from) % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}

const rad = (deg: number): number => (deg * Math.PI) / 180;

/** CIEDE2000 as set out by Sharma, Wu & Dalal (2005), with kL = kC = kH = 1. */
export function deltaE00(x: Triple, y: Triple): number {
  const [l1, a1, b1] = x;
  const [l2, a2, b2] = y;
  const cBar = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 0.5 * (1 - Math.sqrt(cBar ** 7 / (cBar ** 7 + 25 ** 7)));
  const a1p = (1 + g) * a1;
  const a2p = (1 + g) * a2;
  const c1 = Math.hypot(a1p, b1);
  const c2 = Math.hypot(a2p, b2);
  const angle = (a: number, b: number): number =>
    a === 0 && b === 0 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const h1 = angle(a1p, b1);
  const h2 = angle(a2p, b2);
  const dL = l2 - l1;
  const dC = c2 - c1;
  let dh = 0;
  if (c1 * c2 !== 0) {
    dh = h2 - h1;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
  }
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin(rad(dh) / 2);
  const lBar = (l1 + l2) / 2;
  const cpBar = (c1 + c2) / 2;
  let hBar = h1 + h2;
  if (c1 * c2 !== 0) {
    if (Math.abs(h1 - h2) <= 180) hBar /= 2;
    else hBar = hBar < 360 ? (hBar + 360) / 2 : (hBar - 360) / 2;
  }
  const t =
    1 -
    0.17 * Math.cos(rad(hBar - 30)) +
    0.24 * Math.cos(rad(2 * hBar)) +
    0.32 * Math.cos(rad(3 * hBar + 6)) -
    0.2 * Math.cos(rad(4 * hBar - 63));
  const dTheta = 30 * Math.exp(-(((hBar - 275) / 25) ** 2));
  const rc = 2 * Math.sqrt(cpBar ** 7 / (cpBar ** 7 + 25 ** 7));
  const sl = 1 + (0.015 * (lBar - 50) ** 2) / Math.sqrt(20 + (lBar - 50) ** 2);
  const sc = 1 + 0.045 * cpBar;
  const sh = 1 + 0.015 * cpBar * t;
  const rt = -Math.sin(rad(2 * dTheta)) * rc;
  return Math.sqrt((dL / sl) ** 2 + (dC / sc) ** 2 + (dH / sh) ** 2 + rt * (dC / sc) * (dH / sh));
}
