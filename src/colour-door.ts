import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { probeColourStream, verifyColourFile, writeColourPlan } from './colour-probe.js';
import {
  SDR709_ENCODE_ARGS,
  SDR709_FROM_RGB_FILTER,
  SDR709_TAG_FILTER,
  colourFallbackWarning,
  describeColourStream,
  type ColourOutputKind,
  type FallbackSourceColour,
} from './colour/fallback.js';
import type { TechnicalGrade } from './colour/recipe.js';

/**
 * The ONE door to FliTools' video verbs (shared-drift move 2, 7 Dec 2026): the colour plan for every ffmpeg pass that
 * makes pictures (`video.colourplan`), and the gate on what it made (`video.verify`). FliCast, FliCut and FliEdit each
 * built their own copy the same day from one brief (`flitools-colour-apps`, 27 Nov); this is those three as one.
 * FliTools owns the colour rule (its docs/colour-rule.md); the fallback's maths is `colour/fallback.ts`.
 *
 * When FliTools cannot answer (turned off, not running, no such verb, a plan naming a LUT file this Mac does not have,
 * a plan that only carries HDR tags), the app's copy of the rule runs instead, the check runs here, and the answer
 * carries a warning that starts `colour-fallback`. Never a silent HDR picture tagged as SDR.
 *
 * Nothing here finds a binary or a URL: the app passes its ffmpeg and ffprobe runners, its FliTools URL, principal and
 * headers. Where the three copies differed, the difference is an option (`ColourDoorOptions`). Node only: main entry.
 */

/** Runs the app's ffmpeg or ffprobe with `args`. Never rejects for a bad file: a non-zero `code` says so. */
export type ColourRunner = (
  args: string[],
) => Promise<{ code: number | null; stdout: string; stderr?: string }>;

/**
 * The app's own JSON-RPC call to FliTools (FliCast's `flitoolsRpc`): resolves `result`, throws on anything else. Every
 * throw is reported as "<method> got no answer at <url>: <why>".
 */
export type ColourDoorRpc = (
  url: string,
  method: string,
  params: Record<string, unknown>,
  ms: number,
) => Promise<unknown>;

/** One approved grade: its file (absolute) and the digest the person's approval holds for. */
export type AppliedColourRecipe = {
  path: string;
  digest: string;
};

/** The code a refused recipe carries. */
export const COLOUR_RECIPE_NOT_APPLIED = 'colour-recipe-not-applied';

/** An approved recipe could not be applied: nothing ungraded is made in its place. */
export class ColourRecipeError extends Error {
  readonly code = COLOUR_RECIPE_NOT_APPLIED;
  constructor(message: string) {
    super(`${COLOUR_RECIPE_NOT_APPLIED}: ${message}`);
    this.name = 'ColourRecipeError';
  }
}

export type ColourDoorPlan<By extends string = string> = {
  /** Source → yuv420p BT.709, tagged. */
  filter: string;
  /** An sRGB picture → tagged yuva420p. Absent when the door was made with `graphicFilter: false`. */
  graphicFilter: string;
  /** Put last in a composite: tags the file. */
  finalFilter: string;
  /** The encoder's side of the same promise. */
  outputArgs: string[];
  /** `hlg` / `pq` = HDR, `wide` = wider-gamut SDR, `sdr` = BT.709 / BT.601. */
  kind: FallbackSourceColour['kind'];
  /** Source → rgb24 as BT.709 shows it: what a still is made of. */
  rgbFilter: string;
  tags: { primaries: string; transfer: string; space: string };
  by: 'flitools' | By;
  /** Set when the app's own chain was used instead of FliTools'. */
  warning: string | null;
  /** The approved colour recipe baked into the chains. Absent = the colour rule alone. */
  recipe?: AppliedColourRecipe;
};

