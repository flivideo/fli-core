# Events review: fli-core v0.49.0 noise fix (branch `noise`, head 682618a, 29 Nov 2026)

Opus, M2, review only (no code changed), against `noise-core.md` and plan `10-plan.md` §1 "The event" and §3.
A **read** is a call to a verb marked `read-only` that is not a task. A **window** is the 60 s in which identical reads
are counted as one event.

## Verdict: CHANGES NEEDED (one one-line must-fix, then MERGE)

The design is right. Changes, tasks and fence refusals are sent at once and never rolled up. A change can't be lost
or held back. The new fields are optional, so `tool-event/1` stays compatible. Nothing new can carry free text.
**Ran:** 1,040 of 1,040 tests pass (53 files), typecheck clean. **Not run:** a live check against FliTools or Tool Trail,
and any app wiring (no app calls `failed` or `principalFor` yet).

## Must-fix

1. `src/observer.ts:196-204` **A forwarded read loses its trace.** The key leaves out the trace because "it is new each
   time". But a trace the caller *passed in* is kept (`checkedIds`, :124), and it names a chain of calls. Two chains that
   make the same read within 60 s become one event that carries only the first trace. The second chain's step is then
   missing from the history, and the history is kept forever. Fix: add `ids?.trace ?? null` (the inbound trace, not `out.trace`) to the key.

## Should-fix

2. **Errors and late refusals count as reads unless the app calls `failed`.** The observer can only see the
   manifest's own fence (`manifest-index.ts:98,110`, with no input). It can't see bad input, not-found, a thrown
   handler, or an agent-on-word refusal (`authorize` without input skips the onWord check). All of these get rolled up
   as `read` unless each seam calls `observer.failed(ids)`. The kit doesn't check this. Fix: add a kit assertion
   (`assertFailureIsChange`: a read whose handler throws records `kind: change`) and make it part 2's done-condition.
3. **Upgrade order: FliTools first, confirmed.** FliTools 0.48.1 (`flitools/src/events/service.ts:107`) parses with core's
   `publishEventSchema`, a plain `z.object` that strips unknown keys. So an app on 0.49 talking to FliTools on 0.48.1
   stores a 100-read window as **one call**: no error, and the count is gone for good. Tool Trail has its own copy of the
   schema (`tooltrail/shared/src/schemas/toolEvent.ts`) without `kind` or `count`, so it shows the same 1. Fix: say the
   order in the CHANGELOG (FliTools → Tool Trail → apps), and gate the app pins on a FliTools release that keeps the fields.
4. **On a kill, the held reads are lost.** At most the last 60 s of reads for each observer (≤500 windows, any count
   each). `beforeExit` (`rollup.ts:71`) never fires for a server, on SIGTERM/SIGINT, or on `process.exit`. So every
   launchd or `my-app` restart drops up to a minute of reads, unless the app calls `flushEvents()` in its SIGTERM
   handler. A change is never held, so it is never lost this way. README:120 says so. Fix: put "flush on SIGTERM" in
   the wiring steps and the part-2 checklist.
5. `src/rollup.ts:66` **A window keeps every call.** It holds one ToolEvent per call so that `failed` can take one out.
   A 10/s poller holds 600 events per window, and 500 windows can hold ~300k. Fix: keep the first event, the last time,
   and a count. `failed` lowers the count, and if it takes out the first call, the next call's `t` becomes the start.
6. **`app:` is fenced as an agent.** So `principalFor('poller', …)` is refused by every human-only or human-allowed-only
   read. Today's anonymous pollers are refused too (`agent:anonymous` → `refuses` true → change), so their noise only
   falls once apps send `principalFor`. Fix: have part 2 list, for each app, which polled verbs an `app:` caller may call.

## Nits

7. `observer.ts:220` A `failed` after the window has closed is counted twice: in the read's count, and again as a change.
   This is documented, but Tool Trail should say "1 of these failed", not show an extra call.
8. **Order.** A rolled-up read reaches FliTools up to 60 s late, with `t = first`, *after* any change made inside its
   window. So seq order is not time order. Tool Trail should sort a page by `t` (or `first`), not by seq.
9. `manifest-index.ts:92` `Traits.parse` throws when an OpenRPC method has no `name`, which breaks `createObserver` at
   startup. Use `safeParse` and skip that method, like the observer's "recording never costs a call" rule.
10. `docs/events-report.md` is still the v0.48 report. Add a v0.49 section (choices: what is a read, window, cap,
    upgrade order).

## The four questions

- **Recorded, kept, readable:** yes for changes. For reads, once FliTools is on 0.49 (3). Lost on a kill (4).
  Restart: a held window is lost unless flushed. Batch and seq are unchanged from 0.48.
- **Skips or slows:** no way past the seam is new. `add` is synchronous and constant-time, and send failures are
  caught (tests: "never throws"). Errors are classed as reads (2).
- **Privacy:** `kind` is an enum, `count` is a number, `first` and `last` are times, and the `app:` name is
  pattern-checked. There is no new path off the machine (publisher unchanged).
- **Tests prove it:** the roll-up and kind tests fail if the hook is removed. The kit still proves one event per verb
  (5 verbs, 10 events, flushed before and after each call). No test covers a thrown handler (2) or a forwarded
  trace (1).
