import type { ToolEvent } from './event-schema.js';

/**
 * Identical calls that may roll up (`manifest-index.ts`) become one event. A window opens at the first read of a key and closes `windowMs` later, on `flush`,
 * or when the process runs out of work; it then sends one event: the first call's, with `count`, `first` and `last`
 * when it stands for more than one. Everything that may not roll up is sent at once by the observer.
 *
 * A window keeps no list of its calls, so a fast poller costs no memory: only the first event, the one after it (to
 * take its place if the first fails), the latest time and the count.
 */

/** How long identical calls are collected. */
export const ROLL_UP_MS = 60_000;
/** The most windows one observer holds; the oldest is sent early to make room. */
export const MAX_OPEN_WINDOWS = 500;

type Window = {
  openedAt: number;
  timer: NodeJS.Timeout;
  count: number;
  /** The event sent for the window: the first call still counted. */
  head: ToolEvent | undefined;
  /** The call after `head`, which takes its place if `head` is taken out. */
  next: ToolEvent | undefined;
  /** When the latest call arrived, even if it was taken out since. */
  last: string;
};

/** The roll-ups that hold something, across every observer in the process. */
const holding = new Set<() => void>();
let hooked = false;

/** Send every open window of every observer now. */
export function flushRollUps(): void {
  for (const flush of [...holding]) flush();
}

export type RollUp = {
  /** Hold one call. `at` is when it arrived. Returns a way to take it out again and have it sent alone. */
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
    const { head, count, last } = window;
    if (!head || count === 0) return;
    try {
      send(count === 1 ? head : { ...head, count, first: head.t, last });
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
    // A held call must never keep the process alive; `beforeExit` sends it instead.
    timer.unref();
    const window: Window = {
      openedAt: at,
      timer,
      count: 0,
      head: undefined,
      next: undefined,
      last: '',
    };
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
      if (window.count === 0) {
        window.head = event;
        window.next = undefined;
      } else {
        window.next ??= event;
      }
      window.count++;
      window.last = event.t;
      const held = window;
      let taken = false;
      return () => {
        if (taken) return event;
        taken = true;
        held.count--;
        if (held.head === event) {
          // With no call kept to follow it (the two before failed), the window goes on under this one's start.
          held.head = held.next ?? event;
          held.next = undefined;
        } else if (held.next === event) {
          held.next = undefined;
        }
        return event;
      };
    },
    flush,
  };
}
