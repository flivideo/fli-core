/**
 * The calls each observer is still waiting on. A stop writes each as one event (`ok: false`, `error: unanswered`, the
 * `ms` so far), so a call cut off by a restart or a quit still leaves its event. A call leaves the list exactly once:
 * answered, dropped or written at the stop, whichever is first. A `kill -9` writes nothing.
 */

import type { CallOutcome } from './observer.js';

/** How a call still open at a stop ended. */
const UNANSWERED: CallOutcome = { ok: false, error: 'unanswered' };

/** The lists that hold something, across every observer in the process. */
const holding = new Set<() => void>();

/** Write every open call of every observer now. Synchronous. */
export function endOpenCalls(): void {
  for (const end of [...holding]) end();
}

export type OpenCalls = {
  /**
   * Put a call on the list; `write` records it, with the outcome the stop gives it. Returns a way to take it off, which says whether it was
   * still there: false means the stop has written it.
   */
  start(write: (outcome: CallOutcome) => void): () => boolean;
  /** Write this observer's open calls now. */
  end(): void;
};

export function createOpenCalls(): OpenCalls {
  type Call = { write: (outcome: CallOutcome) => void };
  const open = new Set<Call>();
  const take = (call: Call): boolean => {
    const there = open.delete(call);
    if (open.size === 0) holding.delete(end);
    return there;
  };
  const end = (): void => {
    for (const call of [...open]) if (take(call)) call.write(UNANSWERED);
  };
  return {
    start(write) {
      const call = { write };
      open.add(call);
      holding.add(end);
      return () => take(call);
    },
    end,
  };
}
