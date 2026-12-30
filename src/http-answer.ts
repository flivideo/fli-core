import type { CallOutcome } from './observer.js';

/**
 * For a door that writes its own HTTP answer: when the call ended, and how. An answer is finished when `res.end` is
 * called. One closed before that, after its headers went out (a handler that threw, a stream cut off by either side),
 * did not do what was asked.
 */

/** What is used of a Node `http.ServerResponse` (an Express response is one). */
export type AnsweringResponse = {
  statusCode: number;
  headersSent: boolean;
  end(...args: never[]): unknown;
  once(event: 'close', listener: () => void): unknown;
};

const byStatus = (status: number): CallOutcome =>
  status < 400 ? { ok: true } : { ok: false, error: status >= 500 ? 'internal' : 'refused' };

const CUT: CallOutcome = { ok: false, error: 'internal' };

/**
 * Call `report` once, when `res` finishes or is cut off. `judge` reads a finished answer (default: by status). A caller
 * that leaves before the answer begins does not end the call: the report waits for the handler. Nothing here throws
 * into the answer. Use it inside `observer.timed`, with `run` waiting on `report` and `(outcome) => outcome` as judge.
 */
export function onAnswer(
  res: AnsweringResponse,
  report: (outcome: CallOutcome) => void,
  judge: (status: number) => CallOutcome = byStatus,
): void {
  let reported = false;
  const tell = (outcome: () => CallOutcome): void => {
    if (reported) return;
    reported = true;
    try {
      let said: CallOutcome = { ok: true };
      try {
        said = outcome();
      } catch {
        /* a judge that fails leaves the call ok */
      }
      report(said);
    } catch {
      /* recording never costs an answer */
    }
  };
  const writer = res as unknown as { end: (...args: unknown[]) => unknown };
  const end = writer.end.bind(res);
  writer.end = (...args: unknown[]) => {
    const sent = end(...args);
    tell(() => judge(res.statusCode));
    return sent;
  };
  res.once('close', () => {
    if (res.headersSent) tell(() => CUT);
  });
}
