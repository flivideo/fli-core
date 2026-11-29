import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ToolEvent } from './event-schema.js';
import { inputFields } from './log-safe.js';
import { indexManifest, type ObserverManifest } from './manifest-index.js';
import { createPublisher } from './publisher.js';

/**
 * The test kit each app runs in its own suite (`@flivideo/core/testing`), against its REAL seam. It needs no event
 * service and no test framework: a failed check throws with what is wrong.
 *
 * Stub the app's handlers (or use a throwaway home) as well: the default principal is refused by core's fence before
 * any handler, but only a seam that fences can promise that.
 */

/** A principal every fence refuses, so no handler runs. */
export const PROBE_PRINCIPAL = 'probe!';

export type EventRecorder = {
  /** Give this to the app's observer as `publish`. */
  publish: (event: ToolEvent) => void;
  events: ToolEvent[];
};

export function createRecorder(): EventRecorder {
  const events: ToolEvent[] = [];
  return { events, publish: (event) => void events.push(event) };
}

/** One call through the app's seam. What it returns or throws is ignored: refused and failed calls count too. */
export type SeamCall = (name: string, input: Record<string, unknown>, principal: string) => unknown;

export interface KitOptions {
  manifest: ObserverManifest;
  recorder: EventRecorder;
  callThroughSeam: SeamCall;
  principal?: string;
  /** How long to wait for one call before moving on (its event must be there already). Default 2 s. */
  timeoutMs?: number;
}

export type KitReport = { verbs: number; events: number };

/** Run one call to its end, or give up waiting. Resolves to whether it threw or rejected. */
async function settle(call: () => unknown, timeoutMs: number): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      Promise.resolve(call()),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      }),
    ]);
    return false;
  } catch {
    return true;
  } finally {
    clearTimeout(timer);
  }
}

const listed = (problems: string[]): string =>
  problems.slice(0, 20).join('\n') +
  (problems.length > 20 ? `\n… and ${problems.length - 20} more` : '');

const KEYS = new Set(Object.keys(ToolEvent.shape));

