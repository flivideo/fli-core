/**
 * The measure report, schema version 1, and the judging of measured regions against a reference. The report is what the
 * loop reads, what a reference is, and what a results screen shows. Pure; browser-safe.
 */
import { z } from 'zod';
import { ColourPrimaries, chromaOf, deltaE00, hueDifference, hueOf, type Triple } from './lab.js';
import { ColourProfile, ColourRecipe } from './recipe.js';
import { ColourRect, FrameStats, median } from './regions.js';

/**
 * Pass limits. Starting values, not calibrated on footage, except `steadySpread`: measured on AppyDave recordings,
 * 29 Nov 2026 (FliTools docs/colour-measure.md, "The steadiness limit").
 */
export const COLOUR_LIMITS = {
  backgroundDeltaE: 2,
  skinDeltaE: 3,
  skinHueDegrees: 4,
  skinLightness: 3,
  neutralDeltaE: 2,
  neutralChroma: 2,
  clippedRisePoints: 0.5,
  /**
   * Frames of one clip should agree this closely (largest ΔE00 between any two) before its numbers are trusted; over it
   * is a flag, not a failure. `neutral` has no footage evidence and keeps the lab-chart value.
   */
  steadySpread: { skin: 5, background: 4, neutral: 1 },
} as const;

export const ColourRegionName = z.enum(['skin', 'background', 'neutral']);
export type ColourRegionName = z.infer<typeof ColourRegionName>;

const Lab = z.tuple([z.number(), z.number(), z.number()]);

export const ColourRegionValue = z.strictObject({
  /** Median over the sampled frames of each frame's median L*, a*, b*. */
  lab: Lab,
  chroma: z.number(),
  hue: z.number(),
  /** Frames it was measured on. */
  frames: z.number().int().min(1),
  /** Pixels per frame (median). */
  pixels: z.number().int().min(1),
  /** The largest ΔE00 between any two frames. */
  spread: z.number(),
});
export type ColourRegionValue = z.infer<typeof ColourRegionValue>;

export const ColourItem = z.strictObject({
  /** `<region>.<metric>`, or `exposure`, `clipped`. Stable: a screen can key on it. */
  id: z.string(),
  region: ColourRegionName.nullable(),
  metric: z.enum(['delta-e', 'hue', 'lightness', 'chroma', 'clipped-rise', 'exposure']),
  /** The measured number the limit applies to (a difference for delta-e, hue, lightness and clipped-rise). */
  value: z.number().nullable(),
  /** What the reference has, where a reference gives one. */
  target: z.number().nullable(),
  limit: z.number().nullable(),
  status: z.enum(['pass', 'fail', 'not-measured']),
  note: z.string().optional(),
});
export type ColourItem = z.infer<typeof ColourItem>;

export const ColourVerdict = z.enum(['pass', 'fail', 'not-measured']);
export type ColourVerdict = z.infer<typeof ColourVerdict>;

export const ColourRegionSource = z.enum(['vision', 'auto', 'given', 'reference']);
export type ColourRegionSource = z.infer<typeof ColourRegionSource>;

export const ColourFrameMeasure = z.strictObject({
  /** Seconds into the video. */
  at: z.number(),
  stats: FrameStats,
  /** The same frame converted by the colour rule alone (no recipe). */
  ungradedClippedPct: z.number(),
  regions: z.strictObject({
    skin: Lab.nullable(),
    background: Lab.nullable(),
    neutral: Lab.nullable(),
  }),
});
export type ColourFrameMeasure = z.infer<typeof ColourFrameMeasure>;

export const ClippedShare = z.strictObject({
  pct: z.number(),
  ungradedPct: z.number(),
  /** What the rise is measured from: the reference's `pct`, or this clip's `ungradedPct`. */
  against: z.enum(['reference', 'ungraded']),
  baselinePct: z.number(),
  risePoints: z.number(),
});
export type ClippedShare = z.infer<typeof ClippedShare>;

/** The clipped block of a report: against the reference's share when there is one, else against the clip ungraded. */
export function clippedShare(
  pct: number,
  ungradedPct: number,
  referencePct: number | null,
): ClippedShare {
  const against = referencePct === null ? 'ungraded' : 'reference';
  const baselinePct = referencePct ?? ungradedPct;
  return { pct, ungradedPct, against, baselinePct, risePoints: pct - baselinePct };
}

export const ColourMeasureReport = z.strictObject({
  version: z.literal(1),
  kind: z.literal('colour-measure'),
  input: z.string(),
  profile: ColourProfile,
  /** The converter's working primaries: where exposure and white balance act. */
  primaries: ColourPrimaries,
  recipePath: z.string().nullable(),
  recipe: ColourRecipe.nullable(),
  /** Path of the report measured against, or null (this one can then serve as a reference). */
  reference: z.string().nullable(),
  /** false: the caller said there is no person, so skin is not an item. */
  face: z.boolean(),
  regions: z.strictObject({
    skin: z.strictObject({ source: ColourRegionSource, rect: ColourRect.nullable() }).nullable(),
    background: z.strictObject({ source: ColourRegionSource, rect: ColourRect }).nullable(),
    neutral: z.strictObject({ source: ColourRegionSource, rect: ColourRect }).nullable(),
  }),
  frames: z.array(ColourFrameMeasure).min(1),
  values: z.strictObject({
    skin: ColourRegionValue.nullable(),
    background: ColourRegionValue.nullable(),
    neutral: ColourRegionValue.nullable(),
  }),
  /**
   * Clipped share (% of pixels with a channel at 254/255 or more). The rise is judged against the REFERENCE's share when
   * there is a reference, else against the same clip ungraded: a lifted copy that restores the reference's highlights is
   * not a failure.
   */
  clipped: ClippedShare,
  luma: z.strictObject({ p1: z.number(), p50: z.number(), p99: z.number() }),
  items: z.array(ColourItem),
  /** pass: every item passed. fail: one failed. not-measured: none failed but something was not measured. */
  verdict: ColourVerdict,
  /** The largest ΔE00 to the target over the measured regions; null when none had a target. */
  worstDeltaE: z.number().nullable(),
  flags: z.array(z.string()),
});
export type ColourMeasureReport = z.infer<typeof ColourMeasureReport>;

