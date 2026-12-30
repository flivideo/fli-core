/**
 * `tool-event/1` and `owner-announce/1`, copied from Tool Trail (`shared/src/schemas/toolEvent.ts` and `announce.ts`,
 * 29 Nov 2026). The shape is Tool Trail's contract: add optional fields only; a breaking change is `/2`.
 * Added since, all optional: `kind`, `count`, `first`, `last` (v0.49.0); `ok`, `ms`, `error` (the outcome, v0.52.0); `mode`,
 * `refs` (v0.63.0). A reader that does not know them strips them.
 * `ids.user` / `ids.agent` carry the original caller of a forwarded call, `ids.trace` one chain of calls.
 */
import { z } from 'zod';

export const TOOL_EVENT_SCHEMA = 'tool-event/1';

/** Whitelisted text fields are short (spec S6, review finding 5). */
export const MAX_FIELD_CHARS = 200;

export const shortText = z.string().min(1).max(MAX_FIELD_CHARS);
export const timestamp = z.iso.datetime({ offset: true });

const seqNumber = z.int().positive();
const headNumber = z.int().nonnegative();

/** An optional field of the wrong type or size is dropped, never refused. */
const droppedIfBad = shortText.optional().catch(undefined);

export const idsSchema = z.object({
  trace: droppedIfBad,
  agent: droppedIfBad,
  user: droppedIfBad,
  run: droppedIfBad,
});

/** `read`: the verb changes nothing and the call was not refused or failed. Everything else is `change`. */
export const eventKind = z.enum(['read', 'change']);
export type EventKind = z.infer<typeof eventKind>;

/** How a call ended, in kebab (`forbidden`, `invalid-input`, `internal`): a name, never a message. */
export const outcomeError = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);

/** Whether the data a call ran on is real or a demo, as the app says of its own data. */
export const eventMode = z.enum(['real', 'demo']);
export type EventMode = z.infer<typeof eventMode>;

/** What a recorded id may look like: no spaces and no `/`, so free text or a path is never one. */
export const RECORD_ID = /^[\w.:@-]{1,120}$/;
/** What a record's kind may look like (`clip`, `render-job`). */
export const RECORD_KIND = /^[a-z][a-z0-9-]{0,39}$/;
/** The most records one event names. */
export const MAX_REFS = 20;

/** One record a call made or changed. */
export const eventRef = z.object({
  kind: z.string().regex(RECORD_KIND),
  id: z.string().regex(RECORD_ID),
});
export type EventRef = z.infer<typeof eventRef>;

/**
 * An event as it comes off the wire. Unknown keys (`result` …) are stripped.
 * `params` is NOT filtered here: only the safety filter decides what survives of it.
 */
export const wireEventSchema = z.object({
  seq: seqNumber,
  receivedAt: timestamp,
  t: timestamp,
  owner: shortText,
  tool: shortText,
  principal: droppedIfBad,
  params: z.unknown().optional(),
  ids: idsSchema.optional().catch(undefined),
  sourceId: droppedIfBad,
  /** Absent from an older emitter: treat as unknown, not as a read. */
  kind: eventKind.optional().catch(undefined),
  /** How many identical calls this one event stands for (reads, or an idempotent query's); absent means 1. */
  count: z.int().positive().optional().catch(undefined),
  /** When the first and last of those calls arrived; `t` equals `first`. */
  first: timestamp.optional().catch(undefined),
  last: timestamp.optional().catch(undefined),
  /** How the call ended: it did what was asked (`true`) or was refused or failed (`false`). Absent: not known. */
  ok: z.boolean().optional().catch(undefined),
  /** How long the call took, in whole milliseconds, from arriving to its answer. A rolled-up event keeps its first call's. */
  ms: z.int().nonnegative().max(86_400_000).optional().catch(undefined),
  /** Why `ok` is false: the failure mode, in kebab. Never a message, so it can hold no content. */
  error: outcomeError.optional().catch(undefined),
  /** Real data or a demo. Absent: not said. */
  mode: eventMode.optional().catch(undefined),
  /** The records the call made or changed. */
  refs: z.array(eventRef).max(MAX_REFS).optional().catch(undefined),
});

export type WireEvent = z.infer<typeof wireEventSchema>;

/** The body of `POST /events`: the service adds `seq`, `receivedAt` and `sourceId`. */
export const publishEventSchema = wireEventSchema.omit({
  seq: true,
  receivedAt: true,
  sourceId: true,
});

export type PublishEvent = z.infer<typeof publishEventSchema>;

/** `GET /events?after=N`. Each event is parsed one at a time, so one bad one cannot sink a page. */
export const wirePageSchema = z.object({
  schema: z.literal(TOOL_EVENT_SCHEMA),
  events: z.array(z.unknown()),
  head: headNumber,
});

/** `GET /head`. `upSince` is when the service last started; without it an outage stays "not observed". */
export const headSchema = z.object({
  head: headNumber,
  sourceId: shortText,
  upSince: timestamp.optional().catch(undefined),
});

export type Head = z.infer<typeof headSchema>;

/** `GET /seq-at?t=`: the last seq received strictly before t; 0 if none. */
export const seqAtSchema = z.object({ seq: headNumber });

/** The seq an adapter may carry outside the seal when the message has no usable number (gate finding 2). */
export const NO_SEQ = -1;

/**
 * The only value read from a message before it is sealed: a positive whole number, or `NO_SEQ`. Never text, so
 * nothing from the wire can ride into a log line through it.
 */
export function seqOf(raw: unknown): number {
  const parsed = z.object({ seq: seqNumber }).safeParse(raw);

  return parsed.success ? parsed.data.seq : NO_SEQ;
}

export type ParsedWireEvent =
  { ok: true; event: WireEvent } | { ok: false; seq: number; field: string };

/** Parse one wire message. A refusal names the seq and a whitelisted field, never a value or an unknown key. */
export function parseWireEvent(raw: unknown): ParsedWireEvent {
  const parsed = wireEventSchema.safeParse(raw);

  if (parsed.success) {
    return { ok: true, event: parsed.data };
  }

  // The schema is not strict, so every path starts with one of its own keys.
  return {
    ok: false,
    seq: seqOf(raw),
    field: String(parsed.error.issues[0]?.path[0] ?? 'message'),
  };
}

/** An event as an app sends it, under core's own naming. The same schema as `publishEventSchema`. */
export const ToolEvent = publishEventSchema;
export type ToolEvent = PublishEvent;

/** The ids an event may carry. */
export const ToolEventIds = idsSchema;
export type ToolEventIds = z.infer<typeof idsSchema>;

// ── owner-announce/1 ─────────────────────────────────────────────────────────────────────────────────────────────────

export const OWNER_ANNOUNCE_SCHEMA = 'owner-announce/1';

/** Owner ids name files under `data/owners/`, so they are restricted to safe characters. */
export const ownerId = z.string().regex(/^[a-z0-9][a-z0-9._-]{0,63}$/);

/** Scheme only. Which hosts are allowed is a rule of the registry (spec §5a). */
export const httpUrl = z.url({ protocol: /^https?$/ });

export const ownerAnnounceSchema = z.object({
  schema: z.literal(OWNER_ANNOUNCE_SCHEMA),
  id: ownerId,
  name: shortText,
  parent: ownerId.optional(),
  manifest: z.strictObject({ url: httpUrl }),
  healthUrl: httpUrl.optional(),
});

export type OwnerAnnounce = z.infer<typeof ownerAnnounceSchema>;
export const OwnerAnnounce = ownerAnnounceSchema;
