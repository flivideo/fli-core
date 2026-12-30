import { PrincipalName, principalKind } from './capability.js';
import type { ToolEventIds } from './event-schema.js';

/**
 * The headers that travel with a forwarded call, so the person behind it and the job it belongs to are seen at both ends
 * (browser-safe). Each is the caller's own claim, like `x-fli-principal`; none is a permission.
 */

/** One id for a whole chain of calls. */
export const TRACE_HEADER = 'x-fli-trace';
/** The original caller's principal name, when the call was forwarded by another app. */
export const ON_BEHALF_HEADER = 'x-fli-on-behalf-of';

/**
 * One number for a whole job (a flow run, one message, one demo). Whoever starts the job makes it; a call with none has
 * none, and nobody invents one.
 */
export const RUN_HEADER = 'x-fli-run';

/** What a trace id may look like. */
export const TRACE_ID = /^[\w.:@-]{1,200}$/;

/** What a run number may look like, in `x-fli-run` and in `ids.run`. */
export const RUN_ID = /^[A-Za-z0-9_:.-]{1,80}$/;

/** Node's request headers, a fetch `Headers`, or a plain object. */
export type WireHeaders =
  | Readonly<Record<string, string | readonly string[] | undefined>>
  | { get(name: string): string | null };

/** One header's value by its lower-case name, whatever form the headers are in. */
export function headerOf(headers: WireHeaders, name: string): string | undefined {
  const get = (headers as { get?: unknown }).get;
  if (typeof get === 'function') {
    return (headers as { get(n: string): string | null }).get(name) ?? undefined;
  }
  const record = headers as Record<string, string | readonly string[] | undefined>;
  const found =
    record[name] ?? Object.entries(record).find(([key]) => key.toLowerCase() === name)?.[1];
  return typeof found === 'string' ? found : found?.[0];
}

/** A new trace id. */
export const newTraceId = (): string => globalThis.crypto.randomUUID();

/** The original caller as event ids: a person in `user`, an agent or the CLI in `agent`. */
export function idsOfCaller(principal: string): Pick<ToolEventIds, 'user' | 'agent'> {
  if (principal.length > 200 || !PrincipalName.safeParse(principal).success) return {};
  return principalKind(principal) === 'human' ? { user: principal } : { agent: principal };
}

/**
 * What a door reads from a request: the trace id (a new one when none or a bad one was sent, and then `traceMade` says
 * so), the original caller, and the run number when a good one was sent.
 *
 * For one call, give the observer `sentCallIds` instead. A JSON-RPC batch of more than one call passes this on whole:
 * the trace made here is what ties its calls together.
 */
export function readCallIds(
  headers: WireHeaders,
): ToolEventIds & { trace: string; traceMade?: true } {
  const trace = headerOf(headers, TRACE_HEADER);
  const behalf = headerOf(headers, ON_BEHALF_HEADER);
  const run = headerOf(headers, RUN_HEADER);
  const sent = trace !== undefined && TRACE_ID.test(trace);
  return {
    trace: sent ? trace : newTraceId(),
    ...(sent ? {} : { traceMade: true as const }),
    ...(behalf === undefined ? {} : idsOfCaller(behalf)),
    ...(run !== undefined && RUN_ID.test(run) ? { run } : {}),
  };
}

/**
 * `readCallIds` with only what the caller sent: a trace made at the door is left out, so identical polls with no trace
 * roll up into one event (the observer makes each event's trace itself). Pass the result to `observer.timed`.
 */
export function sentCallIds(headers: WireHeaders): ToolEventIds {
  const { trace, traceMade, ...rest } = readCallIds(headers);
  return traceMade ? rest : { trace, ...rest };
}

/**
 * The headers to send when forwarding a call to another app. `ids` is what `observer.called` returned for the call
 * being served; `principal` is who made it. An original caller already in `ids` wins, so it survives a longer chain,
 * and the run number in `ids` goes on with the trace.
 */
export function callHeaders(ids: ToolEventIds = {}, principal?: string): Record<string, string> {
  const original = ids.user ?? ids.agent ?? principal;
  const known = original === undefined ? {} : idsOfCaller(original);
  const behalf = known.user ?? known.agent;
  return {
    [TRACE_HEADER]: ids.trace !== undefined && TRACE_ID.test(ids.trace) ? ids.trace : newTraceId(),
    ...(behalf === undefined ? {} : { [ON_BEHALF_HEADER]: behalf }),
    ...(ids.run !== undefined && RUN_ID.test(ids.run) ? { [RUN_HEADER]: ids.run } : {}),
  };
}
