import type { ToolEvent } from './event-schema.js';

/**
 * Identical reads become one event. A window opens at the first read of a key and closes `windowMs` later, on `flush`,
 * or when the process runs out of work; it then sends one event: the first call's, with `count`, `first` and `last`
 * when it stands for more than one. Only reads come here: everything else is sent at once by the observer.
 */

/** How long identical reads are collected. */
export const ROLL_UP_MS = 60_000;
/** The most windows one observer holds; the oldest is sent early to make room. */
export const MAX_OPEN_WINDOWS = 500;

type Call = { event: ToolEvent };
type Window = { openedAt: number; calls: Set<Call>; timer: NodeJS.Timeout };

/** The roll-ups that hold something, across every observer in the process. */
const holding = new Set<() => void>();
let hooked = false;

/** Send every open window of every observer now. */
export function flushRollUps(): void {
  for (const flush of [...holding]) flush();
}

export type RollUp = {
  /** Hold one read. `at` is when it arrived. Returns a way to take it out again and have it sent alone. */
  add(key: string, event: ToolEvent, at: number): () => ToolEvent;
  /** Send every open window now. */
  flush(): void;
};

export function createRollUp(windowMs: number, send: (event: ToolEvent) => void): RollUp {
  const windows = new Map<string, Window>();

  const close = (key: string): void => {
    const window = windows.get(key);
    if (!window) return;
    windows.delete(key);
    clearTimeout(window.timer);
    if (windows.size === 0) holding.delete(flush);
    const events = [...window.calls].map((call) => call.event);
    const [first] = events;
    if (!first) return;
    const last = events[events.length - 1] as ToolEvent;
    try {
      send(
        events.length === 1
          ? first
          : { ...first, count: events.length, first: first.t, last: last.t },
      );
    } catch {
      /* recording never costs anything */
    }
  };

  const flush = (): void => {
    for (const key of [...windows.keys()]) close(key);
  };

  const open = (key: string, at: number): Window => {
    if (windows.size >= MAX_OPEN_WINDOWS) close(windows.keys().next().value as string);
    const timer = setTimeout(() => close(key), windowMs);
    // A held read must never keep the process alive; `beforeExit` sends it instead.
    timer.unref();
    const window: Window = { openedAt: at, calls: new Set(), timer };
    windows.set(key, window);
    holding.add(flush);
    if (!hooked) {
      hooked = true;
      process.on('beforeExit', flushRollUps);
    }
    return window;
  };

  return {
    add(key, event, at) {
      let window = windows.get(key);
      // A timer can run late (a sleeping Mac); the window still ends on time.
      if (window && at - window.openedAt >= windowMs) {
        close(key);
        window = undefined;
      }
      window ??= open(key, at);
      const call: Call = { event };
      window.calls.add(call);
      const held = window;
      return () => {
        held.calls.delete(call);
        return call.event;
      };
    },
    flush,
  };
}
