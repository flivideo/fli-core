import { PrincipalName } from './capability.js';
import {
  MAX_FIELD_CHARS,
  RECORD_ID,
  ToolEvent,
  eventMode,
  outcomeError,
  ownerId,
  type EventMode,
  type ToolEventIds,
} from './event-schema.js';
import { kebabFailureMode } from './refusal.js';
import { refsOf, resultOfAnswer } from './log-ref.js';
import {
  indexAliases,
  indexManifest,
  indexTraits,
  type ObserverManifest,
  type SafeCheck,
} from './manifest-index.js';
import { createOpenCalls } from './open-calls.js';
import { sharedPublisher, type Publisher } from './publisher.js';
import { ROLL_UP_MS, createRollUp } from './rollup.js';
import { RUN_ID, TRACE_ID, newTraceId } from './wire.js';

/**
 * The one shared emitter (David, 29 Nov 2026: every call is recorded, reads, polls and refusals included). An app
 * runs each call inside `observer.timed` in its seam, and calls `observer.refused` from each door refusal that happens
 * before the seam. It records what was called, when, by whom and how it ended; of a result, only the ids the manifest
 * marks (`logRef`).
 *
 * Each event says whether it is a `read` or a `change`. Identical reads, and identical calls to idempotent queries
 * that only write a cache, are rolled up (`rollup.ts`); other changes, tasks, refusals and failures are sent one by
 * one, at once.
 */

/** The longest a recorded value may be, as JSON (a list); each string in it must also look like an id. */
export const MAX_PARAM_JSON_CHARS = 2000;
/** Recorded in place of anything that is not a principal name: the claim itself is free text and is never kept. */
const UNNAMED_PRINCIPAL = 'agent:anonymous';

export interface ObserverOptions {
  /** The app's id in Tool Trail (`flicut`), or, per verb, the owner of it (a FliStudio extension's key). */
  owner: string | ((tool: string) => string);
  manifest: ObserverManifest;
  /** Where events go. Default: the process's shared publisher, to this Mac's event service. */
  publish?: (event: ToolEvent) => void;
  /**
   * Old name → the manifest's name, for an app that still answers old names. Aliases the manifest itself lists
   * (`aliases` / `x-aliases`) need no entry here; an entry here wins.
   */
  aliases?: Readonly<Record<string, string>>;
  now?: () => Date;
  /**
   * Whether the app's data is `real` or `demo`, fixed or asked per call. It is read when the event is written. Any other
   * answer, or a throw, leaves the event without it.
   */
  mode?: EventMode | ((tool: string, input: unknown) => unknown);
  /** How long identical calls that may roll up are collected into one event. Default 60 s; `0` sends every call at once. */
  rollUpMs?: number;
}

/** How a call ended. `error` is a failure mode in kebab (`forbidden`), only read when `ok` is false. */
export type CallOutcome = {
  ok: boolean;
  error?: string;
  /**
   * What the marked record ids (`logRef`) are read from, when that is not the answer itself or the `value` of its
   * `{ ok: true, value }`. Nothing else of it is kept.
   */
  result?: unknown;
  /** Leave no event: the app silences this call (a repeat in an outage, an entry it could not build). */
  drop?: boolean;
};

export type CallObserver = {
  /**
   * Record one call as it arrives. Synchronous; never throws, never waits. A name that is not in the manifest is not
   * published. Returns the call's ids (a trace id made here when none was given), for `callHeaders` when forwarding;
   * a run number is in them only when the caller's ids held one, never one read from an input.
   */
  called(
    name: string,
    input: unknown,
    principal: string,
    ids?: ToolEventIds,
  ): ToolEventIds & { trace: string };
  /**
   * Run a call and record it with how it ended and how long it took (`ok`, `ms`, `error`), after it has answered.
   * `run` gets the call's ids (for `callHeaders` when forwarding). `judge` reads the answer: return
   * `{ ok: false, error: 'forbidden' }` for a refusal the app returns rather than throws; with no `judge`, any answer
   * is ok, and `{ drop: true }` leaves no event. A throw is recorded `ok: false, error: 'internal'` and rethrown. A
   * failed call is a `change`, sent at once. A call still open at a stop (`flushEvents`, or a signal under
   * `installFlushOnExit` when the app has no handler of its own) is recorded `ok: false, error: 'unanswered'` then, and
   * not again. `input` is read when the
   * event is written, so an app may fill or clear it until then. Recording never costs the call: its answer, or its
   * throw, is the caller's own.
   */
  timed<T>(
    name: string,
    input: unknown,
    principal: string,
    ids: ToolEventIds | undefined,
    run: (ids: ToolEventIds & { trace: string }) => T | Promise<T>,
    judge?: (answer: T) => CallOutcome,
  ): Promise<T>;
  /**
   * Record a call a door refused before the seam: `called`, but never a read, so it is sent at once and on its own.
   * `failureMode` is why the door refused, when it was not the caller (`invalid-input`); left out, `forbidden`.
   */
  refused(
    name: string,
    input: unknown,
    principal: string,
    ids?: ToolEventIds,
    failureMode?: string,
  ): ToolEventIds & { trace: string };
  /**
   * A call recorded with `called` was then refused or failed. Pass the very object `called` returned. A call still
   * waiting in its window is taken out and sent alone as a `change`. A change that was never held was already sent, so
   * nothing happens. A held call whose window has closed is sent again, alone (it is also in that window's count).
   * Never throws.
   */
  failed(ids: ToolEventIds): void;
  /**
   * Send the calls this observer holds, then what the shared publisher holds (≤ 500 ms). Safe at any time: a call still
   * open stays open. Before a process exits, call `flushEvents()`, which also writes the open calls.
   */
  flush(ms?: number): Promise<boolean>;
};

