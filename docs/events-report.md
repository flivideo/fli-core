# Events build report: fli-core v0.48.0 (29 Nov 2026, branch `events`)

An **event** is one record "this verb was called, when, by whom". The **seam** is an app's one function every call passes.

**Changed.** `createObserver`, publisher, `logSafe` → `x-log-safe`, trace and on-behalf-of headers, `announce`, test kit
(`@flivideo/core/testing`), `tool-event/1` + `owner-announce/1` schemas. How to wire: README "Events".

**Verbs covered:** 0 of 853 in the apps until each wires it (this build is the library). Toy app in the kit: 3 of 3.

**Tests:** 1000 of 1000 pass (52 files); typecheck, lint, build green. Tests need no running service.
**Checked live:** 151 events sent to the FliTools `event-service` branch (found by control file; free port, temp folder):
151 stored, only the marked id kept.

**Choices a reviewer should know**
- Wire: one event is sent bare, several as an array (≤100). Tool Trail's stand-in takes only single events.
- Address: control file `eventsPort`; 7162 if FliTools is not running; running without it = service away.
- 404, 408, 429 and 5xx are "service away" (kept and retried); other 4xx are refusals (dropped, logged).
- Values: scalars and lists of scalars only; never objects or multi-line text.
- `ids.run` is copied from a marked `runId`, `run` or `jobId`.

**Limits**
- Lost: overflow past 1,000, refused batches, unsent at exit. A timed-out batch may be stored twice.
- `x-log-safe` from an OpenRPC document whose param schema uses `$ref` records nothing; union inputs cannot be marked.
- Caller names and the two headers are the caller's own claim.
- No source check that handlers are reachable only through the seam; each app tests one call per door.
- Not in this build (event half only): result shape fix, aliases/kebab, `decidePrincipal`, refusal helper, job shape.
- `docs/schema-mirror.*` regenerated and verified; its new "derived set" findings were not hand-reviewed.

**See events live** (once an app and FliTools run): `curl -s localhost:7162/head`, then
`curl -N 'localhost:7162/events/stream?after=0'`.
