/**
 * The loop's brain: from one measure report, the next exposure and white balance, or the reason to stop. All state is
 * in the recipe's `rounds`, so a caller only passes reports and recipes around. Pure; browser-safe.
 */
import { z } from 'zod';
import { BRADFORD, clampGrade, moveSourceWhite, whiteBalanceGains } from './grade.js';
import { D65, apply, labToXyz, xyzToLab, invert, type Triple } from './lab.js';
import {
  IDENTITY_GRADE,
  type ColourDecision,
  type ColourRecipe,
  type ColourRound,
  type TechnicalGrade,
} from './recipe.js';
import type { ColourMeasureReport, ColourRegionName } from './report.js';

export const STOP_RULE = {
  /** Corrections applied at most. */
  maxRounds: 4,
  /** The worst ΔE00 must improve by at least this much a round. */
  minImprovement: 0.2,
} as const;

export const ColourReason = z.strictObject({
  field: z.enum(['exposureStops', 'whiteBalance']),
  from: z.union([z.number(), z.array(z.number())]),
  to: z.union([z.number(), z.array(z.number())]),
  why: z.string(),
});
export type ColourReason = z.infer<typeof ColourReason>;

export const ColourPrediction = z.strictObject({
  region: z.enum(['skin', 'background', 'neutral']),
  now: z.tuple([z.number(), z.number(), z.number()]),
  /** An estimate in display light; the tone curve bends it, so the next measurement is what counts. */
  predicted: z.tuple([z.number(), z.number(), z.number()]),
  target: z.tuple([z.number(), z.number(), z.number()]),
});
export type ColourPrediction = z.infer<typeof ColourPrediction>;

export type ColourProposal = {
  decision: ColourDecision;
  /** One sentence: why this decision. */
  reason: string;
  recipe: ColourRecipe;
  reasons: ColourReason[];
  predictions: ColourPrediction[];
  /** The per-channel gains the white balance puts on a neutral, relative to green (derived, for reading). */
  wbGains: Triple;
};

export type ProposeColourOptions = {
  report: ColourMeasureReport;
  /** The reference report the clip was measured against, or null. */
  reference: ColourMeasureReport | null;
  /** The white balance method for a first correction. Default bradford. */
  method?: 'bradford' | 'von-kries';
};

type Pair = { region: ColourRegionName; now: Triple; target: Triple };

const geometricMean = (values: number[]): number =>
  Math.exp(values.reduce((sum, v) => sum + Math.log(v), 0) / values.length);

function pairsOf(report: ColourMeasureReport, reference: ColourMeasureReport | null): Pair[] {
  const pairs: Pair[] = [];
  for (const region of ['skin', 'background', 'neutral'] as const) {
    if (region === 'skin' && !report.face) continue;
    const now = report.values[region]?.lab;
    if (!now) continue;
    const target: Triple | undefined = reference
      ? reference.values[region]?.lab
      : region === 'neutral'
        ? [now[0], 0, 0]
        : undefined;
    if (target) pairs.push({ region, now, target });
  }
  return pairs;
}

function correct(
  current: TechnicalGrade,
  pairs: Pair[],
  hasReference: boolean,
  method: 'bradford' | 'von-kries',
): { next: TechnicalGrade; reasons: ColourReason[]; stops: number; cones: Triple } {
  const luminance = (lab: Triple): number => Math.max(labToXyz(lab)[1], 1e-4);
  const stops = hasReference
    ? Math.log2(geometricMean(pairs.map((p) => luminance(p.target) / luminance(p.now))))
    : 0;
  // White balance comes from the neutral patch alone when there is one: it cannot be fooled by skin or a coloured wall.
  const neutral = pairs.filter((p) => p.region === 'neutral');
  const sources = neutral.length ? neutral : pairs;
  const coneRatios = sources.map((p) => {
    const cone = (lab: Triple): Triple => {
      const c = apply(BRADFORD, labToXyz(lab));
      const y = luminance(lab);
      return [c[0] / y, c[1] / y, c[2] / y];
    };
    const t = cone(p.target);
    const n = cone(p.now);
    return [t[0] / n[0], t[1] / n[1], t[2] / n[2]].map((v) => Math.max(v, 0.05)) as Triple;
  });
  const cones = [0, 1, 2].map((k) =>
    geometricMean(coneRatios.map((r) => r[k] as number)),
  ) as Triple;
  const white = current.whiteBalance ?? { method, sourceWhite: [...D65] as [number, number] };
  const moved = moveSourceWhite(white.sourceWhite, cones);
  const next: TechnicalGrade = {
    exposureStops: current.exposureStops + stops,
    whiteBalance: { method: white.method, sourceWhite: [round6(moved[0]), round6(moved[1])] },
  };
  const names = sources.map((p) => p.region).join(' and ');
  const reasons: ColourReason[] = [
    {
      field: 'exposureStops',
      from: current.exposureStops,
      to: round6(next.exposureStops),
      why: hasReference
        ? `${pairs.map((p) => p.region).join(' and ')}: ${signed(stops)} stop to reach the reference's luminance`
        : 'no reference: exposure is left alone',
    },
    {
      field: 'whiteBalance',
      from: [...white.sourceWhite],
      to: [...(next.whiteBalance?.sourceWhite ?? D65)],
      why: `${names}: source white moved so the colour matches ${hasReference ? 'the reference' : 'neutral grey'}`,
    },
  ];
  return { next, reasons, stops, cones };
}

