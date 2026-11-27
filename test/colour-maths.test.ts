/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { describe, expect, it } from 'vitest';
import {
  frameStats,
  isSkinColour,
  looksLikeLog,
  median,
  medianLab,
  pickBackgroundPatch,
  polygonMask,
  rectMask,
  skinPixels,
} from '../src/colour/regions.js';
import {
  bradfordAdaptation,
  clampGrade,
  gradeOperator,
  moveSourceWhite,
  whiteBalanceGains,
  whiteBalanceMatrix,
  withinClamps,
} from '../src/colour/grade.js';
import { BRADFORD } from '../src/colour/grade.js';
import {
  D65,
  apply,
  deltaE00,
  displayRgbToLab,
  labToDisplayRgb,
  hueDifference,
  invert,
  rgbToXyzMatrix,
  xyToXyz,
  xyzToXy,
  type Triple,
} from '../src/colour/lab.js';
import { ColourRecipe, IDENTITY_GRADE, isIdentityGrade } from '../src/colour/recipe.js';
import { SHARMA_PAIRS } from './fixtures-colour/ciede2000-sharma.js';

describe('CIEDE2000', () => {
  it("reproduces all 34 of Sharma, Wu & Dalal's pairs to 4 decimals, both ways round", () => {
    expect(SHARMA_PAIRS).toHaveLength(34);
    for (const [l1, a1, b1, l2, a2, b2, want] of SHARMA_PAIRS as number[][]) {
      const x: Triple = [l1!, a1!, b1!];
      const y: Triple = [l2!, a2!, b2!];
      expect(deltaE00(x, y).toFixed(4)).toBe(want!.toFixed(4));
      expect(deltaE00(y, x).toFixed(4)).toBe(want!.toFixed(4));
    }
  });
});

describe('spaces', () => {
  it('derives the published luminance rows of BT.709 and BT.2020', () => {
    expect(rgbToXyzMatrix('bt709')[1].map((v) => v.toFixed(4))).toEqual([
      '0.2126',
      '0.7152',
      '0.0722',
    ]);
    expect(rgbToXyzMatrix('bt2020')[1].map((v) => v.toFixed(4))).toEqual([
      '0.2627',
      '0.6780',
      '0.0593',
    ]);
    expect(() =>
      invert([
        [1, 2, 3],
        [2, 4, 6],
        [0, 0, 1],
      ]),
    ).toThrow(/inverted/);
  });
  it('white is L* 100 with no colour; mid grey follows BT.1886; Lab goes back to RGB', () => {
    const white = displayRgbToLab([1, 1, 1]);
    expect(white[0]).toBeCloseTo(100, 6);
    expect(Math.hypot(white[1], white[2])).toBeLessThan(1e-6);
    // 0.5^2.4 = 0.18946 → L* 50.6
    expect(displayRgbToLab([0.5, 0.5, 0.5])[0]).toBeCloseTo(116 * Math.cbrt(0.5 ** 2.4) - 16, 6);
    const back = labToDisplayRgb(displayRgbToLab([0.7, 0.4, 0.3]));
    [0.7, 0.4, 0.3].forEach((v, i) => expect(back[i]).toBeCloseTo(v, 6));
    expect(labToDisplayRgb(displayRgbToLab([0.001, 0.001, 0.001]))[0]).toBeCloseTo(0.001, 6);
    expect(hueDifference(350, 10)).toBeCloseTo(20);
    expect(hueDifference(10, 350)).toBeCloseTo(-20);
  });
});