/** The plan a door answers: without `graphicFilter` when it was made with `graphicFilter: false`. */
export type ColourDoorPlanOf<By extends string, G extends boolean> = G extends false
  ? Omit<ColourDoorPlan<By>, 'graphicFilter'>
  : ColourDoorPlan<By>;

export type ColourDoorVerdict<By extends string = string> = {
  ok: boolean;
  mismatches: string[];
  by: 'flitools' | By;
  warning: string | null;
  /** Only when a recipe was asked about: true only when the pixels showed the grade; false when they could not tell. */
  gradeProven?: boolean;
};

export type ColourVerifyAsk = {
  kind: ColourOutputKind;
  plan?: { tags: ColourDoorPlan['tags'] };
  /**
   * Also compare one frame's pixels, so HDR merely re-tagged BT.709 fails. Only for an output whose timeline and framing
   * are the source's (see `matchedPixels` for a cut render).
   */
  pixels?: boolean;
  /** The approved recipe (absolute path) the render was graded with. Only FliTools can check it: no local fallback. */
  recipe?: string;
};

/** A place in a cut render and the place in its source it was made from. */
export type ColourMatchedFrame = {
  source: string;
  sourceAt: number;
  outputAt: number;
  /** The render's framing (scale, pad, crop), no colour: put on the source's frame so both pictures line up. */
  geometry: string;
};

/**
 * Everything the door needs from the app. The options marked "differed" are where the three copies did not agree; each
 * app keeps its own value.
 */
export interface ColourDoorOptions<By extends string, G extends boolean = true> {
  /** The app as a person reads it (`FliCut`): in the fallback warning and in "answered something X cannot read". */
  app: string;
  /** The app as a verdict names it (`flicut`): `by` of a fallback plan or verdict, and the temp folder's prefix. */
  by: By;
  /** This Mac's FliTools (`http://127.0.0.1:7161`). null = turned off: every call falls back. */
  url: string | null;
  /** Differed (FliCast): the sentence a turned-off FliTools falls back with. Default "FliTools is turned off". */
  offReason?: string;
  /** Sent as `x-fli-principal` by the built-in call (`app:flicut`, `agent:fliedit`). Unused with `rpc`. */
  principal?: string;
  /** Headers added after the principal on every built-in call: the served call's trace id and original caller. */
  headers?: () => Record<string, string>;
  /** Injected in tests; the global fetch otherwise. Unused with `rpc`. */
  fetch?: typeof fetch;
  /**
   * Differed (FliCast): the app's own call instead of the built-in one. The built-in call says "FliTools refused
   * <method>: <message>" for an error answer and does not look at the HTTP status; FliCast's client fails on a non-2xx
   * status and words an error answer `<failureMode or code>: <message>`.
   */
  rpc?: ColourDoorRpc;
  /** The app's ffmpeg (pixel check, matched frames). */
  ffmpeg: ColourRunner;
  /** The app's ffprobe (fallback plan and check, pix_fmt, duration). */
  ffprobe: ColourRunner;
  /**
   * Differed (FliCut): false = the app composites no graphics, so FliTools' answer needs no `graphicFilter` and the plan
   * carries none. Default true: the answer must have one and the plan carries it.
   */
  graphicFilter?: G;
  /**
   * Differed (FliCut only): how the app identifies an approved grade (its `gradeDigest`). Without it a colour recipe is
   * refused (`ColourRecipeError`), since the door could not prove the grade FliTools applied is the approved one.
   */
  recipeDigest?: (technical: TechnicalGrade) => string;
  /** How long a plan (and a still's check) may take. Default 30 s. */
  planMs?: number;
  /** How long a video's check may take: it may queue behind an encode on FliTools' side. Default 150 s. */
  checkMs?: number;
}

