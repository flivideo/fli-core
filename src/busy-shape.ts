import { z } from 'zod';
import { BusyWork } from './failure-codes.js';

/**
 * The shared busy answer (C04, David 2026-12-06): the one part of an app's `system.status` reply that every Fli app
 * gives the same way, so a hub asks every app one way instead of a hand-written ladder per app.
 *
 *   system.status → { busy: [{ what, since? }], ...the app's own keys }
 *
 * Loose on purpose: an app's own status keys ride along untouched; only `busy` is the contract. `SystemStatus`
 * (lifecycle.ts) is the full reply an app built on this package gives; `BusyAnswer` is what a CALLER may rely on from
 * any app, older or newer. Browser-safe (zod only).
 */
export const BusyAnswer = z.looseObject({ busy: z.array(BusyWork) });
export type BusyAnswer = z.infer<typeof BusyAnswer>;

/**
 * What a caller learnt from one reply. `unknown` is never `idle`: no reply, an older app whose reply has no `busy`,
 * or a malformed list all say "can't say", and a restart must treat that as not idle.
 */
export type BusyReading =
  { state: 'idle' } | { state: 'busy'; busy: BusyWork[] } | { state: 'unknown'; why: string };

/** Read an app's `system.status` result (the JSON-RPC `result`, not the envelope). */
export function readBusy(reply: unknown): BusyReading {
  if (reply === null || reply === undefined) return { state: 'unknown', why: 'no reply' };
  if (typeof reply !== 'object' || Array.isArray(reply))
    return { state: 'unknown', why: 'the reply is not an object' };
  if (!('busy' in reply))
    return { state: 'unknown', why: 'the reply has no busy list (an older app)' };
  const parsed = BusyAnswer.safeParse(reply);
  if (!parsed.success) return { state: 'unknown', why: 'the busy list is not [{ what, since? }]' };
  return parsed.data.busy.length ? { state: 'busy', busy: parsed.data.busy } : { state: 'idle' };
}
