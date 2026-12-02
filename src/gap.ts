import { z } from 'zod';
import { PrincipalName } from './capability.js';
import { MAX_FIELD_CHARS, ownerId } from './event-schema.js';
import { TRACE_ID } from './wire.js';

/**
 * The gap rule as code. A missing tool, a refusal the job cannot get past, or an answer that was wrong is a legitimate
 * gap, never a reason to improvise: the job stops and one `gap-record/1` says what, why and what would fix it. A
 * person decides where it goes (an app's backlog, a card); this module only makes the record and keeps it safe.
 * Browser-safe. The file helper, `appendGap`, is Node only and lives in `gap-file.ts` (`@flivideo/core/mcp`).
 *
 * What a record holds: ids, plus three short sentences (`what`, `why`, `fix`; `missing` is a fourth for a missing
 * tool) that must never copy an input or result. Ids are checked: a value that is not id-shaped is refused, not
 * trimmed. The sentences are free text, so the one who writes them is the safeguard: an adapter writes fixed strings;
 * an agent filing through `gap_record` is told not to quote anything.
 */

export const GAP_RECORD_SCHEMA = 'gap-record/1';

/**
 * `refused`: a verb refused the job (`forbidden`, person-only, a rule). `no-tool`: the job needs a verb or tool that
 * does not exist. `said-wrong`: a verb or the skill answered, and the answer was wrong.
 */
export const GapKind = z.enum(['refused', 'no-tool', 'said-wrong']);
export type GapKind = z.infer<typeof GapKind>;

/** What a recorded id may look like (the observer's rule): no spaces, no `/`. */
const ID_VALUE = /^[\w.:@-]{1,120}$/;
/** A verb name (`cut.set`) or a kebab capability name for something that is missing. */
const NAME = /^[A-Za-z][\w.:-]{0,119}$/;
const NO_CONTROL = /^[^\p{Cc}]*$/u;

/** One short plain sentence, a person's words about the gap, never a copy of an input or result. */
const sentence = z.string().trim().min(1).max(MAX_FIELD_CHARS).regex(NO_CONTROL);

export const GapRecord = z.strictObject({
  schema: z.literal(GAP_RECORD_SCHEMA),
  at: z.iso.datetime({ offset: true }),
  /** The app that owns the gap: its id in Tool Trail (`flicut`). */
  app: ownerId,
  kind: GapKind,
  /** The verb that refused or answered wrongly; for `no-tool`, the closest verb, if any. */
  verb: z.string().regex(NAME).optional(),
  /** `no-tool`: the capability the job needed, in a few words (`list takes by project`). */
  missing: sentence.optional(),
  /** The refusal, in kebab (`forbidden`, `invalid-input`), when there was one. */
  failureMode: z
    .string()
    .regex(/^[a-z][a-z0-9-]{0,63}$/)
    .optional(),
  /** What the job tried to do. */
  what: sentence,
  /** Why it could not. */
  why: sentence,
  /** The proposed fix. */
  fix: sentence,
  /** Who was calling (`agent:mcp`). */
  principal: z.string().max(MAX_FIELD_CHARS).pipe(PrincipalName),
  /** The call's trace id, so the gap joins the events of the same job. */
  trace: z.string().regex(TRACE_ID),
  /** Ids the job was working on (`{ project: 'a01-xmen' }`): id-shaped values only. */
  ids: z.record(z.string().regex(/^[A-Za-z][\w-]{0,39}$/), z.string().regex(ID_VALUE)).optional(),
});
export type GapRecord = z.infer<typeof GapRecord>;

/** The one tool an adapter serves for an agent to file a gap itself (`createMcpServer({ gaps })`). */
export const GAP_TOOL_NAME = 'gap_record';

/**
 * What an agent gives `gap_record`: the same fields as a record, less what the adapter knows (`app`, `principal`,
 * `trace`, `at`, the refusal). Only `no-tool` and `said-wrong`: a refusal is recorded by the adapter itself.
 */
export const GapReport = z.strictObject({
  kind: z.enum(['no-tool', 'said-wrong']).optional(),
  verb: GapRecord.shape.verb,
  missing: GapRecord.shape.missing,
  what: GapRecord.shape.what,
  why: GapRecord.shape.why,
  fix: GapRecord.shape.fix,
  ids: GapRecord.shape.ids,
});
export type GapReport = z.infer<typeof GapReport>;

/** What a caller gives; `schema` and `at` are filled in. */
export type GapInput = Omit<z.input<typeof GapRecord>, 'schema' | 'at'> & { at?: string };

/** A record from what the caller knows. Throws a zod error naming the field when a part is wrong. */
export function newGap(input: GapInput, now: () => Date = () => new Date()): GapRecord {
  const { at, ...rest } = input;
  return GapRecord.parse({ schema: GAP_RECORD_SCHEMA, at: at ?? now().toISOString(), ...rest });
}

/** Where a gap record goes: a file, a backlog, a card. A sink never throws into the job. */
export type GapSink = (record: GapRecord) => void;

/**
 * Make a record and hand it to the sink; never throws (a gap that cannot be recorded must not cost the answer).
 * Returns the record, or null when it was not valid or the sink failed.
 */
export function fileGap(sink: GapSink, input: GapInput): GapRecord | null {
  try {
    const record = newGap(input);
    sink(record);
    return record;
  } catch {
    return null;
  }
}

/**
 * The words an agent is told when a call is refused or there is no tool for the job: record a gap and stop. One text
 * for both, so the MCP answer and the served skill never differ.
 */
export const GAP_STOP = 'stop this job and tell the user; do not work around it';
/** The start of the line that says a record was filed, for a test to look for. */
export const GAP_FILED_START = 'a gap record was filed';
export const GAP_FILED = (trace: string): string =>
  `${GAP_FILED_START} (trace ${trace}): ${GAP_STOP}`;
export const GAP_NOT_FILED = `no gap record could be filed here: ${GAP_STOP}, and say what was refused or missing, why, and what would fix it so the user can file it`;
