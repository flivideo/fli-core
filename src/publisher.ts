import { controlFilePath, readControlFile } from './control-file.js';
import type { ToolEvent } from './event-schema.js';
import { endOpenCalls } from './open-calls.js';
import { flushRollUps } from './rollup.js';

/**
 * Sends events to THIS Mac's event service (`POST /events`, inside FliTools). A call never waits on it and never fails
 * because of it: `publish` only appends to a bounded in-memory queue, and one sender posts batches in order.
 *
 * What can be lost, and is counted: the oldest events once the queue is full, a batch the service refuses (4xx), and
 * whatever is still queued when the process ends. A batch that got no answer in time is sent again, so a slow service
 * can receive an event twice.
 */

/** FliTools' event service; its main door (7161) is a different listener and is never posted to. */
export const DEFAULT_EVENTS_PORT = 7162;
/** `FLI_EVENTS_URL`: another address for the event service (tests, a second service). `off` publishes nothing. */
export const EVENTS_URL_ENV = 'FLI_EVENTS_URL';
export const EVENT_QUEUE_LIMIT = 1000;
export const MAX_FLUSH_MS = 500;
const BATCH_COUNT = 100;
/** Kept under the service's 1 MiB body limit. */
const BATCH_BYTES = 512 * 1024;

export interface PublisherOptions {
  /** The service's base address, or its full `/events` address. Overrides `FLI_EVENTS_URL` and discovery. */
  url?: string;
  /** Accept an address that is not on this Mac. For tests only: history is per Mac. */
  allowRemote?: boolean;
  /** FliTools' control file. Default `<home>/Library/Application Support/flitools/control.json`. */
  controlFile?: string;
  home?: string;
  queueLimit?: number;
  /** How long one request may take. Default 1 s. */
  timeoutMs?: number;
  /** First and longest wait while the service is away. Defaults 500 ms and 30 s; the wait doubles. */
  backoffMs?: number;
  maxBackoffMs?: number;
  /** Where the lines about lost events and an unreachable service go. Default `console.warn`. */
  log?: (line: string) => void;
  /** The environment read for `FLI_EVENTS_URL`. Default `process.env`. */
  env?: Readonly<Record<string, string | undefined>>;
}

export type PublisherStats = {
  queued: number;
  sent: number;
  /** Pushed out of a full queue. */
  dropped: number;
  /** Refused by the service and not retried, or not sent because the address is not on this Mac. */
  refused: number;
};

export type Publisher = {
  /** Queue one event. Synchronous, never throws. */
  publish(event: ToolEvent): void;
  /** Try to send what is queued, for at most `ms` (≤ 500). True when the queue emptied. Never rejects. */
  flush(ms?: number): Promise<boolean>;
  /** `flush`, then stop: drop what is left and abort a request in flight. */
  close(ms?: number): Promise<void>;
  stats(): PublisherStats;
};

const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['127.0.0.1', '[::1]', 'localhost']);

/** Whether an address names this Mac (`127.0.0.1`, `::1` or `localhost`). One that cannot be read does not. */
export function isLoopbackUrl(url: string): boolean {
  try {
    return LOOPBACK_HOSTS.has(new URL(url.trim()).hostname);
  } catch {
    return false;
  }
}

const eventsUrl = (base: string): string => {
  const trimmed = base.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/events') ? trimmed : `${trimmed}/events`;
};

/**
 * Where this Mac's event service is: `eventsPort` in FliTools' LOCAL control file, or port 7162 when FliTools is not
 * running (no live file). Null when a running FliTools names no `eventsPort`: its event service is not up. A shared
 * FliTools is never used: history is per Mac.
 */
export async function eventServiceUrl(
  options: Pick<PublisherOptions, 'controlFile' | 'home'> = {},
): Promise<string | null> {
  const file =
    options.controlFile ??
    controlFilePath('flitools', options.home === undefined ? {} : { home: options.home });
  const read = await readControlFile(file);
  let port: unknown = DEFAULT_EVENTS_PORT;
  if (read.kind === 'live') port = read.control['eventsPort'];
  if (typeof port !== 'number' || !Number.isInteger(port) || port <= 0) return null;
  return `http://127.0.0.1:${port}/events`;
}

type Outcome = 'sent' | 'refused' | 'unreachable';

/** Answers that say nothing about the events: no `/events` route yet (404), too slow (408), too busy (429). */
const NOT_THERE: ReadonlySet<number> = new Set([404, 408, 429]);

