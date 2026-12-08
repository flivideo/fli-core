import { PRINCIPAL_HEADER } from './capability.js';
import { controlFilePath, readControlFile } from './control-file.js';
import { z } from 'zod';
import { NoteRecord } from './note-record.js';
import { TellMessage, TellOpen, TellPosition } from './tell.js';

/**
 * The hub client: how a Fli app tells FliStudio where the person is in it (`place.set`) and sends a Point and tell
 * message there (`tell.send`). FliStudio keeps the place, saves the Tell as a note in the project's notes file, then
 * tells its chat. Found through FliStudio's control file like every Fli app's door; called as `agent:<app>` with the
 * control file's token.
 *
 * Never throws. FliStudio not running is normal (an app works without it): the answer is `unavailable` with
 * `cause: 'not-running'`, and the caller decides whether to say anything. A Tell that cannot reach FliStudio is not
 * saved by this client: the app keeps its own copy (its own notes file) when it must not be lost.
 */

/** Where the person is in an app: what is open, the moment on it, the words there. Mirrors FliStudio's `place.set`. */
export const HubPlace = z.object({
  brand: z.string().min(1).optional(),
  /** The project open in the app: its folder, code or id. Needs `brand`. */
  project: z.string().min(1).optional(),
  /** The app's own screen or mode. */
  zone: z.string().min(1).max(60).optional(),
  /** How a person would say it. */
  label: z.string().min(1).max(120).optional(),
  open: TellOpen.optional(),
  position: TellPosition.optional(),
  /** The words selected, or heard around the playhead. */
  words: z.string().min(1).max(500).optional(),
});
export type HubPlace = z.infer<typeof HubPlace>;

/** A Tell for FliStudio. `message` is the Point and tell message (`tell.ts`); FliStudio sets its `to`. */
export const HubTell = z.object({
  brand: z.string().min(1),
  project: z.string().min(1),
  video: z.string().min(1).optional(),
  message: TellMessage,
  /** The words at the moment: what was selected, else what is heard around it. */
  words: z.string().min(1).max(500).optional(),
  /** Which chat thread hears it: the project's (default), the brand's, the studio's, or none (only kept as a note). */
  to: z.enum(['project', 'brand', 'studio', 'none']).optional(),
});
export type HubTell = z.infer<typeof HubTell>;

/** FliStudio's answer to `place.set`. */
export const HubPlaceResult = z.looseObject({
  app: z.string(),
  at: z.string(),
  cleared: z.boolean(),
  /** The apps with a place kept now, newest first. */
  apps: z.array(z.string()),
});
export type HubPlaceResult = z.infer<typeof HubPlaceResult>;

/** FliStudio's answer to `tell.send`. */
export const HubTellResult = z.looseObject({
  /** The saved note (fli-notes record). */
  note: NoteRecord,
  /** The notes file it is in. */
  file: z.string(),
  /** The chat thread told, or null when only kept. */
  thread: z.string().nullable(),
  /** Whether FliStudio's event stream carried it. */
  published: z.boolean(),
});
export type HubTellResult = z.infer<typeof HubTellResult>;

/**
 * Why FliStudio could not be asked: `not-running` (no live control file), `timeout`, `no-answer` (refused or reset),
 * `not-json`, `no-door` (a 404 at /api/rpc).
 */
export type HubUnavailableCause = 'not-running' | 'timeout' | 'no-answer' | 'not-json' | 'no-door';

export type HubAnswer<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'refused'; failureMode: string; message: string; details?: unknown }
  | { kind: 'unavailable'; reason: string; cause: HubUnavailableCause };

export interface HubOptions {
  /** The calling app, lower case as its control file spells it (`flicut`). Sent as `agent:<app>`. */
  app: string;
  /** FliStudio's control file. Default `<home>/Library/Application Support/flistudio/control.json`. */
  controlFile?: string;
  home?: string;
  /** One call's limit. Default 3 s: a place is said often and must never hold the app up. */
  timeoutMs?: number;
  /** Injected so a test can stand in for the network. Default: the global `fetch`. */
  fetch?: typeof fetch;
}

