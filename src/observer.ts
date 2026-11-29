import { ToolEvent, ownerId, type ToolEventIds } from './event-schema.js';
import { indexManifest, type ObserverManifest, type SafeCheck } from './manifest-index.js';
import { sharedPublisher, type Publisher } from './publisher.js';
import { newTraceId } from './wire.js';

/**
 * The one shared emitter (David, 29 Nov 2026: every call is recorded, reads, polls and refusals included). An app
 * calls `observer.called` first in its seam, before it parses or fences the input, and from each door refusal that
 * happens before the seam. It records what was called, when and by whom; never a result.
 */

/** The longest a recorded value may be, as JSON. */
export const MAX_PARAM_JSON_CHARS = 2000;
const MAX_PRINCIPAL_CHARS = 200;

export interface ObserverOptions {
  /** The app's id in Tool Trail (`flicut`), or, per verb, the owner of it (a FliStudio extension's key). */
  owner: string | ((tool: string) => string);
  manifest: ObserverManifest;
  /** Where events go. Default: the process's shared publisher, to this Mac's event service. */
  publish?: (event: ToolEvent) => void;
  /** Old name → the manifest's name, for an app that still answers old names. */
  aliases?: Readonly<Record<string, string>>;
  now?: () => Date;
}

export type CallObserver = {
  /**
   * Record one call as it arrives. Synchronous; never throws, never waits. A name that is not in the manifest is not
   * published. Returns the call's ids (a trace id made here when none was given), for `callHeaders` when forwarding.
   */
  called(
    name: string,
    input: unknown,
    principal: string,
    ids?: ToolEventIds,
  ): ToolEventIds & { trace: string };
  /** Before a short-lived process exits: send what the shared publisher holds (≤ 500 ms). */
  flush(ms?: number): Promise<boolean>;
};

/** Ids only: a one-line string, a number or a boolean, or a list of those. Never an object. */
function isScalar(value: unknown): boolean {
  if (typeof value === 'string') return !/[\r\n]/.test(value);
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

const RUN_PARAMS = ['runId', 'run', 'jobId'] as const;

/** Throws on a bad owner id or manifest, at start-up; `called` itself never throws. */
export function createObserver(options: ObserverOptions): CallObserver {
  const { owner, aliases = {}, now = () => new Date() } = options;
  if (typeof owner === 'string') ownerId.parse(owner);
  const index = indexManifest(options.manifest);
  let publisher: Publisher | null = null;
  const publish =
    options.publish ??
    ((event: ToolEvent) => {
      publisher ??= sharedPublisher();
      publisher.publish(event);
    });

  return {
    called(name, input, principal, ids) {
      let out: ToolEventIds & { trace: string } = { trace: '' };
      try {
        out = { ...ids, trace: ids?.trace || newTraceId() };
        const tool = Object.prototype.hasOwnProperty.call(aliases, name)
          ? (aliases[name] as string)
          : name;
        const safe = index.get(tool);
        if (!safe) return out;
        const params = safeParams(input, safe);
        const run =
          out.run ??
          RUN_PARAMS.map((p) => params?.[p]).find((v): v is string => typeof v === 'string');
        if (run !== undefined) out.run = run;
        const event = ToolEvent.parse({
          owner: typeof owner === 'string' ? owner : ownerId.parse(owner(tool)),
          tool,
          t: now().toISOString(),
          ...(typeof principal === 'string' && principal !== ''
            ? { principal: principal.slice(0, MAX_PRINCIPAL_CHARS) }
            : {}),
          ...(params ? { params } : {}),
          ids: out,
        });
        // A publisher that returns a rejected promise must not become an unhandled rejection.
        const sent: unknown = publish(event);
        if (sent instanceof Promise) sent.catch(() => {});
      } catch {
        /* recording never costs a call */
      }
      return out;
    },
    flush: (ms) => (publisher ? publisher.flush(ms) : Promise.resolve(true)),
  };
}
