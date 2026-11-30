/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { describe, expect, it } from 'vitest';
import { gradeOperator } from '../src/colour/grade.js';
import { displayRgbToLab, type Triple } from '../src/colour/lab.js';
import { proposeColour } from '../src/colour/loop.js';
import { IDENTITY_GRADE, type ColourRecipe, type TechnicalGrade } from '../src/colour/recipe.js';
import {
  COLOUR_LIMITS,
  ColourMeasureReport,
  clippedShare,
  judgeColour,
  regionValue,
  type ColourValues,
} from '../src/colour/report.js';

/** A made-up camera: patches in linear light, shown through a gentle curve after the grade. */
const SCENE: Record<'skin' | 'background' | 'neutral', Triple> = {
  skin: [0.3, 0.18, 0.13],
  background: [0.08, 0.14, 0.2],
  neutral: [0.18, 0.18, 0.18],
};
const shown = (linear: Triple): Triple =>
  linear.map((v) => Math.min(1, v ** 1.1) ** (1 / 2.4)) as Triple;

type Make = {
  damage?: Triple;
  recipe?: ColourRecipe | null;
  reference?: ColourMeasureReport | null;
  face?: boolean;
  neutral?: boolean;
  without?: ('skin' | 'background' | 'neutral')[];
  rise?: number;
};

function measure(o: Make = {}): ColourMeasureReport {
  const technical = o.recipe?.technical ?? IDENTITY_GRADE;
  const grade = gradeOperator(technical, 'bt709');
  const face = o.face ?? true;
  const neutral = o.neutral ?? false;
  const values = {} as ColourValues;
  for (const region of ['skin', 'background', 'neutral'] as const) {
    const wanted = (region !== 'skin' || face) && (region !== 'neutral' || neutral);
    if (!wanted || o.without?.includes(region)) {
      values[region] = null;
      continue;
    }
    const d = o.damage ?? [1, 1, 1];
    const s = SCENE[region];
    const lab = displayRgbToLab(shown(grade([s[0] * d[0], s[1] * d[1], s[2] * d[2]])));
    values[region] = regionValue([lab, lab], [100, 100]);
  }
  const rect = { x: 0, y: 0, w: 0.1, h: 0.1 };
  const judged = judgeColour({
    values,
    target: o.reference?.values ?? null,
    face,
    neutral,
    clippedRisePoints: o.rise ?? 0,
  });
  return ColourMeasureReport.parse({
    version: 1,
    kind: 'colour-measure',
    input: '/v/clip.mov',
    profile: 'sdr',
    primaries: 'bt709',
    recipePath: null,
    recipe: o.recipe ?? null,
    reference: o.reference ? '/v/ref.json' : null,
    face,
    regions: {
      skin: values.skin ? { source: 'vision', rect: null } : null,
      background: values.background ? { source: 'auto', rect } : null,
      neutral: values.neutral ? { source: 'given', rect } : null,
    },
    frames: [
      {
        at: 0,
        stats: { p1: 0, p50: 50, p99: 90, clippedPct: 0, medianChroma: 10 },
        ungradedClippedPct: 0,
        regions: { skin: null, background: null, neutral: null },
      },
    ],
    values,
    clipped: {
      pct: 0,
      ungradedPct: 0,
      against: 'ungraded',
      baselinePct: 0,
      risePoints: o.rise ?? 0,
    },
    luma: { p1: 0, p50: 50, p99: 90 },
    flags: [],
    ...judged,
  });
}

/** Run the loop to its stop. */
function run(o: Make) {
  let recipe: ColourRecipe | null = null;
  const seen: number[] = [];
  for (let i = 0; i < 8; i++) {
    const report = measure({ ...o, recipe });
    seen.push(report.worstDeltaE ?? -1);
    const next = proposeColour({ report, reference: o.reference ?? null });
    recipe = next.recipe;
    if (next.decision !== 'continue') return { next, report, seen };
  }
  throw new Error('the loop did not stop');
}

const reference = measure();

describe('judging', () => {
  it('a clip equal to its reference passes every item', () => {
    const report = measure({ reference });
    expect(report.verdict).toBe('pass');
    expect(report.items.map((i) => i.id)).toEqual([
      'skin.delta-e',
      'skin.hue',
      'skin.lightness',
      'background.delta-e',
      'clipped',
    ]);
  });
  it('an expected region that was not measured never passes', () => {
    const report = measure({ reference, without: ['skin'] });
    expect(report.verdict).toBe('not-measured');
    expect(report.items.filter((i) => i.status === 'not-measured')).toHaveLength(3);
    expect(report.items[0]!.note).toMatch(/no skin region/);
  });
  it('with no person said, skin is not an item; with no reference, exposure is not measured', () => {
    expect(measure({ reference, face: false }).items.map((i) => i.id)).toEqual([
      'background.delta-e',
      'clipped',
    ]);
    const alone = measure({ neutral: true });
    expect(alone.items.map((i) => i.id)).toContain('exposure');
    expect(alone.verdict).not.toBe('pass');
    expect(alone.worstDeltaE).not.toBeNull();
    expect(measure().items.find((i) => i.id === 'skin.delta-e')!.note).toMatch(/no reference/);
  });
  it('more clipping fails, less never does; the neutral patch is judged twice', () => {
    expect(measure({ reference, rise: 0.6 }).items.at(-1)!.status).toBe('fail');
    expect(measure({ reference, rise: -3 }).items.at(-1)!.status).toBe('pass');
    const withPatch = measure({ neutral: true });
    const report = measure({ neutral: true, reference: withPatch });
    expect(report.items.map((i) => i.id)).toContain('neutral.chroma');
    expect(report.items.map((i) => i.id)).toContain('neutral.delta-e');
    expect(regionValue([], [])).toBeNull();
  });
});

