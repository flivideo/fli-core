# Events build report: fli-core v0.48.0 (29 Nov 2026, branch `events`)

An **event** is one record "this verb was called, when, by whom". The **seam** is an app's one function every call passes.

**Changed.** `createObserver`, publisher, `logSafe` → `x-log-safe`, trace and on-behalf-of headers, `announce`, test kit
(`@flivideo/core/testing`), `tool-event/1` + `owner-announce/1` schemas. How to wire: README "Events".

**Verbs covered:** 0 of 853 in the apps until each wires it (this build is the library). Toy app in the kit: 3 of 3.

**Tests:** 1017 of 1017 pass (52 files); typecheck, lint, build green. Tests need no running service.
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
- No source check that handlers are reachable only through the seam; each app names its doors to `assertDoorEmits`.
- `ids.user` / `ids.agent` (principal names) and `ids.run` (80 characters, id characters only) are shape-checked and
  dropped when they fail. A one-word secret in the shape of a run id would still be kept.
- Not in this build (event half only): result shape fix, aliases/kebab, `decidePrincipal`, refusal helper, job shape.
- `docs/schema-mirror.*` regenerated and verified; its new "derived set" findings were not hand-reviewed.

**Review fixes (29 Nov, `docs/events-review.md`):** must-fixes 1–2, should-fixes 3–5, nits 6–7, and `announce` now
repeats every 60 s. Nits 8–9 are left for later. The live check above was not re-run after these.

**See events live** (once an app and FliTools run): `curl -s localhost:7162/head`, then
`curl -N 'localhost:7162/events/stream?after=0'`.
