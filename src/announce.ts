import { OWNER_ANNOUNCE_SCHEMA, ownerAnnounceSchema } from './event-schema.js';
import { underTest } from './publisher.js';

/** Tell Tool Trail an app's door is up and where its manifest is (`owner-announce/1`). Fire and forget. */

export const TOOLTRAIL_URL = 'http://127.0.0.1:7186';
/** `FLI_TOOLTRAIL_URL`: another address for Tool Trail. `off` announces nothing. */
export const TOOLTRAIL_URL_ENV = 'FLI_TOOLTRAIL_URL';

/** The owner's id, or its id with a display name and health address. */
export type AnnounceOwner = string | { id: string; name?: string; healthUrl?: string };

export interface AnnounceOptions {
  /** Tool Trail's base address. Default `FLI_TOOLTRAIL_URL`, else port 7186 on this Mac. */
  url?: string;
  timeoutMs?: number;
  env?: Readonly<Record<string, string | undefined>>;
}

/**
 * Announce an owner after its door is listening. `parent` is the app an extension belongs to. Resolves true when Tool
 * Trail accepted it; never rejects, and a Tool Trail that is not running is not an error. Under tests nothing is sent
 * unless an address is given.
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
    const who = typeof owner === 'string' ? { id: owner } : owner;
    const body = ownerAnnounceSchema.parse({
      schema: OWNER_ANNOUNCE_SCHEMA,
      id: who.id,
      name: who.name ?? who.id,
      ...(parent === undefined ? {} : { parent }),
      manifest: { url: manifestUrl },
      ...(who.healthUrl === undefined ? {} : { healthUrl: who.healthUrl }),
    });
    const base = (set || TOOLTRAIL_URL).replace(/\/+$/, '');
    const response = await fetch(`${base}/api/owners/announce`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(options.timeoutMs ?? 1000),
    });
    await response.body?.cancel();
    return response.ok;
  } catch {
    return false;
  }
}