export type ColourDoor<By extends string, G extends boolean = true> = {
  /**
   * The chains for `input`. `dir` receives the LUT when the app's own chain is used, so it must outlive the ffmpeg run.
   * Never throws for FliTools: it falls back and says so in `warning`. The one exception is an approved `recipe`: only
   * FliTools can apply it, so then it throws (`ColourRecipeError`) instead of answering an ungraded chain.
   */
  colourPlan(
    input: string,
    dir: string,
    recipe?: AppliedColourRecipe,
  ): Promise<ColourDoorPlanOf<By, G>>;
  /** The gate: does `output` obey the rule? Never throws for FliTools: it checks here and says so. */
  verifyVideo(source: string, output: string, ask: ColourVerifyAsk): Promise<ColourDoorVerdict<By>>;
  /**
   * The pixel gate for a CUT render, where no frame of the output sits at the source's own time. One matched frame of
   * each is held for a second in a small file under `workDir`, and `video.verify` compares those: HDR pixels merely
   * re-tagged BT.709 fail. The source's sample is stored lossless and keeps its HDR tags. A `plan.recipe` is checked too.
   */
  matchedPixels(
    m: ColourMatchedFrame,
    output: string,
    workDir: string,
    plan: { tags: ColourDoorPlan['tags']; recipe?: AppliedColourRecipe },
  ): Promise<ColourDoorVerdict<By>>;
};

const PLAN_MS = 30_000;
/** A video's check may queue behind an encode on FliTools' side. */
const CHECK_MS = 150_000;
const THUMB = 'scale=48:48:flags=area+accurate_rnd+full_chroma_int,format=rgb24';
const AS_BT709 =
  'scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=accurate_rnd+full_chroma_int,format=rgb24';
/** Below this an unconverted copy looks the same as a converted one: no verdict either way (FliTools' number). */
const PIXEL_MIN_GAP = 4;
const SDR709_TAGS = { primaries: 'bt709', transfer: 'bt709', space: 'bt709' };

