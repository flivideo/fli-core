import { OWNER_ANNOUNCE_SCHEMA, ownerAnnounceSchema } from './event-schema.js';
import { isLoopbackUrl, underTest } from './publisher.js';

/** Tell Tool Trail an app's door is up and where its manifest is (`owner-announce/1`). Never waited on. */

export const TOOLTRAIL_URL = 'http://127.0.0.1:7186';
/** `FLI_TOOLTRAIL_URL`: another address for Tool Trail. `off` announces nothing. */
export const TOOLTRAIL_URL_ENV = 'FLI_TOOLTRAIL_URL';
/** How often an owner is announced again, so a Tool Trail that started later still learns it. */
export const ANNOUNCE_INTERVAL_MS = 60_000;

/** The owner's id, or its id with a display name and health address. */
export type AnnounceOwner = string | { id: string; name?: string; healthUrl?: string };

export interface AnnounceOptions {
  /** Tool Trail's base address. Default `FLI_TOOLTRAIL_URL`, else port 7186 on this Mac. */
  url?: string;
  /** Accept an address that is not on this Mac. For tests only. */
  allowRemote?: boolean;
  timeoutMs?: number;
  /** Time between repeats. Default 60 s; 0 announces once. */
  intervalMs?: number;
  /** Abort it when the door closes: the repeats stop. */
  signal?: AbortSignal;
  env?: Readonly<Record<string, string | undefined>>;
}

/** One repeating announcement per address and owner: announcing again replaces it. */
const repeats = new Map<string, NodeJS.Timeout>();

async function post(url: string, body: string, timeoutMs: number): Promise<boolean> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
    await response.body?.cancel();
    return response.ok;
  } catch {
    return false;
  }
}

function repeat(key: string, send: () => void, ms: number, signal?: AbortSignal): void {
  clearInterval(repeats.get(key));
  repeats.delete(key);
  if (ms <= 0 || signal?.aborted) return;
  const timer = setInterval(send, ms);
  // Announcing must never keep the process alive.
  timer.unref();
  repeats.set(key, timer);
  signal?.addEventListener(
    'abort',
    () => {
      clearInterval(timer);
      if (repeats.get(key) === timer) repeats.delete(key);
    },
    { once: true },
  );
}

/**
 * Announce an owner after its door is listening, then again every `intervalMs` while the process lives. `parent` is the
 * app an extension belongs to. Resolves true when Tool Trail accepted the first one; never rejects, and a Tool Trail
 * that is not running is not an error. Under tests nothing is sent unless an address is given, and an address off this
 * Mac is never posted to.
 */
export async function announce(
  owner: AnnounceOwner,
  manifestUrl: string,
  parent?: string,
  options: AnnounceOptions = {},
): Promise<boolean> {
  try {
    const env = options.env ?? process.env;
    const set = options.url ?? env[TOOLTRAIL_URL_ENV];
    if (set === 'off' || (!set && underTest(env))) return false;
    const base = (set || TOOLTRAIL_URL).trim().replace(/\/+$/, '');
    if (options.allowRemote !== true && !isLoopbackUrl(base)) return false;
    const who = typeof owner === 'string' ? { id: owner } : owner;
    const body = JSON.stringify(
      ownerAnnounceSchema.parse({
        schema: OWNER_ANNOUNCE_SCHEMA,
        id: who.id,
        name: who.name ?? who.id,
        ...(parent === undefined ? {} : { parent }),
        manifest: { url: manifestUrl },
        ...(who.healthUrl === undefined ? {} : { healthUrl: who.healthUrl }),
      }),
    );
    const send = () => post(`${base}/api/owners/announce`, body, options.timeoutMs ?? 1000);
    repeat(
      `${base} ${who.id}`,
      () => void send(),
      options.intervalMs ?? ANNOUNCE_INTERVAL_MS,
      options.signal,
    );
    return await send();
  } catch {
    return false;
  }
}