/** One region's value over frames. `perFrame` holds one median Lab for each frame the region was found on. */
export function regionValue(perFrame: Triple[], pixels: number[]): ColourRegionValue | null {
  if (perFrame.length === 0) return null;
  const lab = [0, 1, 2].map((k) => median(perFrame.map((v) => v[k] as number))) as Triple;
  let spread = 0;
  for (let i = 0; i < perFrame.length; i++)
    for (let j = i + 1; j < perFrame.length; j++)
      spread = Math.max(spread, deltaE00(perFrame[i] as Triple, perFrame[j] as Triple));
  return {
    lab,
    chroma: chromaOf(lab),
    hue: hueOf(lab),
    frames: perFrame.length,
    pixels: Math.max(1, Math.round(median(pixels))),
    spread,
  };
}

export type ColourValues = Record<ColourRegionName, ColourRegionValue | null>;

export type JudgeColourOptions = {
  values: ColourValues;
  /** The reference's values, or null when there is no reference. */
  target: ColourValues | null;
  /** Whether a person is expected in the picture. */
  face: boolean;
  /** Whether a neutral patch was named (here or on the reference). */
  neutral: boolean;
  clippedRisePoints: number;
};

export type JudgedColour = {
  items: ColourItem[];
  verdict: ColourVerdict;
  worstDeltaE: number | null;
};

/** Every item with its limit. Something expected and not measured is its own status and never counts as a pass. */
export function judgeColour(o: JudgeColourOptions): JudgedColour {
  const items: ColourItem[] = [];
  const deltas: number[] = [];
  const add = (
    region: ColourRegionName | null,
    metric: ColourItem['metric'],
    value: number | null,
    target: number | null,
    limit: number | null,
    note?: string,
  ): void => {
    const status =
      value === null || limit === null
        ? 'not-measured'
        : Math.abs(value) <= limit
          ? 'pass'
          : 'fail';
    items.push({
      id: region ? `${region}.${metric}` : metric === 'clipped-rise' ? 'clipped' : metric,
      region,
      metric,
      value,
      target,
      limit,
      status,
      ...(note ? { note } : {}),
    });
  };
  const missing = (region: ColourRegionName): string =>
    !o.values[region]
      ? `no ${region} region was measured on this clip`
      : o.target
        ? `the reference has no ${region} region`
        : 'no reference to compare with';
  const compare = (region: ColourRegionName, limit: number): void => {
    const now = o.values[region];
    const ref = o.target?.[region];
    if (now && ref) {
      const d = deltaE00(ref.lab, now.lab);
      deltas.push(d);
      add(region, 'delta-e', d, 0, limit);
    } else add(region, 'delta-e', null, null, limit, missing(region));
  };

  if (o.face) {
    compare('skin', COLOUR_LIMITS.skinDeltaE);
    const now = o.values.skin;
    const ref = o.target?.skin;
    if (now && ref) {
      add('skin', 'hue', hueDifference(ref.hue, now.hue), ref.hue, COLOUR_LIMITS.skinHueDegrees);
      add('skin', 'lightness', now.lab[0] - ref.lab[0], ref.lab[0], COLOUR_LIMITS.skinLightness);
    } else {
      add('skin', 'hue', null, null, COLOUR_LIMITS.skinHueDegrees, missing('skin'));
      add('skin', 'lightness', null, null, COLOUR_LIMITS.skinLightness, missing('skin'));
    }
  }
  // With no reference, a neutral patch can set white balance but nothing can say what the exposure should be.
  if (o.target) compare('background', COLOUR_LIMITS.backgroundDeltaE);
  else add(null, 'exposure', null, null, null, 'no reference: exposure cannot be judged');
  if (o.neutral) {
    if (o.target) compare('neutral', COLOUR_LIMITS.neutralDeltaE);
    const now = o.values.neutral;
    add(
      'neutral',
      'chroma',
      now ? now.chroma : null,
      0,
      COLOUR_LIMITS.neutralChroma,
      now ? undefined : missing('neutral'),
    );
    // With no reference the neutral patch is the only target: its distance from grey at its own lightness.
    if (!o.target && now) deltas.push(deltaE00([now.lab[0], 0, 0], now.lab));
  }
  add(null, 'clipped-rise', o.clippedRisePoints, 0, COLOUR_LIMITS.clippedRisePoints);
  // A rise is one-sided: fewer clipped pixels is never a failure.
  const clip = items[items.length - 1] as ColourItem;
  if (o.clippedRisePoints < 0) clip.status = 'pass';

  const verdict: ColourVerdict = items.some((i) => i.status === 'fail')
    ? 'fail'
    : items.some((i) => i.status === 'not-measured')
      ? 'not-measured'
      : 'pass';
  return { items, verdict, worstDeltaE: deltas.length ? Math.max(...deltas) : null };
}