describe('the loop', () => {
  const damage: Triple = [0.815, 0.707, 0.6]; // half a stop darker, warm
  it('recovers a damaged clip inside four rounds and proposes, never approves', () => {
    const { next, report } = run({ reference, damage });
    expect(next.decision).toBe('pass');
    expect(report.worstDeltaE!).toBeLessThanOrEqual(2);
    expect(next.recipe.status).toBe('proposed');
    expect(next.recipe.rounds.length).toBeGreaterThan(1);
    expect(next.recipe.rounds.length).toBeLessThanOrEqual(5);
    expect(next.recipe.technical.exposureStops).toBeGreaterThan(0.2);
  });
  it('explains each number and predicts each region', () => {
    const first = proposeColour({ report: measure({ reference, damage }), reference });
    expect(first.decision).toBe('continue');
    expect(first.reasons.map((r) => r.field)).toEqual(['exposureStops', 'whiteBalance']);
    expect(first.predictions.map((p) => p.region)).toEqual(['skin', 'background']);
    expect(first.wbGains[2]).toBeGreaterThan(first.wbGains[0]);
  });
  it('stops at a clamp and says a person is needed', () => {
    const { next } = run({ reference, damage: [0.2, 0.2, 0.2] });
    expect(next.decision).toBe('needs-person');
    expect(next.reason).toMatch(/clamp/);
    expect(next.recipe.technical.exposureStops).toBe(1);
  });
  it('stops when the answer is not improving, keeping the better grade', () => {
    const first = proposeColour({ report: measure({ reference, damage }), reference });
    // The same measurement again, as if the correction had done nothing.
    const again = { ...measure({ reference, damage }), recipe: first.recipe };
    const next = proposeColour({ report: again, reference });
    expect(next.decision).toBe('needs-person');
    expect(next.reason).toMatch(/improved by/);
  });
  it('keeps the previous grade when a passing item starts failing', () => {
    const first = proposeColour({ report: measure({ reference, damage }), reference });
    const worse = { ...measure({ reference, damage, rise: 2 }), recipe: first.recipe };
    const next = proposeColour({ report: worse, reference });
    expect(next.reason).toMatch(/started failing \(clipped\)/);
    expect(next.recipe.technical).toEqual(first.recipe.rounds[0]!.technical);
  });
  it('stays stopped when the stopped recipe is measured again', () => {
    const { next } = run({ reference, damage: [0.2, 0.2, 0.2] });
    const report = measure({ reference, damage: [0.2, 0.2, 0.2], recipe: next.recipe });
    const again = proposeColour({ report, reference });
    expect(again.decision).toBe('needs-person');
    expect(again.reason).toMatch(/had stopped: the correction reaches/);
    const third = proposeColour({ report: { ...report, recipe: again.recipe }, reference });
    expect(third.reason).toBe(again.reason);
  });
  it('stops after four rounds', () => {
    const report = measure({ reference, damage });
    const round = (n: number) => ({
      round: n,
      technical: IDENTITY_GRADE as TechnicalGrade,
      worstDeltaE: 100 - n * 10,
      passing: [],
      verdict: 'fail' as const,
    });
    const first = proposeColour({ report, reference }).recipe;
    const next = proposeColour({
      report: { ...report, recipe: { ...first, rounds: [0, 1, 2, 3].map(round) } },
      reference,
    });
    expect(next.reason).toMatch(/4 rounds/);
  });
  it('with a person missing it corrects what it can, then asks', () => {
    const { next } = run({ reference, damage, without: ['skin'] });
    expect(next.decision).toBe('needs-person');
    expect(next.reason).toMatch(/not measured: skin/);
  });
  it('with only a neutral patch it fixes white balance and leaves exposure', () => {
    const first = proposeColour({
      report: measure({ neutral: true, face: false, damage }),
      reference: null,
    });
    expect(first.recipe.technical.exposureStops).toBe(0);
    expect(first.reasons[0]!.why).toMatch(/exposure is left alone/);
    expect(first.wbGains[2]).toBeGreaterThan(1);
    const { next } = run({ neutral: true, face: false, damage });
    expect(next.decision).toBe('needs-person');
  });
  it('with nothing to measure against it says so', () => {
    const report = measure({ reference, face: false, without: ['background'] });
    const blank = { ...report, items: [{ ...report.items[0]!, status: 'fail' as const }] };
    expect(proposeColour({ report: blank, reference: null }).reason).toMatch(/nothing to measure/);
  });
});

describe('the clipped limit', () => {
  it("is measured from the reference's clipped share when there is one, else from the clip ungraded", () => {
    // A dark copy (0.5 % clipped) lifted to the reference's 3.3 %: restoring highlights is not a rise.
    expect(clippedShare(3.4, 0.5, 3.3)).toEqual({
      pct: 3.4,
      ungradedPct: 0.5,
      against: 'reference',
      baselinePct: 3.3,
      risePoints: expect.closeTo(0.1, 10) as number,
    });
    // Lifted past the reference: still a rise.
    expect(clippedShare(5, 0.5, 3.3).risePoints).toBeCloseTo(1.7, 10);
    // No reference: as before, against the same clip ungraded.
    expect(clippedShare(3.4, 0.5, null)).toMatchObject({ against: 'ungraded', baselinePct: 0.5 });
    expect(clippedShare(3.4, 0.5, null).risePoints).toBeCloseTo(2.9, 10);
  });
});

describe('the steadiness limit', () => {
  it('is a measured ceiling per region (FliTools docs/colour-measure.md)', () => {
    expect(COLOUR_LIMITS.steadySpread).toEqual({ skin: 5, background: 4, neutral: 1 });
  });
});