/** Call every verb in the manifest: each must publish exactly one valid event naming it. */
export async function assertEveryVerbEmits(options: KitOptions): Promise<KitReport> {
  const { recorder, callThroughSeam, principal = PROBE_PRINCIPAL, timeoutMs = 2000 } = options;
  const names = [...indexManifest(options.manifest).keys()];
  if (names.length === 0) throw new Error('assertEveryVerbEmits: the manifest has no verbs');
  const problems: string[] = [];
  for (const name of names) {
    const before = recorder.events.length;
    await settle(() => callThroughSeam(name, {}, principal), timeoutMs);
    const mine = recorder.events.slice(before);
    const [event] = mine;
    if (mine.length !== 1 || !event) {
      problems.push(`${name}: published ${mine.length} events, expected 1`);
      continue;
    }
    if (event.tool !== name) problems.push(`${name}: the event names "${event.tool}"`);
    const parsed = ToolEvent.safeParse(event);
    const unknown = Object.keys(event).filter((key) => !KEYS.has(key));
    if (!parsed.success || unknown.length > 0) {
      problems.push(`${name}: not a tool-event/1 event ${unknown.join(', ')}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `assertEveryVerbEmits: ${problems.length} problem(s) in ${names.length} verbs\n${listed(problems)}`,
    );
  }
  return { verbs: names.length, events: recorder.events.length };
}

export const UNSAFE_MARKER = 'fli-unsafe-marker-7f3a';

/**
 * Put a marker string in every input of every verb: it may appear in an event only as the value of a parameter the
 * manifest marks safe. `params` lists each verb's parameter names (an OpenRPC document supplies its own).
 */
export async function assertUnsafeInputsNeverAppear(
  options: KitOptions & { params?: (verb: string) => readonly string[] },
): Promise<KitReport> {
  const { recorder, callThroughSeam, principal = PROBE_PRINCIPAL, timeoutMs = 2000 } = options;
  const index = indexManifest(options.manifest);
  const paramsOf = options.params ?? paramNames(options.manifest);
  const problems: string[] = [];
  let seen = 0;
  for (const [name, safe] of index) {
    const names = [...new Set([...paramsOf(name), 'fliUnknownParam'])];
    const flat = Object.fromEntries(names.map((p) => [p, `${UNSAFE_MARKER}:${p}`]));
    const nested = Object.fromEntries(
      names.map((p) => [p, { [`${UNSAFE_MARKER}:${p}`]: UNSAFE_MARKER }]),
    );
    for (const input of [flat, nested]) {
      const before = recorder.events.length;
      await settle(() => callThroughSeam(name, structuredClone(input), principal), timeoutMs);
      for (const event of recorder.events.slice(before)) {
        seen++;
        const allowed = Object.fromEntries(
          Object.entries((event.params ?? {}) as Record<string, unknown>).filter(
            ([p, value]) => !(safe.has(p) && value === flat[p]),
          ),
        );
        // A run id copied from a safe parameter into `ids.run` is that parameter, not a leak.
        const ids = { ...event.ids };
        const params = (event.params ?? {}) as Record<string, unknown>;
        if (Object.entries(params).some(([p, v]) => safe.has(p) && v === ids.run)) delete ids.run;
        if (JSON.stringify({ ...event, ids, params: allowed }).includes(UNSAFE_MARKER)) {
          problems.push(`${name}: an unmarked input appears in its event`);
        }
      }
    }
  }
  if (seen === 0) {
    throw new Error('assertUnsafeInputsNeverAppear: no events at all, so nothing was checked');
  }
  if (problems.length > 0) {
    throw new Error(`assertUnsafeInputsNeverAppear:\n${listed([...new Set(problems)])}`);
  }
  return { verbs: index.size, events: seen };
}

/** Each verb's parameter names, from either form of manifest. */
function paramNames(manifest: ObserverManifest): (verb: string) => readonly string[] {
  const methods = (manifest as { methods?: unknown }).methods;
  if (Array.isArray(methods)) {
    const byName = new Map(
      (methods as { name: string; params?: { name: string }[] }[]).map((m) => [
        m.name,
        (m.params ?? []).map((p) => p.name),
      ]),
    );
    return (verb) => byName.get(verb) ?? [];
  }
  const set = manifest as Record<string, { input: unknown }>;
  return (verb) => [...inputFields(set[verb]?.input).keys()];
}

export type TroubleMode = 'down' | 'slow' | 'error';

export type TroubledService = { url: string; close(): Promise<void> };

/** An event service in trouble, on a free port: nothing listening, never answering, or answering 500. */
export async function troubledService(mode: TroubleMode): Promise<TroubledService> {
  const server = createServer((_req, res) => {
    if (mode === 'error') res.writeHead(500).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const close = (): Promise<void> =>
    new Promise((resolve) => {
      if (!server.listening) return resolve();
      server.closeAllConnections();
      server.close(() => resolve());
    });
  if (mode === 'down') await close();
  return { url, close };
}

export interface TroubleOptions {
  /** Build the app's seam with this publisher, as the app wires it. */
  build: (publish: (event: ToolEvent) => void) => SeamCall | Promise<SeamCall>;
  /** A harmless verb to call. */
  verb: string;
  input?: Record<string, unknown>;
  principal?: string;
  calls?: number;
  /** How much longer the whole run may take than with publishing doing nothing. Default 500 ms. */
  slackMs?: number;
}

/** With the event service down, slow or failing, calls take no longer and never fail because of it. */
export async function assertTroubleNeverSlowsCalls(options: TroubleOptions): Promise<void> {
  const { verb, input = {}, principal = PROBE_PRINCIPAL, calls = 50, slackMs = 500 } = options;
  const run = async (publish: (event: ToolEvent) => void) => {
    const call = await options.build(publish);
    let failed = 0;
    const started = performance.now();
    for (let i = 0; i < calls; i++) {
      if (await settle(() => call(verb, input, principal), 30_000)) failed++;
    }
    return { ms: performance.now() - started, failed };
  };
  const baseline = await run(() => {});
  for (const mode of ['down', 'slow', 'error'] as const) {
    const service = await troubledService(mode);
    const publisher = createPublisher({ url: service.url, log: () => {} });
    let handed = 0;
    try {
      const got = await run((event) => {
        handed++;
        publisher.publish(event);
      });
      if (handed === 0) {
        throw new Error(
          `assertTroubleNeverSlowsCalls: ${verb} published nothing, so nothing was checked`,
        );
      }
      if (got.failed !== baseline.failed) {
        throw new Error(
          `assertTroubleNeverSlowsCalls: ${mode}: ${got.failed} of ${calls} calls failed (${baseline.failed} without it)`,
        );
      }
      if (got.ms > baseline.ms + slackMs) {
        throw new Error(
          `assertTroubleNeverSlowsCalls: ${mode}: ${calls} calls took ${Math.round(got.ms)} ms (${Math.round(baseline.ms)} ms without it)`,
        );
      }
    } finally {
      await publisher.close(0);
      await service.close();
    }
  }
}
