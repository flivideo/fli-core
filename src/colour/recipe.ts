/**
 * The colour recipe, schema version 1: what to do to one source's colour, why, and whether a person has said yes.
 * Pure; browser-safe.
 */
import { z } from 'zod';

export const ColourXy = z.tuple([z.number().min(0.15).max(0.55), z.number().min(0.15).max(0.55)]);

export const WhiteBalance = z.strictObject({
  method: z.enum(['bradford', 'von-kries']),
  /** CIE xy of the light as the source shows it; the correction turns it into D65. */
  sourceWhite: ColourXy,
});
export type WhiteBalance = z.infer<typeof WhiteBalance>;

export const TechnicalGrade = z.strictObject({
  /** A gain of 2^stops on linear light, before the tone map. */
  exposureStops: z.number().min(-1).max(1),
  whiteBalance: WhiteBalance.nullable(),
});
export type TechnicalGrade = z.infer<typeof TechnicalGrade>;

export const IDENTITY_GRADE: TechnicalGrade = { exposureStops: 0, whiteBalance: null };

export const ColourProfile = z.enum(['sdr', 'wide', 'hlg', 'pq']);
export type ColourProfile = z.infer<typeof ColourProfile>;

/** One measured state of the loop: the grade that was applied and how it measured. */
export const ColourRound = z.strictObject({
  round: z.number().int().min(0),
  technical: TechnicalGrade,
  worstDeltaE: z.number().nullable(),
  /** Ids of the items that passed. */
  passing: z.array(z.string()),
  verdict: z.enum(['pass', 'fail', 'not-measured']),
});
export type ColourRound = z.infer<typeof ColourRound>;

export const ColourDecision = z.enum(['continue', 'pass', 'needs-person']);
export type ColourDecision = z.infer<typeof ColourDecision>;

export const ColourApproval = z.strictObject({
  by: z.string().min(1),
  at: z.string().min(1),
  /** The contact sheet the person said yes to. */
  sheet: z.string().min(1),
});
export type ColourApproval = z.infer<typeof ColourApproval>;

export const ColourRecipe = z
  .strictObject({
    version: z.literal(1),
    /** The source the recipe was made on (absolute path). */
    source: z.string().min(1),
    /** The source's kind of signal. A recipe is refused on a source of another kind. */
    profile: ColourProfile,
    /** Path of the measure report used as the reference, or null. */
    reference: z.string().nullable(),
    technical: TechnicalGrade,
    /** Reserved for session matching (a later phase): must be null in version 1 as built. */
    match: z.null(),
    /** Reserved for a house look (a later phase): must be null in version 1 as built. */
    look: z.null(),
    /** Only a person sets `approved`, and then `approval` says who, when and on which sheet. */
    status: z.enum(['proposed', 'approved']),
    approval: ColourApproval.optional(),
    /** The loop's last answer for this recipe, and why. */
    decision: ColourDecision.optional(),
    reason: z.string().optional(),
    rounds: z.array(ColourRound),
  })
  .refine((r) => (r.status === 'approved') === (r.approval !== undefined), {
    message: 'status approved needs approval {by, at, sheet}; a proposed recipe has none',
  });
export type ColourRecipe = z.infer<typeof ColourRecipe>;

/** A grade that changes nothing: the converter must then be exactly the one without a recipe. */
export function isIdentityGrade(technical: TechnicalGrade): boolean {
  const wb = technical.whiteBalance;
  const neutral =
    !wb ||
    (Math.abs(wb.sourceWhite[0] - 0.3127) < 1e-6 && Math.abs(wb.sourceWhite[1] - 0.329) < 1e-6);
  return Math.abs(technical.exposureStops) < 1e-6 && neutral;
}