/** Ids only: an id-shaped string, a number or a boolean, or a list of those. Never an object. */
function isScalar(value: unknown): boolean {
  if (typeof value === 'string') return RECORD_ID.test(value);
  return typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value));
}

const recordable = (value: unknown): boolean =>
  Array.isArray(value) ? value.every(isScalar) : isScalar(value);

function safeParams(
  input: unknown,
  safe: ReadonlyMap<string, SafeCheck>,
): Record<string, unknown> | undefined {
  if (safe.size === 0 || typeof input !== 'object' || input === null || Array.isArray(input)) {
    return undefined;
  }
  const params: Record<string, unknown> = {};
  for (const [name, check] of safe) {
    try {
      if (!Object.prototype.hasOwnProperty.call(input, name)) continue;
      const value = (input as Record<string, unknown>)[name];
      if (!recordable(value)) continue;
      if (JSON.stringify(value).length > MAX_PARAM_JSON_CHARS) continue;
      if (check(value)) params[name] = value;
    } catch {
      /* a value that cannot be read is not recorded; the call still is */
    }
  }
  return Object.keys(params).length > 0 ? params : undefined;
}

function isDryRun(input: unknown): boolean {
  try {
    return (input as { dryRun?: unknown } | null | undefined)?.dryRun === true;
  } catch {
    return false;
  }
}

const RUN_PARAMS = ['runId', 'run', 'jobId', 'job'] as const;

const isRunId = (value: unknown): value is string =>
  typeof value === 'string' && RUN_ID.test(value);

const isPrincipalName = (claim: unknown): claim is string =>
  typeof claim === 'string' &&
  claim.length <= MAX_FIELD_CHARS &&
  PrincipalName.safeParse(claim).success;

/** The ids to record: each is kept only in its own shape (a bad one is dropped), and there is always a trace id. */
function checkedIds(ids: ToolEventIds | undefined): ToolEventIds & { trace: string } {
  const { trace, user, agent, run } = ids ?? {};
  return {
    trace: typeof trace === 'string' && TRACE_ID.test(trace) ? trace : newTraceId(),
    ...(isPrincipalName(user) ? { user } : {}),
    ...(isPrincipalName(agent) ? { agent } : {}),
    ...(isRunId(run) ? { run } : {}),
  };
}