const round6 = (v: number): number => Math.round(v * 1e6) / 1e6;
const signed = (v: number): string => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;

const predict = (pair: Pair, stops: number, cones: Triple): ColourPrediction => {
  const c = apply(BRADFORD, labToXyz(pair.now));
  const g = 2 ** stops;
  const xyz = apply(invert(BRADFORD), [
    c[0] * cones[0] * g,
    c[1] * cones[1] * g,
    c[2] * cones[2] * g,
  ]);
  return { region: pair.region, now: pair.now, predicted: xyzToLab(xyz), target: pair.target };
};

/** The next step. Only ever writes a `proposed` recipe. */
export function proposeColour(options: ProposeColourOptions): ColourProposal {
  const { report, reference } = options;
  const current = report.recipe?.technical ?? IDENTITY_GRADE;
  const history = report.recipe?.rounds ?? [];
  const entry: ColourRound = {
    round: history.length,
    technical: current,
    worstDeltaE: report.worstDeltaE,
    passing: report.items.filter((i) => i.status === 'pass').map((i) => i.id),
    verdict: report.verdict,
  };
  const rounds = [...history, entry];
  const previous = history.at(-1);

  const answer = (
    decision: ColourDecision,
    reason: string,
    technical: TechnicalGrade,
    more: { reasons?: ColourReason[]; predictions?: ColourPrediction[] } = {},
  ): ColourProposal => ({
    decision,
    reason,
    reasons: more.reasons ?? [],
    predictions: more.predictions ?? [],
    wbGains: whiteBalanceGains(technical.whiteBalance, report.primaries),
    recipe: {
      version: 1,
      source: report.input,
      profile: report.profile,
      reference: report.reference,
      technical,
      match: null,
      look: null,
      status: 'proposed',
      decision,
      reason,
      rounds,
    },
  });

  if (report.verdict === 'pass') return answer('pass', 'every item is inside its limit', current);
  // A stop stays a stop: measuring the same recipe again does not restart the loop.
  if (report.recipe?.decision === 'needs-person') {
    return answer(
      'needs-person',
      report.recipe.reason?.startsWith('the loop had stopped')
        ? report.recipe.reason
        : `the loop had stopped: ${report.recipe.reason ?? 'a person is needed'}`,
      current,
    );
  }
  if (previous) {
    const broke = report.items.filter(
      (i) => i.status !== 'pass' && previous.passing.includes(i.id),
    );
    if (broke.length) {
      return answer(
        'needs-person',
        `a passing item started failing (${broke.map((i) => i.id).join(', ')}): the previous grade is kept`,
        previous.technical,
      );
    }
  }
  const failing = report.items.filter((i) => i.status === 'fail');
  if (failing.length === 0) {
    const missing = report.items.filter((i) => i.status === 'not-measured').map((i) => i.id);
    return answer('needs-person', `not measured: ${missing.join(', ')}`, current);
  }
  if (history.length >= STOP_RULE.maxRounds) {
    return answer(
      'needs-person',
      `${STOP_RULE.maxRounds} rounds used and items still fail`,
      current,
    );
  }
  if (previous && previous.worstDeltaE !== null && report.worstDeltaE !== null) {
    const gained = previous.worstDeltaE - report.worstDeltaE;
    if (gained < STOP_RULE.minImprovement) {
      return answer(
        'needs-person',
        `the worst ΔE00 improved by ${gained.toFixed(2)}, under ${STOP_RULE.minImprovement}`,
        gained >= 0 ? current : previous.technical,
      );
    }
  }
  const pairs = pairsOf(report, reference);
  if (pairs.length === 0) {
    return answer(
      'needs-person',
      'nothing to measure against: no reference region and no neutral patch',
      current,
    );
  }
  const method = current.whiteBalance?.method ?? options.method ?? 'bradford';
  const { next, reasons, stops, cones } = correct(current, pairs, reference !== null, method);
  const { technical, clamped } = clampGrade(next, report.primaries);
  const predictions = pairs.map((p) => predict(p, stops, cones));
  if (clamped.length) {
    return answer(
      'needs-person',
      `the correction reaches its clamp (${clamped.join(', ')})`,
      technical,
      { reasons, predictions },
    );
  }
  return answer('continue', `round ${rounds.length}: apply and measure again`, technical, {
    reasons,
    predictions,
  });
}