describe('white balance', () => {
  const A: [number, number] = [0.44757, 0.40745];
  it('Bradford takes illuminant A white to D65, agreeing with the published matrix', () => {
    const m = bradfordAdaptation(A, D65);
    const got = apply(m, xyToXyz(A));
    xyToXyz(D65).forEach((v, i) => expect(got[i]).toBeCloseTo(v, 10));
    // Lindbloom's A → D65, with the white points that table uses.
    const lindbloom = bradfordAdaptation(
      xyzToXy([1.0985, 1, 0.35585]),
      xyzToXy([0.95047, 1, 1.08883]),
    );
    const published = [
      [0.8446965, -0.1179225, 0.3948108],
      [-0.1366303, 1.1041226, 0.1291718],
      [0.0798489, -0.1348999, 3.1924009],
    ];
    published.forEach((row, i) =>
      row.forEach((v, j) => expect(lindbloom[i as 0][j as 0]).toBeCloseTo(v, 4)),
    );
    expect(BRADFORD[0][0]).toBe(0.8951);
  });
  it('both methods make light of the source white neutral', () => {
    for (const method of ['bradford', 'von-kries'] as const) {
      const source: [number, number] = [0.34, 0.35];
      const m = whiteBalanceMatrix({ method, sourceWhite: source }, 'bt2020');
      const rgb = apply(invert(rgbToXyzMatrix('bt2020')), xyToXyz(source));
      const out = apply(m, rgb);
      expect(out[0] / out[1]).toBeCloseTo(1, 6);
      expect(out[2] / out[1]).toBeCloseTo(1, 6);
    }
    expect(whiteBalanceGains(null, 'bt709')).toEqual([1, 1, 1]);
    // A warm source white means less red and more blue.
    const [r, , b] = whiteBalanceGains({ method: 'von-kries', sourceWhite: [0.34, 0.35] }, 'bt709');
    expect(r).toBeLessThan(1);
    expect(b).toBeGreaterThan(1);
  });
  it('the operator applies white balance then the gain, and never goes below zero', () => {
    expect(gradeOperator(IDENTITY_GRADE, 'bt709')([0.1, 0.2, 0.3])).toEqual([0.1, 0.2, 0.3]);
    expect(
      gradeOperator({ exposureStops: 1, whiteBalance: null }, 'bt709')([0.1, 0.2, 0.3]),
    ).toEqual([0.2, 0.4, 0.6]);
    const cool = gradeOperator(
      { exposureStops: 0, whiteBalance: { method: 'bradford', sourceWhite: [0.45, 0.41] } },
      'bt709',
    );
    expect(cool([1, 0, 0]).every((v) => v >= 0)).toBe(true);
  });
  it('clamps exposure to a stop and slides a strong white balance back inside the gains', () => {
    const strong = {
      exposureStops: 1,
      whiteBalance: { method: 'bradford' as const, sourceWhite: [0.45, 0.41] as [number, number] },
    };
    expect(withinClamps(strong, 'bt709')).toBe(false);
    const done = clampGrade({ ...strong, exposureStops: 1.4 }, 'bt709');
    expect(done.clamped).toEqual(['exposureStops', 'whiteBalance']);
    expect(done.technical.exposureStops).toBe(1);
    expect(withinClamps(done.technical, 'bt709')).toBe(true);
    const gains = whiteBalanceGains(done.technical.whiteBalance, 'bt709');
    expect(Math.min(Math.abs(gains[0] - 0.8), Math.abs(gains[2] - 1.25))).toBeLessThan(1e-3);
    expect(clampGrade(IDENTITY_GRADE, 'bt709').clamped).toEqual([]);
  });
  it('moving the source white by cone ratios of 1 leaves it where it is', () => {
    const moved = moveSourceWhite([0.33, 0.34], [1, 1, 1]);
    expect(moved[0]).toBeCloseTo(0.33, 10);
    expect(moved[1]).toBeCloseTo(0.34, 10);
  });
});

