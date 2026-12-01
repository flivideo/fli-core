import { z } from 'zod';
import { Refusal } from './failure-codes.js';

/**
 * The shape of a long job (door standard D9; words and types only, docs/long-jobs.md). A verb that takes longer than a
 * call should answers `{ runId }` at once; the app then offers `<family>.status` (with a wait), `<family>.cancel` and
 * `<family>.list`. Browser-safe. Nothing in core runs jobs.
 */

export const LongJobState = z.enum(['queued', 'running', 'done', 'failed', 'cancelled']);
export type LongJobState = z.infer<typeof LongJobState>;

/** The states a job never leaves. */
export const LONG_JOB_ENDED: readonly LongJobState[] = Object.freeze([
  'done',
  'failed',
  'cancelled',
]);

/** The longest one `status` call may wait before answering. */
export const LONG_JOB_MAX_WAIT_MS = 55_000;

/** A run id: short and safe to record in an event (`ids.run`). */
export const LongJobRunId = z.string().regex(/^[A-Za-z0-9_:.-]{1,80}$/);
export type LongJobRunId = z.infer<typeof LongJobRunId>;

/** What the verb that starts a job answers. */
export const LongJobStarted = z.object({ runId: LongJobRunId });
export type LongJobStarted = z.infer<typeof LongJobStarted>;

export const LongJob = z.object({
  runId: LongJobRunId,
  state: LongJobState,
  /** The verb that started it. */
  verb: z.string().optional(),
  startedAt: z.iso.datetime({ offset: true }).optional(),
  endedAt: z.iso.datetime({ offset: true }).optional(),
  /** 0 to 1, when the app can tell. */
  progress: z.number().min(0).max(1).optional(),
  /** What it is doing now, in plain words. */
  note: z.string().optional(),
  /** Present when `done`. */
  result: z.unknown().optional(),
  /** Present when `failed`. */
  error: Refusal.optional(),
});
export type LongJob = z.infer<typeof LongJob>;

/** `<family>.status`. With `waitMs`, answer when the job ends or the wait is over, whichever is first. */
export const LongJobStatusInput = z.object({
  runId: LongJobRunId,
  waitMs: z.number().int().min(0).max(LONG_JOB_MAX_WAIT_MS).optional(),
});
export type LongJobStatusInput = z.infer<typeof LongJobStatusInput>;

/** `<family>.cancel`. Cancelling an ended job is not a refusal: `cancelled` is then false. */
export const LongJobCancelInput = z.object({ runId: LongJobRunId });
export type LongJobCancelInput = z.infer<typeof LongJobCancelInput>;

export const LongJobCancelOutput = z.object({
  runId: LongJobRunId,
  /** True when this call stopped it, or asked it to stop (`state` is then still `running`). */
  cancelled: z.boolean(),
  state: LongJobState,
});
export type LongJobCancelOutput = z.infer<typeof LongJobCancelOutput>;

/** `<family>.list`: newest first. */
export const LongJobListInput = z.object({
  state: LongJobState.optional(),
  limit: z.number().int().min(1).max(500).optional(),
});
export type LongJobListInput = z.infer<typeof LongJobListInput>;

export const LongJobListOutput = z.object({ jobs: z.array(LongJob) });
export type LongJobListOutput = z.infer<typeof LongJobListOutput>;
