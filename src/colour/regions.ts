/**
 * Regions of a frame and their numbers: masks, median Lab, luminance percentiles, clipping, the skin colour range and
 * the choice of a background patch. Works on raw RGB samples of the converted BT.709 picture. Pure; browser-safe.
 */
import { z } from 'zod';
import { chromaOf, displayRgbToLab, type Triple } from './lab.js';

/** A rectangle in fractions of the frame, origin top-left. */
export const ColourRect = z
  .strictObject({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    w: z.number().gt(0).max(1),
    h: z.number().gt(0).max(1),
  })
  .refine((r) => r.x + r.w <= 1.000001 && r.y + r.h <= 1.000001, {
    message: 'the rectangle leaves the frame',
  });
export type ColourRect = z.infer<typeof ColourRect>;

/** A point [x, y] in fractions of the frame, origin top-left. */
export type FramePoint = [number, number];

/** One picture: interleaved R, G, B samples, 0..max. */
export type RgbFrame = {
  width: number;
  height: number;
  data: ArrayLike<number>;
  max: number;
};

/** Pixel numbers (y * width + x) inside a region. */
export type Mask = Uint32Array;

export function rectMask(width: number, height: number, rect: ColourRect): Mask {
  const x0 = Math.floor(rect.x * width);
  const y0 = Math.floor(rect.y * height);
  const x1 = Math.min(width, Math.max(x0 + 1, Math.round((rect.x + rect.w) * width)));
  const y1 = Math.min(height, Math.max(y0 + 1, Math.round((rect.y + rect.h) * height)));
  const out = new Uint32Array((x1 - x0) * (y1 - y0));
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) out[n++] = y * width + x;
  return out;
}

/** Pixels whose centre is inside any `include` polygon and in no `exclude` polygon (even-odd rule). */
export function polygonMask(
  width: number,
  height: number,
  include: FramePoint[][],
  exclude: FramePoint[][] = [],
): Mask {
  const inside = new Uint8Array(width * height);
  const paint = (polygon: FramePoint[], value: number): void => {
    if (polygon.length < 3) return;
    for (let y = 0; y < height; y++) {
      const cy = (y + 0.5) / height;
      const crossings: number[] = [];
      for (let i = 0; i < polygon.length; i++) {
        const [ax, ay] = polygon[i] as FramePoint;
        const [bx, by] = polygon[(i + 1) % polygon.length] as FramePoint;
        if (ay > cy !== by > cy) crossings.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const from = Math.max(0, Math.ceil((crossings[i] as number) * width - 0.5));
        const to = Math.min(width, Math.ceil((crossings[i + 1] as number) * width - 0.5));
        for (let x = from; x < to; x++) inside[y * width + x] = value;
      }
    }
  };
  for (const polygon of include) paint(polygon, 1);
  for (const polygon of exclude) paint(polygon, 0);
  const found: number[] = [];
  for (let i = 0; i < inside.length; i++) if (inside[i]) found.push(i);
  return Uint32Array.from(found);
}

/**
 * The Cb / Cr skin range commonly attributed to Chai & Ngan (1999): 77 ≤ Cb ≤ 127, 133 ≤ Cr ≤ 173, on full-range
 * BT.601 values. It is known to depend on the light and the skin: a caller must treat "too few pixels" as not measured.
 */
export function isSkinColour(r: number, g: number, b: number): boolean {
  const cb = 128 + 255 * (-0.168736 * r - 0.331264 * g + 0.5 * b);
  const cr = 128 + 255 * (0.5 * r - 0.418688 * g - 0.081312 * b);
  return cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173;
}

const pixelOf = (frame: RgbFrame, index: number): Triple => {
  const i = index * 3;
  return [
    (frame.data[i] as number) / frame.max,
    (frame.data[i + 1] as number) / frame.max,
    (frame.data[i + 2] as number) / frame.max,
  ];
};

/** The pixels of a mask that are in the skin colour range. */
export function skinPixels(frame: RgbFrame, mask: Mask): Mask {
  return mask.filter((index) => isSkinColour(...pixelOf(frame, index)));
}

export function median(values: ArrayLike<number>): number {
  if (values.length === 0) throw new RangeError('no values');
  const sorted = Float64Array.from(values).sort();
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? (sorted[middle] as number)
    : ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2;
}