const TIMEOUT_MS = 3000;

/** Call one FliStudio verb over its JSON-RPC door, as `agent:<app>`. */
export async function hubCall(
  method: string,
  params: Record<string, unknown>,
  options: HubOptions,
): Promise<HubAnswer<unknown>> {
  const file =
    options.controlFile ??
    controlFilePath('flistudio', options.home === undefined ? {} : { home: options.home });
  const read = await readControlFile(file);
  if (read.kind !== 'live') {
    const why = {
      absent: 'FliStudio is not running (no control file)',
      stale: 'FliStudio is not running (its control file names a process that is gone)',
      invalid: 'FliStudio’s control file is unreadable',
    }[read.kind];
    return { kind: 'unavailable', reason: `${why}: ${file}`, cause: 'not-running' };
  }
  const { port, token } = read.control;
  const base = `http://127.0.0.1:${port}`;
  let res: Response;
  try {
    res = await (options.fetch ?? fetch)(`${base}/api/rpc`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        [PRINCIPAL_HEADER]: `agent:${options.app}`,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      // The door's token never follows a redirect (a loopback FliStudio never redirects).
      redirect: 'error',
      signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
    });
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return {
      kind: 'unavailable',
      reason: `FliStudio did not answer on port ${port}: ${why}`,
      cause: timedOut ? 'timeout' : 'no-answer',
    };
  }
  if (res.status === 404)
    return {
      kind: 'unavailable',
      reason: `FliStudio on port ${port} has no /api/rpc.`,
      cause: 'no-door',
    };
  let body: {
    result?: unknown;
    error?: { message?: string; data?: { failureMode?: string; details?: unknown } };
  };
  try {
    body = (await res.json()) as typeof body;
  } catch {
    return {
      kind: 'unavailable',
      reason: `FliStudio answered ${res.status}, not JSON.`,
      cause: 'not-json',
    };
  }
  if (body.error) {
    const data = body.error.data;
    return {
      kind: 'refused',
      failureMode: data?.failureMode ?? 'internal',
      message: body.error.message ?? 'FliStudio refused.',
      ...(data?.details === undefined ? {} : { details: data.details }),
    };
  }
  if (!res.ok)
    return {
      kind: 'refused',
      failureMode: 'internal',
      message: `FliStudio answered ${res.status}.`,
    };
  return { kind: 'ok', value: body.result };
}

/** An answer held to its schema: one outside it is a refusal, never a value. */
function checked<T>(answer: HubAnswer<unknown>, schema: z.ZodType<T>): HubAnswer<T> {
  if (answer.kind !== 'ok') return answer;
  const r = schema.safeParse(answer.value);
  return r.success
    ? { kind: 'ok', value: r.data }
    : {
        kind: 'refused',
        failureMode: 'internal',
        message: `FliStudio answered outside its contract: ${r.error.message}`,
      };
}

/** Say where the person is in this app. FliStudio keeps the latest per app; the newest of all is where they are. */
export async function setPlace(
  place: HubPlace,
  options: HubOptions,
): Promise<HubAnswer<HubPlaceResult>> {
  return checked(
    await hubCall('place.set', { app: options.app, ...place }, options),
    HubPlaceResult,
  );
}

/** The app closed or has nothing open: FliStudio forgets its place. */
export async function clearPlace(options: HubOptions): Promise<HubAnswer<HubPlaceResult>> {
  return checked(
    await hubCall('place.set', { app: options.app, clear: true }, options),
    HubPlaceResult,
  );
}

/** Send a Point and tell message to FliStudio: saved as a note first, then its chat thread hears it. */
export async function sendTell(
  tell: HubTell,
  options: HubOptions,
): Promise<HubAnswer<HubTellResult>> {
  return checked(await hubCall('tell.send', { ...tell }, options), HubTellResult);
}
