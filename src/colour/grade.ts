/**
 * The technical grade: exposure and white balance as ONE operation on linear light. A converter applies it after
 * decoding the source and BEFORE its tone map, so a gain in stops behaves like opening the lens. Pure; browser-safe.
 *
 * The truth stored in a recipe is the SOURCE WHITE (the chromaticity of the light as the clip shows it). The matrix, or
 * the RGB gains, are derived from it in the converter's working primaries. `bradford` adapts in Bradford's cone space;
 * `von-kries` scales the working RGB channels. The two differ a little on strong casts, so the recipe says which.
 */
import {
  D65,
  apply,
  invert,
  multiply,
  rgbToXyzMatrix,
  xyToXyz,
  xyzToXy,
  type ColourPrimaries,
  type Matrix,
  type Triple,
  type Xy,
} from './lab.js';
import type { TechnicalGrade, WhiteBalance } from './recipe.js';

/** Bradford's cone response matrix (as tabulated by Lindbloom). */
export const BRADFORD: Matrix = [
  [0.8951, 0.2664, -0.1614],
  [-0.7502, 1.7135, 0.0367],
  [0.0389, -0.0685, 1.0296],
];

/** The pass limits of a correction: a bigger one means something is wrong and a person should look. */
export const CLAMPS = {
  exposureStops: 1,
  gainMin: 0.8,
  gainMax: 1.25,
} as const;

const diagonal = ([a, b, c]: Triple): Matrix => [
  [a, 0, 0],
  [0, b, 0],
  [0, 0, c],
];

/** XYZ → XYZ: what was `source` white becomes `destination` white. */
export function bradfordAdaptation(source: Xy, destination: Xy): Matrix {
  const from = apply(BRADFORD, xyToXyz(source));
  const to = apply(BRADFORD, xyToXyz(destination));
  const scale = diagonal([to[0] / from[0], to[1] / from[1], to[2] / from[2]]);
  return multiply(invert(BRADFORD), multiply(scale, BRADFORD));
}

/** The matrix on linear RGB (working primaries) that turns light of `sourceWhite` into D65. */
export function whiteBalanceMatrix(wb: WhiteBalance, primaries: ColourPrimaries): Matrix {
  const toXyz = rgbToXyzMatrix(primaries);
  const fromXyz = invert(toXyz);
  if (wb.method === 'bradford') {
    return multiply(fromXyz, multiply(bradfordAdaptation(wb.sourceWhite, D65), toXyz));
  }
  const source = apply(fromXyz, xyToXyz(wb.sourceWhite));
  return diagonal([source[1] / source[0], 1, source[1] / source[2]]);
}

/** What the white balance does to a neutral, per channel, relative to green: the "WB gains" the clamp is set on. */
export function whiteBalanceGains(wb: WhiteBalance | null, primaries: ColourPrimaries): Triple {
  if (!wb) return [1, 1, 1];
  const [r, g, b] = apply(whiteBalanceMatrix(wb, primaries), [1, 1, 1]);
  return [r / g, 1, b / g];
}

const gainsInside = (gains: Triple): boolean =>
  gains.every((g) => g >= CLAMPS.gainMin - 1e-9 && g <= CLAMPS.gainMax + 1e-9);

/** Whether a grade is within the clamps. */
export function withinClamps(technical: TechnicalGrade, primaries: ColourPrimaries): boolean {
  return (
    Math.abs(technical.exposureStops) <= CLAMPS.exposureStops + 1e-9 &&
    gainsInside(whiteBalanceGains(technical.whiteBalance, primaries))
  );
}

/** A grade pulled back inside the clamps: the source white slides toward D65 until its gains fit. */
export function clampGrade(
  technical: TechnicalGrade,
  primaries: ColourPrimaries,
): { technical: TechnicalGrade; clamped: ('exposureStops' | 'whiteBalance')[] } {
  const clamped: ('exposureStops' | 'whiteBalance')[] = [];
  const limit = CLAMPS.exposureStops;
  const exposureStops = Math.min(Math.max(technical.exposureStops, -limit), limit);
  if (exposureStops !== technical.exposureStops) clamped.push('exposureStops');
  let wb = technical.whiteBalance;
  if (wb && !gainsInside(whiteBalanceGains(wb, primaries))) {
    clamped.push('whiteBalance');
    const [x, y] = wb.sourceWhite;
    const toward = (t: number): Xy => [D65[0] + (x - D65[0]) * t, D65[1] + (y - D65[1]) * t];
    let low = 0;
    let high = 1;
    for (let i = 0; i < 40; i++) {
      const middle = (low + high) / 2;
      if (gainsInside(whiteBalanceGains({ ...wb, sourceWhite: toward(middle) }, primaries)))
        low = middle;
      else high = middle;
    }
    wb = { ...wb, sourceWhite: toward(low) };
  }
  return { technical: { exposureStops, whiteBalance: wb }, clamped };
}

/**
 * The source white after one more correction, given how much each Bradford cone response should still be scaled
 * (target ÷ now, luminance removed).
 */
export function moveSourceWhite(current: Xy, coneRatio: Triple): Xy {
  const cones = apply(BRADFORD, xyToXyz(current));
  const moved: Triple = [cones[0] / coneRatio[0], cones[1] / coneRatio[1], cones[2] / coneRatio[2]];
  return xyzToXy(apply(invert(BRADFORD), moved));
}

/** The grade as a function on linear RGB: white balance, then the exposure gain. */
export function gradeOperator(
  technical: TechnicalGrade,
  primaries: ColourPrimaries,
): (linear: Triple) => Triple {
  const gain = 2 ** technical.exposureStops;
  const matrix = technical.whiteBalance
    ? whiteBalanceMatrix(technical.whiteBalance, primaries)
    : null;
  return (linear) => {
    const [r, g, b] = matrix ? apply(matrix, linear) : linear;
    // A matrix can push a saturated colour below zero; there is no negative light.
    return [Math.max(r * gain, 0), Math.max(g * gain, 0), Math.max(b * gain, 0)];
  };
}