export function createPublisher(options: PublisherOptions = {}): Publisher {
  const env = options.env ?? process.env;
  const limit = options.queueLimit ?? EVENT_QUEUE_LIMIT;
  const timeoutMs = options.timeoutMs ?? 1000;
  const firstBackoff = options.backoffMs ?? 500;
  const maxBackoff = options.maxBackoffMs ?? 30_000;
  const log = options.log ?? ((line: string) => console.warn(line));
  const override = options.url ?? env[EVENTS_URL_ENV];
  const off = override?.trim() === 'off';
  /** An address off this Mac: nothing is queued or sent, and each event is counted as refused. */
  const remote =
    !off &&
    options.allowRemote !== true &&
    override !== undefined &&
    override.trim() !== '' &&
    !isLoopbackUrl(override);

  /** Each event as its JSON text: fixed at the time of the call, and its size is known. */
  let queue: string[] = [];
  let sending: Promise<Outcome> | null = null;
  let scheduled = false;
  let retry: NodeJS.Timeout | null = null;
  let backoff = firstBackoff;
  let down = false;
  let closed = false;
  /** Events in the request now under way. */
  let inFlight = 0;
  let abort: AbortController | null = null;
  const counts = { sent: 0, dropped: 0, refused: 0 };
  let nextDropLine = 1;

  const say = (line: string): void => {
    try {
      log(`[fli events] ${line}`);
    } catch {
      /* logging never costs a call */
    }
  };

  if (remote) say('the event service address is not on this Mac; no events are sent');

  const trim = (): void => {
    const over = queue.length - limit;
    if (over <= 0) return;
    queue.splice(0, over);
    counts.dropped += over;
    // The first loss is said at once, then every 1,000th.
    if (counts.dropped >= nextDropLine) {
      say(`queue full: ${counts.dropped} event(s) dropped so far (oldest first)`);
      nextDropLine = counts.dropped + 1000;
    }
  };

  const takeBatch = (): string[] => {
    let bytes = 0;
    let count = 0;
    while (count < queue.length && count < BATCH_COUNT) {
      bytes += Buffer.byteLength(queue[count] as string) + 1;
      if (count > 0 && bytes > BATCH_BYTES) break;
      count++;
    }
    return queue.splice(0, count);
  };

  const post = async (batch: string[]): Promise<Outcome> => {
    const controller = new AbortController();
    abort = controller;
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    timer.unref();
    try {
      const url =
        override === undefined || override.trim() === ''
          ? await eventServiceUrl(options)
          : eventsUrl(override);
      if (url === null) return 'unreachable';
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // One event goes as itself, several as an array.
        body: batch.length === 1 ? (batch[0] as string) : `[${batch.join(',')}]`,
        redirect: 'error',
        signal: controller.signal,
      });
      await response.body?.cancel();
      if (response.ok) return 'sent';
      const { status } = response;
      if (status >= 400 && status < 500 && !NOT_THERE.has(status)) {
        say(`the event service refused ${batch.length} event(s) with ${status}; not sent again`);
        return 'refused';
      }
      return 'unreachable';
    } catch {
      return 'unreachable';
    } finally {
      clearTimeout(timer);
      abort = null;
    }
  };

  /** Send one batch and put it back if the service could not be reached. */
  const sendOne = (): Promise<Outcome> => {
    if (sending) return sending;
    const batch = takeBatch();
    inFlight = batch.length;
    sending = post(batch).then((outcome) => {
      sending = null;
      inFlight = 0;
      if (outcome === 'unreachable') {
        if (!closed) {
          queue = [...batch, ...queue];
          trim();
        }
        if (!down) say('the event service is not answering; events are queued');
        down = true;
      } else {
        if (outcome === 'sent') counts.sent += batch.length;
        else counts.refused += batch.length;
        if (down) say(`the event service is answering again; ${counts.dropped} event(s) dropped`);
        down = false;
        backoff = firstBackoff;
      }
      return outcome;
    });
    return sending;
  };

  const pump = async (): Promise<void> => {
    if (closed || sending || retry || queue.length === 0) return;
    const outcome = await sendOne();
    if (closed) return;
    if (outcome !== 'unreachable') return schedule();
    if (retry) return;
    retry = setTimeout(() => {
      retry = null;
      void pump();
    }, backoff);
    // Waiting for the service must never keep the process alive.
    retry.unref();
    backoff = Math.min(backoff * 2, maxBackoff);
  };

  const schedule = (): void => {
    if (scheduled || closed || sending || retry || queue.length === 0) return;
    scheduled = true;
    setImmediate(() => {
      scheduled = false;
      void pump();
    });
  };

  const drain = async (stop: () => boolean): Promise<boolean> => {
    while (!stop() && (queue.length > 0 || sending)) {
      if ((await sendOne()) === 'unreachable') return false;
    }
    return queue.length === 0 && !sending;
  };

  const flush = async (ms: number = MAX_FLUSH_MS): Promise<boolean> => {
    if (off || closed) return queue.length === 0;
    if (retry) {
      clearTimeout(retry);
      retry = null;
    }
    let late = false;
    let timer: NodeJS.Timeout | undefined;
    const deadline = new Promise<boolean>((resolve) => {
      timer = setTimeout(
        () => {
          late = true;
          resolve(false);
        },
        Math.max(0, Math.min(ms, MAX_FLUSH_MS)),
      );
    });
    try {
      return await Promise.race([drain(() => late || closed), deadline]);
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
      schedule();
    }
  };

  return {
    publish(event) {
      if (off || closed) return;
      if (remote) {
        counts.refused++;
        return;
      }
      try {
        queue.push(JSON.stringify(event));
        trim();
        schedule();
      } catch {
        /* publishing never costs a call */
      }
    },
    flush,
    async close(ms) {
      await flush(ms);
      closed = true;
      if (retry) clearTimeout(retry);
      retry = null;
      const unsent = queue.length + inFlight;
      if (unsent > 0) say(`closing with ${unsent} event(s) unsent`);
      queue = [];
      inFlight = 0;
      abort?.abort();
    },
    stats: () => ({ queued: queue.length + inFlight, ...counts }),
  };
}