/** Throws on a bad owner id or manifest, at start-up; `called` itself never throws. */
export function createObserver(options: ObserverOptions): CallObserver {
  const { owner, now = () => new Date() } = options;
  if (typeof owner === 'string') ownerId.parse(owner);
  const index = indexManifest(options.manifest);
  const traits = indexTraits(options.manifest);
  const aliases = { ...indexAliases(options.manifest), ...options.aliases };
  const rollUpMs = options.rollUpMs ?? ROLL_UP_MS;
  let publisher: Publisher | null = null;
  const publish =
    options.publish ??
    ((event: ToolEvent) => {
      publisher ??= sharedPublisher();
      publisher.publish(event);
    });

  const send = (event: ToolEvent): void => {
    try {
      // A publisher that returns a rejected promise must not become an unhandled rejection.
      const sent: unknown = publish(event);
      if (sent instanceof Promise) sent.catch(() => {});
    } catch {
      /* recording never costs a call */
    }
  };
  const rollUp = createRollUp(rollUpMs, send);
  const openCalls = createOpenCalls();
  const modeOf = (tool: string, input: unknown): EventMode | undefined => {
    try {
      const said = typeof options.mode === 'function' ? options.mode(tool, input) : options.mode;
      return eventMode.safeParse(said).data;
    } catch {
      return undefined;
    }
  };
  /** For each read, and each call held: how to take it out, by the ids object its caller was given. */
  const held = new WeakMap<ToolEventIds, () => ToolEvent>();

  const record = (
    name: string,
    input: unknown,
    principal: string,
    ids: ToolEventIds | undefined,
    refused: boolean,
    outcome?: CallOutcome & { ms?: number },
    /** The trace made before the call ran (`timed`): it is not one the caller passed in, so it does not split roll-ups. */
    made?: string,
  ): ToolEventIds & { trace: string } => {
    let out: ToolEventIds & { trace: string } = { trace: '' };
    try {
      out = checkedIds(ids);
      if (made !== undefined) out.trace = made;
      const tool = Object.prototype.hasOwnProperty.call(aliases, name)
        ? (aliases[name] as string)
        : name;
      const safe = index.get(tool);
      const verb = traits.get(tool);
      if (!safe || !verb) return out;
      const params = safeParams(input, safe);
      // A job id read from an input names this app's own job: it is on the event, but not in the ids handed back, which
      // `callHeaders` would send on as the run number.
      const run = out.run ?? RUN_PARAMS.map((p) => params?.[p]).find(isRunId);
      const accepted = !refused && outcome?.ok !== false && !verb.refuses(principal);
      const read = accepted && verb.read;
      const at = now();
      const mode = modeOf(tool, input);
      // Only a call that did what was asked made or changed anything; a dry run changed nothing.
      const refs =
        accepted && verb.refs.length > 0 && outcome && !isDryRun(input)
          ? refsOf(outcome.result, verb.refs)
          : [];
      const event = ToolEvent.parse({
        owner: typeof owner === 'string' ? owner : ownerId.parse(owner(tool)),
        tool,
        t: at.toISOString(),
        principal: isPrincipalName(principal) ? principal : UNNAMED_PRINCIPAL,
        ...(params ? { params } : {}),
        // A copy: what the caller does with its ids later does not change a held event.
        ids: { ...out, ...(run === undefined ? {} : { run }) },
        kind: read ? 'read' : 'change',
        ...(mode ? { mode } : {}),
        ...(refs.length > 0 ? { refs } : {}),
        ...(outcome
          ? {
              ok: outcome.ok,
              ...(outcome.ms === undefined ? {} : { ms: Math.max(0, Math.round(outcome.ms)) }),
              ...(!outcome.ok && outcomeError.safeParse(outcome.error).success
                ? { error: outcome.error }
                : {}),
            }
          : {}),
      });
      if (!accepted || !verb.rollsUp || rollUpMs <= 0) {
        if (read) held.set(out, () => event);
        send(event);
        return out;
      }
      // Everything that makes two calls the same call. A trace id the caller passed in names a chain of calls, so two
      // chains stay two events; one made here is new each time, so it is not part of the key.
      const inbound = out.trace === ids?.trace ? out.trace : null;
      const key = JSON.stringify([
        event.owner,
        event.tool,
        event.principal,
        event.params ?? null,
        out.user ?? null,
        out.agent ?? null,
        run ?? null,
        event.mode ?? null,
        event.refs ?? null,
        inbound,
      ]);
      held.set(out, rollUp.add(key, event, at.getTime()));
    } catch {
      /* recording never costs a call */
    }
    return out;
  };

  return {
    called: (name, input, principal, ids) => record(name, input, principal, ids, false),
    // A refusal never ran, so it has no duration: `ok: false`, why, and no `ms`.
    refused: (name, input, principal, ids, failureMode = 'forbidden') =>
      record(name, input, principal, ids, true, {
        ok: false,
        error: kebabFailureMode(String(failureMode)),
      }),
    async timed(name, input, principal, ids, run, judge) {
      const mine = checkedIds(ids);
      const started = performance.now();
      const write = (outcome: CallOutcome, result?: unknown): void => {
        const ms = performance.now() - started;
        record(name, input, principal, ids, false, { ...outcome, result, ms }, mine.trace);
      };
      const close = openCalls.start(write);
      let answer: Awaited<ReturnType<typeof run>>;
      try {
        answer = await run(mine);
      } catch (error) {
        if (close()) write({ ok: false, error: 'internal' });
        throw error;
      }
      // Already written by a stop: never a second event.
      if (!close()) return answer;
      let outcome: CallOutcome = { ok: true };
      try {
        outcome = (judge ? judge(answer) : outcome) ?? outcome;
      } catch {
        /* a judge that fails leaves the call ok: recording never costs a call */
      }
      let result: unknown;
      try {
        if (outcome.drop === true) return answer;
        result = outcome.result === undefined ? resultOfAnswer(answer) : outcome.result;
      } catch {
        /* an answer that cannot be read names no record */
      }
      write(outcome, result);
      return answer;
    },
    failed(ids) {
      try {
        const take = held.get(ids);
        if (!take) return;
        held.delete(ids);
        send({ ...take(), kind: 'change' });
      } catch {
        /* recording never costs a call */
      }
    },
    flush(ms) {
      rollUp.flush();
      return publisher ? publisher.flush(ms) : Promise.resolve(true);
    },
  };
}
