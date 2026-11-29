# Events review: fli-core v0.48.0 (branch `events`, head 872d86d, 29 Nov 2026)

Opus, M2, review only (no code changed), against `ev-a-core.md` and plan `10-plan.md` §1 "The event" and §3.
## Verdict: CHANGES NEEDED (two small must-fixes, then MERGE)

The design is right and the build is solid. Two things should be fixed **before the v0.48.0 tag**. Seven apps will pin
the tag, and the history is kept forever, so fixing them later means a new version plus history that cannot be cleaned.

**Ran:** typecheck, lint, build green; 1,001/1,001 tests; `npm pack` ships `dist/{observer,publisher,testing}.*`.
- End to end against FliTools `event-service` (152a565) on a free port with a temp folder: 250 events went in batches,
  250 were stored **in order**, and only the marked `runId` was kept. After a service restart the next event got seq
  251 with the same `sourceId`, so the history survives a restart.The schema matches Tool Trail's `toolEvent.ts` line for line.

**Not established:** any app wiring it (0 of 853 verbs), the real FliTools process and its control file, Tool Trail reading it.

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

- **Recorded, kept, readable:** yes (e2e above). Order holds. What is lost is counted: overflow, refusals, unsent at exit.
- **Skipping:** not inside the seam; names missing from the manifest are dropped on purpose (L2). Doors: see 5.
- **Slowing a call:** no. `called` is synchronous with try/catch, timers are `unref`, and the kit's trouble test proves it.
- **Privacy:** only marked, re-checked parameters; names that look secret are refused in 3 places. Gaps: 1, 2, 3.
- **Tests:** a silent verb, a double, a wrong name, an extra key and a leak each fail the kit (`test/events.test.ts:617`).
- **Install / API / manifest / port:** `prepare` builds the gitignored `dist/` on a git-tag install, as in v0.47.0, and
  `./testing` is exported. The API is small. The observer looks verbs up in the manifest (`observer.ts:96`). 7162 and
  `eventsPort` match FliTools, and its guards accept Node's fetch, which sends no `Origin`.