/** Whether this process is a test run: then nothing is published unless a publisher or an address is given. */
export function underTest(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return Boolean(env['VITEST'] || env['NODE_TEST_CONTEXT'] || env['NODE_ENV'] === 'test');
}

let shared: Publisher | null = null;

/**
 * The process's one publisher, so every observer shares a queue and the app's order holds. Under tests it sends
 * nothing unless `FLI_EVENTS_URL` is set.
 */
export function sharedPublisher(): Publisher {
  shared ??= createPublisher(underTest() && !process.env[EVENTS_URL_ENV] ? { url: 'off' } : {});
  return shared;
}

/**
 * Before a process exits: write every observer's calls still open as unanswered, send their held reads, then flush the
 * shared publisher. At most 500 ms; never rejects.
 */
export function flushEvents(ms?: number): Promise<boolean> {
  endOpenCalls();
  return sendHeld(ms);
}

/** `flushEvents` without ending anything: the held reads and the queue. */
function sendHeld(ms?: number): Promise<boolean> {
  flushRollUps();
  return shared ? shared.flush(ms) : Promise.resolve(true);
}

const EXIT_SIGNALS = ['SIGTERM', 'SIGINT'] as const;
/** Marks these listeners, so a second copy of this package does not take them for the app's own. */
const FLUSHER = Symbol.for('flivideo.flushOnExit');
let uninstallFlushOnExit: (() => void) | null = null;

/**
 * For a server: on SIGTERM or SIGINT, send the held reads and the queue (≤ 500 ms), so a restart loses nothing it can
 * help. When nothing else listens for the signal, the calls still open are written as unanswered first, and the process
 * then ends by the signal, as it would have. When the app has its own listener, no open call is written (one may still
 * answer while the app closes) and ending the process stays that listener's job: it must `await flushEvents()` before
 * it calls `process.exit`, which writes what is still open. Calling it again changes nothing. Returns a way to remove
 * it.
 */
export function installFlushOnExit(): () => void {
  if (uninstallFlushOnExit) return uninstallFlushOnExit;
  const installed = EXIT_SIGNALS.map((signal) => {
    let ending = false;
    const listener = Object.assign(
      (): void => {
        // Counted now: a `once` listener of the app's is gone by the time the flush ends.
        const alone = process.listeners(signal).every((other) => FLUSHER in other);
        const flushed = alone ? flushEvents() : sendHeld();
        if (!alone || ending) return;
        ending = true;
        void flushed.finally(() => {
          process.removeListener(signal, listener);
          if (process.listenerCount(signal) === 0) process.kill(process.pid, signal);
        });
      },
      { [FLUSHER]: true },
    );
    // First in line, so held reads are queued before an app listener runs.
    process.prependListener(signal, listener);
    return () => void process.removeListener(signal, listener);
  });
  uninstallFlushOnExit = () => {
    for (const remove of installed) remove();
    uninstallFlushOnExit = null;
  };
  return uninstallFlushOnExit;
}
