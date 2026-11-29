# Events review: fli-core v0.48.0 (branch `events`, head 872d86d, 29 Nov 2026)

Reviewer: Opus, M2. Review only, no code changed. Checked against `ev-a-core.md` and plan `10-plan.md` §1 "The event" + §3.

## Verdict: CHANGES NEEDED (two small must-fixes, then MERGE)

The design is right and the build is solid. Two things should be fixed **before the v0.48.0 tag**. Seven apps will pin
the tag, and the history is kept forever, so fixing them later means a new version plus history that cannot be cleaned.

**What I ran** (not just read):
- typecheck, lint, build: green. 1,001 of 1,001 tests pass.
- `npm pack --dry-run` includes `dist/{observer,publisher,event-schema,testing}.*`.
- End to end against FliTools `event-service` (152a565) on a free port with a temp folder: 250 events went in batches,
  250 were stored **in order**, and only the marked `runId` was kept. After a service restart the next event got seq
  251 with the same `sourceId`, so the history survives a restart.
- The schema matches Tool Trail's `toolEvent.ts` line for line.

**What this did NOT establish:** that any app wires it (0 of 853 verbs so far, as the report says); behaviour with the
real FliTools process and its control file (I called `startEventService` directly); Tool Trail reading the events.

## Must-fix

1. `src/observer.ts:107-109` **The principal is recorded as free text.** `called(…, 'a sentence with a sk-SECRET token')`
   stores that string as it is (probe P1). The README example (`README.md:72`) passes the raw caller claim, and
   `decidePrincipal` is not in this build. Fix: record the principal only when `PrincipalName.safeParse` passes
   (the same rule `idsOfCaller` uses), else `agent:anonymous`.
2. `src/observer.ts:92` **`ids.trace` from the app is not checked.** Free text up to 200 characters is stored (P1).
   `readCallIds` checks it, but `called` trusts whatever the app passes. Fix: apply `TRACE_ID` from `wire.ts` here,
   and make a new id when the check fails.

## Should-fix

3. `src/publisher.ts:95,152` and `src/announce.ts:44` **`FLI_EVENTS_URL` or the `url` option can point off this Mac.**
   A remote address is accepted and posted to (P5). The plan says history is per Mac, loopback only. Fix: refuse a host
   that is not loopback (`127.0.0.1`, `::1`, `localhost`) unless an explicit `allowRemote` is set for tests.
4. `src/testing.ts:70` **The kit only tests the refusal path.** With the default refused principal, a seam that emits
   only when it refuses still passes `assertEveryVerbEmits` (P3). Fix: add `acceptedPrincipal` and run each verb with
   both principals, or say in the README that apps must run the kit twice.
5. `src/testing.ts` **Nothing in the kit catches a door that skips the seam.** This is plan §3 item 1: "one real call
   through each way in" plus a source check. The builder's report says so too. Fix: export
   `assertDoorEmits({ doors: { rpc, rest, cli }, verb })`, so each app proves each door with one call. The source
   check can stay per app.

## Nit

6. `src/observer.ts:43` A safe string value may be up to 2,000 characters. Ids are short, so cap strings at 200
   (Tool Trail's `MAX_FIELD_CHARS`). That leaves less room for free text marked by mistake.
7. `src/observer.ts:73` `RUN_PARAMS` copies `jobId` but not `job`, which is in `USUAL_ID_PARAMS`. Fix: add `job`, or
   drop `jobId`.
8. `src/manifest-index.ts:46` The observer reads only the `aliases` option, not `x-aliases` in an OpenRPC document. An
   old name is then not published unless each app passes the map. Fine for now (D3 is not built yet); read
   `x-aliases` when it lands.
9. `src/publisher.ts:188` A batch that timed out is sent again and can be stored twice, and nothing tells the copies
   apart. This is already documented. Later: an optional `ids.event` (an id per event) would let the reader drop the
   copy without changing `/1`.

## Answers to the brief's questions

- **Recorded, kept, readable?** Yes: the e2e run above. Order holds (a failed batch goes back to the front of the
  queue). What is lost is counted: overflow past 1,000, refused batches, and whatever is unsent at exit.
- **Can a call skip it?** Not inside the seam: a name missing from the manifest is dropped on purpose (L2). Other
  doors and early refusals are each app's job, and the kit cannot see them yet (5).
- **Can publishing slow or fail a call?** No. `called` is synchronous and wrapped in try/catch, the queue is
  in memory, timers do not keep the process running (`unref`), and the kit's down/slow/error check proves it.
- **Privacy:** values are marked parameters only, re-checked against their schema; names that look secret are refused
  in three places. The gaps are 1 and 2 above (principal and trace are free text), and 3 (an address off this Mac).
- **Do the tests prove it?** Yes for core: a silent verb, a double event, a wrong name, an extra key and a leak each
  fail the kit (`test/events.test.ts:617`). The gaps are 4 and 5.
- **Git-tag install:** `dist/` is gitignored, and `prepare` builds it when the git tag is installed, the same way as
  v0.47.0. `./testing` is in `exports` and `files`.
- **API:** small and stable: `createObserver`, `called`, `flush`, `createPublisher`, `announce`, the wire helpers and
  the kit. Pure exports are also in `/contracts` for the browser.
- **Manifest check:** the observer looks each verb up in the manifest index, not by name shape (`observer.ts:96`).
- **Port:** 7162 matches FliTools `DEFAULT_EVENTS_PORT`, and the service writes `eventsPort` to the control file.
  Node's fetch sends no `Origin`, so the service's guards accept it.