describe('recipe v1', () => {
  const recipe = {
    version: 1,
    source: '/v/clip.mov',
    profile: 'hlg',
    reference: null,
    technical: IDENTITY_GRADE,
    match: null,
    look: null,
    status: 'proposed',
    rounds: [],
  };
  it('proposed has no approval; approved must say who, when and which sheet', () => {
    expect(ColourRecipe.safeParse(recipe).success).toBe(true);
    const approval = { by: 'owner', at: '2026-01-01T00:00:00Z', sheet: '/v/sheet.png' };
    expect(ColourRecipe.safeParse({ ...recipe, status: 'approved' }).success).toBe(false);
    expect(ColourRecipe.safeParse({ ...recipe, approval }).success).toBe(false);
    expect(ColourRecipe.safeParse({ ...recipe, status: 'approved', approval }).success).toBe(true);
  });
  it('refuses a grade beyond a stop, a match or look (not built) and unknown fields', () => {
    for (const bad of [
      { technical: { exposureStops: 1.2, whiteBalance: null } },
      { match: { slope: [1, 1, 1] } },
      { look: { name: 'x' } },
      { extra: 1 },
      { version: 2 },
    ]) {
      expect(ColourRecipe.safeParse({ ...recipe, ...bad }).success).toBe(false);
    }
  });
  it('knows the identity grade', () => {
    expect(isIdentityGrade(IDENTITY_GRADE)).toBe(true);
    expect(
      isIdentityGrade({ exposureStops: 0, whiteBalance: { method: 'bradford', sourceWhite: D65 } }),
    ).toBe(true);
    expect(isIdentityGrade({ exposureStops: 0.1, whiteBalance: null })).toBe(false);
  });
});

/** A 40×20 picture: left half colour `a`, right half colour `b`, as 8-bit samples. */
function halves(a: number[], b: number[]) {
  const data = new Uint8Array(40 * 20 * 3);
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < 40; x++) data.set(x < 20 ? a : b, (y * 40 + x) * 3);
  return { width: 40, height: 20, data, max: 255 };
}

describe('regions', () => {
  const frame = halves([190, 140, 120], [128, 128, 128]);
  it('rect and polygon masks pick the pixels asked, holes cut out', () => {
    expect(rectMask(40, 20, { x: 0, y: 0, w: 0.5, h: 1 })).toHaveLength(400);
    expect(rectMask(40, 20, { x: 0.999, y: 0.999, w: 0.001, h: 0.001 }).length).toBeLessThan(2);
    const square: [number, number][] = [
      [0, 0],
      [0.5, 0],
      [0.5, 1],
      [0, 1],
    ];
    const hole: [number, number][] = [
      [0.1, 0.2],
      [0.2, 0.2],
      [0.2, 0.6],
      [0.1, 0.6],
    ];
    expect(polygonMask(40, 20, [square])).toHaveLength(400);
    expect(polygonMask(40, 20, [square], [hole])).toHaveLength(400 - 4 * 8);
    expect(
      polygonMask(40, 20, [
        [
          [0, 0],
          [1, 1],
        ],
      ]),
    ).toHaveLength(0);
  });
  it('median Lab and the skin colour range', () => {
    const mask = rectMask(40, 20, { x: 0, y: 0, w: 1, h: 1 });
    expect(skinPixels(frame, mask)).toHaveLength(400);
    const lab = medianLab(frame, rectMask(40, 20, { x: 0.5, y: 0, w: 0.5, h: 1 }));
    expect(lab[0]).toBeCloseTo(displayRgbToLab([128 / 255, 128 / 255, 128 / 255])[0], 6);
    expect(isSkinColour(0.1, 0.4, 0.9)).toBe(false);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(() => median([])).toThrow();
  });
  it('percentiles, clipping and the log hint', () => {
    const stats = frameStats(halves([255, 10, 10], [128, 128, 128]));
    expect(stats.clippedPct).toBe(50);
    expect(stats.p1).toBeLessThan(stats.p99);
    expect(looksLikeLog(stats)).toBe(false);
    expect(looksLikeLog(frameStats(halves([90, 88, 86], [120, 118, 116])))).toBe(true);
  });
  it('picks an even patch away from what is occupied, or none', () => {
    const rect = pickBackgroundPatch([frame], { occupied: (r) => r.x < 0.5 });
    expect(rect).not.toBeNull();
    expect(rect!.x).toBeGreaterThanOrEqual(0.5);
    expect(pickBackgroundPatch([frame], { occupied: () => true })).toBeNull();
    expect(pickBackgroundPatch([halves([0, 0, 0], [255, 255, 255])])).toBeNull();
  });
});