const why = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const isString = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** The door for one app. Cheap: an app may make one per call (its URL or supervisor may change between calls). */
export function flitoolsColourDoor<By extends string, G extends boolean = true>(
  o: ColourDoorOptions<By, G>,
): ColourDoor<By, G> {
  const graphic = o.graphicFilter !== false;
  const planMs = o.planMs ?? PLAN_MS;
  const checkMs = o.checkMs ?? CHECK_MS;
  const fallbackWarning = (reason: string) => colourFallbackWarning(o.app, reason);
  const probe = (file: string) => probeColourStream(o.ffprobe, file);
  const sourceColour = async (file: string) =>
    describeColourStream((await probe(file)) ?? { width: 1920, height: 1080 });

  /** One verb; throws a plain sentence saying why it could not answer. */
  async function call(
    method: string,
    params: Record<string, unknown>,
    ms: number,
  ): Promise<Record<string, unknown>> {
    if (!o.url) throw new Error(o.offReason ?? 'FliTools is turned off');
    const base = o.url;
    if (o.rpc) {
      let result: unknown;
      try {
        result = await o.rpc(base, method, params, ms);
      } catch (e) {
        throw new Error(`${method} got no answer at ${base}: ${why(e)}`, { cause: e });
      }
      if (!result) throw new Error(`${method} answered nothing ${o.app} can read`);
      return result as Record<string, unknown>;
    }
    let body: { result?: Record<string, unknown>; error?: { message?: string } } | undefined;
    try {
      const res = await (o.fetch ?? fetch)(`${base}/api/rpc`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(o.principal ? { 'x-fli-principal': o.principal } : {}),
          ...o.headers?.(),
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
        signal: AbortSignal.timeout(ms),
      });
      body = (await res.json()) as typeof body;
    } catch (e) {
      throw new Error(`${method} got no answer at ${base}: ${why(e)}`, { cause: e });
    }
    if (body?.error)
      throw new Error(`FliTools refused ${method}: ${body.error.message ?? 'no reason'}`);
    if (!body?.result) throw new Error(`${method} answered nothing ${o.app} can read`);
    return body.result;
  }

  /** The app's own plan: the chains, with the LUT (when one is needed) written into `dir`. */
  async function ownPlan(
    input: string,
    dir: string,
    reason: string,
  ): Promise<ColourDoorPlanOf<By, G>> {
    const c = await sourceColour(input);
    await fs.mkdir(dir, { recursive: true });
    const p = await writeColourPlan(c, dir);
    return {
      kind: c.kind,
      filter: p.toVideo,
      rgbFilter: p.toRgb,
      ...(graphic
        ? {
            graphicFilter: `format=rgba,${SDR709_FROM_RGB_FILTER},format=yuva420p,${SDR709_TAG_FILTER}`,
          }
        : {}),
      finalFilter: `format=yuv420p,${SDR709_TAG_FILTER}`,
      outputArgs: ['-pix_fmt', 'yuv420p', ...SDR709_ENCODE_ARGS],
      tags: { ...SDR709_TAGS },
      by: o.by,
      warning: fallbackWarning(reason),
    } as ColourDoorPlanOf<By, G>;
  }

  async function colourPlan(
    input: string,
    dir: string,
    recipe?: AppliedColourRecipe,
  ): Promise<ColourDoorPlanOf<By, G>> {
    try {
      if (recipe && !o.recipeDigest)
        throw new Error(`${o.app} cannot check a colour recipe's digest`);
      const p = await call(
        'video.colourplan',
        { input, ...(recipe ? { recipe: recipe.path } : {}) },
        planMs,
      );
      if (recipe && o.recipeDigest) {
        // A FliTools older than recipes answers the plain plan: the echo is the proof the grade is in these chains.
        const used = p['recipe'] as
          { status?: unknown; technical?: TechnicalGrade } | null | undefined;
        if (!used?.technical)
          throw new Error('FliTools answered a plan without the recipe (an older FliTools?)');
        if (used.status !== 'approved' || o.recipeDigest(used.technical) !== recipe.digest)
          throw new Error('the recipe changed after it was approved');
      }
      const tags = p['tags'] as ColourDoorPlan['tags'] | undefined;
      const outputArgs = p['outputArgs'];
      const [filter, rgbFilter, graphicFilter, finalFilter] = [
        p['filter'],
        p['rgbFilter'],
        p['graphicFilter'],
        p['finalFilter'],
      ];
      if (
        !isString(filter) ||
        !isString(rgbFilter) ||
        (graphic && !isString(graphicFilter)) ||
        !isString(finalFilter) ||
        !Array.isArray(outputArgs) ||
        !tags?.transfer
      ) {
        throw new Error(`video.colourplan answered something ${o.app} cannot read`);
      }
      // `carry` keeps the source's HDR tags (an ffmpeg without lut3d on FliTools' side): the apps make SDR only.
      if (p['method'] === 'carry')
        throw new Error('FliTools could only carry the HDR tags, not convert them');
      // A plan names a LUT on the machine that answered: a FliTools elsewhere is no use to this ffmpeg.
      const lut = p['lut'];
      if (isString(lut)) {
        await fs
          .access(lut)
          .catch(() =>
            Promise.reject(
              new Error(
                `the plan names a LUT file this Mac does not have (answered on ${String(p['ranOn'])})`,
              ),
            ),
          );
      }
      const hdr = p['hdr'];
      const kind: ColourDoorPlan['kind'] =
        hdr === 'hlg' || hdr === 'pq' ? hdr : p['method'] === 'lut3d' ? 'wide' : 'sdr';
      return {
        kind,
        filter,
        rgbFilter,
        ...(graphic ? { graphicFilter } : {}),
        finalFilter,
        outputArgs: outputArgs as string[],
        tags,
        by: 'flitools',
        warning: null,
        ...(recipe ? { recipe } : {}),
      } as ColourDoorPlanOf<By, G>;
    } catch (e) {
      if (recipe)
        throw new ColourRecipeError(
          `${basename(input)} has an approved colour recipe and it could not be applied: ${why(e)}. Start FliTools, or withdraw the approval in FliStudio.`,
        );
      return ownPlan(input, dir, why(e));
    }
  }

  /** The app's copy of FliTools' pixel check: the output's middle frame must be nearer the converted source than the untouched one. */
  async function localPixels(source: string, output: string, at: number): Promise<string | null> {
    const dir = await fs.mkdtemp(join(tmpdir(), `${o.by}-verify-`));
    try {
      const p = await writeColourPlan(await sourceColour(source), dir);
      const thumb = async (file: string, chain: string): Promise<Buffer> => {
        const out = join(dir, `${randomUUID()}.rgb`);
        const r = await o.ffmpeg([
          '-hide_banner',
          '-nostdin',
          '-loglevel',
          'error',
          '-y',
          '-ss',
          String(at),
          '-i',
          file,
          '-map',
          '0:v:0',
          '-frames:v',
          '1',
          '-vf',
          `${chain},${THUMB}`,
          '-f',
          'rawvideo',
          out,
        ]);
        if (r.code !== 0) throw new Error(`ffmpeg could not read a frame of ${basename(file)}`);
        return fs.readFile(out);
      };
      const [made, converted, untouched] = [
        await thumb(output, AS_BT709),
        await thumb(source, p.toRgb),
        await thumb(source, AS_BT709),
      ];
      if (diff(converted, untouched) < PIXEL_MIN_GAP) return null;
      return diff(made, converted) < diff(made, untouched)
        ? null
        : `${basename(output)}: the pixels look like the source unconverted: HDR tagged as BT.709`;
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }

  async function ownVerdict(
    source: string,
    output: string,
    ask: ColourVerifyAsk,
    reason: string,
  ): Promise<ColourDoorVerdict<By>> {
    const c = await sourceColour(source);
    const r = await verifyColourFile(o.ffprobe, c, output, ask.kind);
    const mismatches = [...r.mismatches];
    if (ask.pixels && ask.kind === 'video' && c.kind !== 'sdr') {
      try {
        const length = await o.ffprobe([
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'csv=p=0',
          output,
        ]);
        const bad = await localPixels(source, output, (Number(length.stdout.trim()) || 0) / 2);
        if (bad) mismatches.push(bad);
      } catch (e) {
        mismatches.push(`${basename(output)}: ${why(e)}`);
      }
    }
    return { ok: mismatches.length === 0, mismatches, by: o.by, warning: fallbackWarning(reason) };
  }

  async function verifyVideo(
    source: string,
    output: string,
    ask: ColourVerifyAsk,
  ): Promise<ColourDoorVerdict<By>> {
    // A file that is not there is the verdict, not a reason to doubt FliTools.
    const there = await fs.access(output).then(
      () => true,
      () => false,
    );
    if (!there)
      return {
        ok: false,
        mismatches: [`${basename(output)}: missing or unreadable`],
        by: 'flitools',
        warning: null,
      };
    try {
      const v = await call(
        'video.verify',
        {
          source,
          output,
          pixels: ask.pixels === true,
          ...(ask.plan ? { plan: { tags: ask.plan.tags } } : {}),
          ...(ask.recipe ? { recipe: ask.recipe } : {}),
        },
        ask.kind === 'still' ? planMs : checkMs,
      );
      const {
        ok,
        unknown,
        mismatches: found,
        pixels,
        gradeProven,
      } = v as {
        ok?: boolean;
        unknown?: string[];
        mismatches?: Array<{ field: string; expected: string; actual: string }>;
        pixels?: { pass: boolean; note: string };
        gradeProven?: boolean | null;
      };
      if (typeof ok !== 'boolean' || !Array.isArray(unknown) || !Array.isArray(found) || !pixels)
        throw new Error(`video.verify answered something ${o.app} cannot read`);
      if (ask.recipe && !v['recipe'])
        throw new Error('video.verify did not check against the recipe (an older FliTools?)');
      const name = basename(output);
      const mismatches = [
        ...unknown.map((f) => `${name}: ${f} is unknown`),
        ...found.map((m) => `${name}: ${m.field} is ${m.actual}, should be ${m.expected}`),
        ...(pixels.pass ? [] : [`${name}: ${pixels.note}`]),
      ];
      // FliTools does not judge the pixel format; the apps' videos are 8-bit 4:2:0 for every player.
      if (ask.kind === 'video') {
        const pixFmt = (await probe(output))?.pix_fmt;
        if (pixFmt !== 'yuv420p')
          mismatches.push(`${name}: pix_fmt is ${pixFmt ?? 'unknown'}, should be yuv420p`);
      }
      if (!ok && mismatches.length === 0) mismatches.push(`${name}: failed the check`);
      return {
        ok: mismatches.length === 0,
        mismatches,
        by: 'flitools',
        warning: null,
        ...(ask.recipe ? { gradeProven: gradeProven === true } : {}),
      };
    } catch (e) {
      // The local check knows nothing of a grade: it would pass an ungraded render.
      if (ask.recipe)
        return {
          ok: false,
          mismatches: [`${basename(output)}: the colour recipe could not be checked: ${why(e)}`],
          by: o.by,
          warning: null,
        };
      return ownVerdict(source, output, ask, why(e));
    }
  }

  async function matchedPixels(
    m: ColourMatchedFrame,
    output: string,
    workDir: string,
    plan: { tags: ColourDoorPlan['tags']; recipe?: AppliedColourRecipe },
  ): Promise<ColourDoorVerdict<By>> {
    await fs.mkdir(workDir, { recursive: true });
    const dir = await fs.mkdtemp(join(workDir, 'colour-check-'));
    try {
      const src = join(dir, 'source.mkv');
      const made = join(dir, 'output.mp4');
      const sample = async (
        from: string,
        at: number,
        chain: string,
        encode: string[],
        to: string,
      ): Promise<void> => {
        const r = await o.ffmpeg([
          '-hide_banner',
          '-nostdin',
          '-loglevel',
          'error',
          '-y',
          '-ss',
          Math.max(0, at).toFixed(4),
          '-i',
          from,
          '-map',
          '0:v:0',
          '-vf',
          `trim=end_frame=1,${chain}tpad=stop_mode=clone:stop_duration=1,fps=10`,
          ...encode,
          to,
        ]);
        if (r.code !== 0)
          throw new Error(
            `colour-check-failed: no frame of ${basename(from)} at ${at.toFixed(2)} s to compare: ${(r.stderr ?? '').trim().slice(-200)}`,
          );
      };
      await sample(m.source, m.sourceAt, `${m.geometry},`, ['-c:v', 'ffv1'], src);
      // Lossless, and the frame keeps whatever tags the render carries.
      await sample(
        output,
        m.outputAt,
        '',
        ['-c:v', 'libx264', '-qp', '0', '-preset', 'ultrafast'],
        made,
      );
      const v = await verifyVideo(src, made, {
        kind: 'video',
        plan,
        pixels: true,
        ...(plan.recipe ? { recipe: plan.recipe.path } : {}),
      });
      return {
        ...v,
        mismatches: v.mismatches.map((line) =>
          line.replace(/^output\.mp4/, `${basename(output)} at ${m.outputAt.toFixed(2)} s`),
        ),
      };
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }

  return { colourPlan, verifyVideo, matchedPixels };
}

/** Mean absolute difference of two equal-length frames. */
function diff(a: Buffer, b: Buffer): number {
  if (a.length === 0 || a.length !== b.length)
    throw new Error('the pixel check could not read a whole frame');
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs((a[i] as number) - (b[i] as number));
  return sum / a.length;
}