/** The median L*, a* and b* of the masked pixels (never the mean: noise and compression). */
export function medianLab(frame: RgbFrame, mask: Mask): Triple {
  const l = new Float64Array(mask.length);
  const a = new Float64Array(mask.length);
  const b = new Float64Array(mask.length);
  mask.forEach((index, i) => {
    const lab = displayRgbToLab(pixelOf(frame, index));
    l[i] = lab[0];
    a[i] = lab[1];
    b[i] = lab[2];
  });
  return [median(l), median(a), median(b)];
}

/** A channel at or above this (254 of 255) counts as clipped. */
export const CLIP_LEVEL = 254 / 255 - 1e-6;

export const FrameStats = z.strictObject({
  /** L* percentiles of the whole picture. */
  p1: z.number(),
  p50: z.number(),
  p99: z.number(),
  /** Percent of pixels with any channel at 254/255 or above. */
  clippedPct: z.number(),
  medianChroma: z.number(),
});
export type FrameStats = z.infer<typeof FrameStats>;

export function frameStats(frame: RgbFrame): FrameStats {
  const count = frame.width * frame.height;
  const l = new Float64Array(count);
  const c = new Float64Array(count);
  let clipped = 0;
  for (let i = 0; i < count; i++) {
    const rgb = pixelOf(frame, i);
    if (rgb[0] >= CLIP_LEVEL || rgb[1] >= CLIP_LEVEL || rgb[2] >= CLIP_LEVEL) clipped++;
    const lab = displayRgbToLab(rgb);
    l[i] = lab[0];
    c[i] = chromaOf(lab);
  }
  l.sort();
  const at = (p: number): number => l[Math.round(p * (count - 1))] as number;
  return {
    p1: at(0.01),
    p50: at(0.5),
    p99: at(0.99),
    clippedPct: (100 * clipped) / count,
    medianChroma: median(c),
  };
}

/** A log picture left unconverted usually has lifted blacks and little colour. A hint for a person, not a finding. */
export function looksLikeLog(stats: FrameStats): boolean {
  return stats.p1 > 15 && stats.medianChroma < 15;
}

export type PickPatchOptions = {
  /** Patch size as a fraction of the frame's width and height. */
  size?: number;
  /** True where a rectangle must not be taken (a person, a face) on any frame. */
  occupied?: (rect: ColourRect) => boolean;
};

/**
 * A background patch chosen with no hand help: the most even rectangle (in L*, a*, b*, on every frame) that is free,
 * neither near black nor near white. null when none qualifies.
 */
export function pickBackgroundPatch(
  frames: RgbFrame[],
  options: PickPatchOptions = {},
): ColourRect | null {
  const size = options.size ?? 0.1;
  const step = size / 2;
  const labs = frames.map((frame) => {
    // A thinned grid of Lab values is enough to judge evenness.
    const stride = Math.max(1, Math.floor(frame.width / 240));
    return { frame, stride };
  });
  let best: { rect: ColourRect; score: number } | null = null;
  for (let y = 0; y + size <= 1 + 1e-9; y += step) {
    for (let x = 0; x + size <= 1 + 1e-9; x += step) {
      const rect = { x: round4(x), y: round4(y), w: size, h: size };
      if (options.occupied?.(rect)) continue;
      let score = 0;
      for (const { frame, stride } of labs) {
        const mask = rectMask(frame.width, frame.height, rect).filter(
          (i) => (i % frame.width) % stride === 0 && Math.floor(i / frame.width) % stride === 0,
        );
        const values = Array.from(mask, (i) => displayRgbToLab(pixelOf(frame, i)));
        const centre: Triple = [0, 1, 2].map((k) =>
          median(values.map((v) => v[k] as number)),
        ) as Triple;
        if (centre[0] < 15 || centre[0] > 90) {
          score = Infinity;
          break;
        }
        // The 90th percentile of the distance from the median: an edge through the patch shows up.
        const spread = values
          .map((v) => Math.hypot(v[0] - centre[0], v[1] - centre[1], v[2] - centre[2]))
          .sort((a, b) => a - b);
        score = Math.max(score, spread[Math.floor(0.9 * (spread.length - 1))] as number);
      }
      if (score <= PATCH_EVENNESS && (!best || score < best.score - 1e-6)) best = { rect, score };
    }
  }
  return best?.rect ?? null;
}

/** How uneven (Lab distance, 90th percentile) a chosen patch may be. */
export const PATCH_EVENNESS = 6;

const round4 = (v: number): number => Math.round(v * 10000) / 10000;
