# fli-core backlog

**Purpose**: shared pieces the Fli apps copied instead of finding here. Filed from the shared-drift review (6 Dec 2026); report: `/Users/davidcruwys/dev/ad/brains/openrig/rigs/exec/flivideo/pages/shared-drift/report.md` (top five). Backlog only, nothing is built without David's go. Size: S = under a day, M = a few days.

### 1. FliTools colour door: export from fli-core (M)
- **Today:** `colourPlan`, `verifyVideo`, `fallbackWarning`, `matchedPixels` are built three times, 56-74% identical lines: FliCast `src/main/media/flitools-video.ts` (213), FliCut `src/main/flitools-video.ts` (282), FliEdit `src/main/media/flitools-video.ts` (259). FliStudio `server/src/lib/flitools-video.ts` (279) is a fourth, differently shaped. Cause: brief `flitools-colour-apps` (27 Nov) asked each app for "its ONE door".
- **Should:** one module next to `src/flitools.ts` and `src/colour/`. The ffmpeg runner is passed in; each app keeps only its wiring. Risk if left: the colour rule drifts per app, so pictures differ.
- **Then:** the app items (FliCast, FliCut, FliEdit; FliStudio's own is for flivideo-orch) move onto it.

### 2. FliTools job client: say so and make it the one door (S)
- **Today:** `flitoolsCall`, `submitAndWait`, `waitForJob`, `runJob` already exist in `src/flitools.ts`, but the README says only "FliTools' transcript queue" (fixed in this run, see README "Clients"). Copies: FliChat `src/main/flitools.ts` (105, has its own `flitoolsCall`), FliCut `src/main/flitools-client.ts` (165) + `flitools-audio.ts` (132), FliHub `server/src/utils/flitoolsClient.ts` (193).
- **Should:** check the shared client covers what the three copies do (find the door, submit, poll, error shape); widen it if not.
- **Then:** FliChat, FliCut, FliHub items move onto it.

### 3. fli-notes capture: a shared gesture and target parse (M)
- **Today:** built twice on 1 Nov "to the same spec": FliStudio `client/src/components/NoteCapture.tsx` (323) + `noteGesture.ts` (160); FliCut `src/renderer/src/NoteCapture.tsx` (287) + `note-gesture.ts` + `notes-target.ts` (60) + `TellBox.tsx`.
- **Should:** a new browser entry like `./selection`: the gesture state machine (hold-and-click) and the `data-note-target` parse/describe, both pure. The React note box can follow into `./ui`.
- **Then:** FliCut item, and FliStudio's (flivideo-orch files that one with its next real FliStudio commit).
- **Status (8 Dec):** `@flivideo/core/notes` merged to main (Unreleased, after v0.57.0); FliStudio and FliCut moved on their own `drift-notes-capture` branches, each waits for the next fli-core release and its pin.

### 4. Help / key tables: finish the follow-on (S each)
- **Today:** `HELP_SCREENS` (`src/help.ts`, 4 Nov) is read only by FliStudio. FliCut `src/renderer/src/Help.tsx` (115, own data) and FliCast `src/renderer/src/ShortcutsPanel.tsx` + `shortcuts.ts` keep their own. `help.ts` itself says switching FliCut over is "a follow-on"; it was never filed.
- **Should:** check `HELP_SCREENS` covers FliCut's and FliCast's keys; add what is missing.
- **Then:** FliCut and FliCast items move onto it.
- **Merged to main (8 Dec 2026, Unreleased, after v0.57.0):** FliCut and FliCast `drift-help-fillers` branches wait for the next fli-core release and its pin.

### 5. Default filler-word list per language (S)
- **Today:** five lists that already differ (`hmm`, `umm`, `mhm`): FliCut `src/shared/transcript.ts:48` and `src/shared/retakes.ts:38`; FliTools `src/listen/service.ts:191` and `src/transcribe/captions.ts:32`; Overlay Pilot `modules/overlay-pilot/server/plan.ts:119`. The word store (`words.ts`) has per-language fillers per project but no exported default.
- **Should:** export a default list per language from `words.ts`. Check the cause first (shared too narrow, likely).
- **Then:** FliCut (FC-60 `take.fillers` builds on its own list today), FliTools, Overlay Pilot move onto it.
- **Merged to main (8 Dec 2026, Unreleased, after v0.57.0):** `src/fillers.ts`; FliCut, FliTools and FliStudio `drift-help-fillers` branches wait for the next fli-core release and its pin.


### 6. A shared fake FliTools for app tests (S)
- **Today:** each app that calls FliTools fakes it in its own tests. When the apps moved from the REST routes (`POST /api/transcribe`, `GET /api/jobs/<id>`) to the JSON-RPC client in `src/flitools.ts`, a fake that only spoke REST failed every call until it was updated by hand (FliCut, 8 Dec: its unit-test fake was updated, its window e2e fake was not).
- **Should:** export `fakeFlitools()` from a new `@flivideo/core/testing` entry: a local HTTP server that answers `transcribe.run` / `transcribe.job` over `/api/rpc` and the REST routes, records each request (`verb`, params, headers), and takes the transcript per path plus a running-poll count. Start from FliCut's `test/fake-flitools.ts`. Not in the main entry, so no app ships it.
- **Then:** FliCut's unit tests and e2e harness import it; other FliTools callers move their fakes onto it.

### 7. `takeLock`: two waiting processes can both take one stale lock (S)
- **Today:** when a process dies holding a lock file, two others waiting can each judge it stale: A removes it and takes the lock, then B removes A’s fresh lock and takes it too. Both then write. Reproduced 23 Dec 2026 with two processes meeting one stale lock: both got it 57 times in 2,000; 0 in 2,000 when no stale lock was there. Needs a crashed writer and two waiters in the same instant, so it is rare.
- **Should:** taking over a stale lock is atomic: only the process that removed that exact stale lock may take it, and it checks the lock is still its own before writing.
- **Done when:** the same two-process race gives 0 double takes in 2,000, and that test is red with today’s code.
- **Who uses it:** the word store, notes, brand settings, YouTube state and `locked-change` here; FliStudio’s resources list (PR 47) and B-roll Pilot.

## From the codebase audit (7 Dec 2026)

Read-only audit of origin/main `7e4bae4` (architecture, code quality, tests, doc drift). Nothing was run: every item is from reading the code. Ids are `AUD-nn`; each has a test that fails today and passes once fixed.

### AUD-01 [HIGH] a whole-file write by an app on an older fli-core strips keys a newer one added
- **Where:** `src/brand-settings.ts:87` (`BrandSettings = z.object`), `src/words.ts:59` (`WordsFile = z.object`); `writeBrandSettings` / `writeWordsFile` write the parsed (stripped) value back. 153 `z.object` vs 18 `z.looseObject` in `src/`.
- **What is wrong:** v0.55.0's `speech` fix kept that one block; the next new block (`publish`, `youtube`, `studioDefaults`, `research` came the same way) is stripped again by any app that reads and writes the file on an older pin. The apps pin five different versions on their origin/main today (0.51.0 to 0.56.0).
- **Test:** `test/settings.test.ts`: a `fli.brand.json` (and a `fli.words.json`) with an extra top-level `future: {x: 1}` → read → write the value back → the key is still in the file. Fix: `z.looseObject` at the top of every file several apps write whole.

### AUD-02 [HIGH] `transcribe()` with no `wait` gives up after 10 s while the job runs on; `timeoutMs` means two things
- **Where:** `src/flitools.ts:133` (every call aborts at `options.timeoutMs ?? 10_000`), `:170` (`transcribe` sends `wait` only when given; FliTools waits by default), `:287` (`waitForJob` reuses the same `timeoutMs` as the whole-job deadline).
- **What is wrong:** the headline helper answers `unavailable: FliTools did not answer` for any recording over ~10 s, and the caller cannot tell it is still running. A caller of `waitForJob` that raises `timeoutMs` to 45 min also lets each poll hang for 45 min; one that keeps it at 10 s ends the wait after 10 s.
- **Test:** `test/flitools.test.ts`: a stub FliTools that answers `transcribe.run` after 12 s (fake timers) → `transcribe(path, {app})` returns the transcript (or is documented and typed as wait-false by default). `test/flitools-jobs.test.ts`: a poll that never answers → `waitForJob(..., {timeoutMs: 60_000})` returns `unavailable` after the per-call limit, not 60 s.

### AUD-03 [MEDIUM] `waitForJob` gives up on the first failed poll
- **Where:** `src/flitools.ts:315` (`if (polled.kind !== 'ok') return polled;`).
- **What is wrong:** a FliTools restart (launchd brings it back in seconds; edit-grade jobs survive it) or one dropped connection ends a 45-minute wait as `unavailable`.
- **Test:** `test/flitools-jobs.test.ts`: the stub fails one poll, then answers `done` → `waitForJob` returns `ok`.

### AUD-04 [MEDIUM] two teammates with the same first name become one principal
- **Where:** `src/serve.ts:167` (`servePrincipalOf` uses the first word of the display name).
- **What is wrong:** "Jan Smith" and "Jan Doe" both map to `human:jan`. FliTools' shared door scopes jobs and the rate limit by principal, so each sees and polls the other's transcription jobs.
- **Test:** `test/serve.test.ts`: `servePrincipalOf({login:'jan@a.com', name:'Jan Smith'})` differs from `servePrincipalOf({login:'jan.d@b.com', name:'Jan Doe'})`.

### AUD-05 [MEDIUM] the newest shared piece is in no index
- **Where:** `BusyAnswer`, `readBusy`, `assertLifecycle` (merge `7e4bae4`) are named in neither `README.md` §"What is in it", `docs/api-reference.md` nor `CHANGELOG.md`. `README.md` is 359 lines (gate budget 300) and its "True at" stamp is 88 commits old.
- **What is wrong:** every app's CLAUDE.md now says "look in fli-core's index first"; a helper missing from the index will be built again in an app.
- **Test:** `test/claude-md.test.ts` (or a new `test/index-doc.test.ts`): every value export of `src/index.ts` is named in `docs/api-reference.md`.

### AUD-06 [MEDIUM] tests that skip by environment (4)
- **Where:** `test/colour-fallback.test.ts:309` (`skipIf(!hasFfmpeg)`; CI does not install ffmpeg, so the real-ffmpeg colour tests likely never run there, not verified), `test/identity.test.ts:128,162`, `test/estate.test.ts:121` (`runIf` on uid / chmod).
- **Test:** `ci.yml` installs ffmpeg and a test asserts `hasFfmpeg` under `CI`; the uid guards become a fake `fs.access` rather than a skip.

### AUD-07 [LOW] recording sets: fixed temp name and no lock
- **Where:** `src/recording-sets.ts:221-223` (`${target}.tmp`, read-modify-write; not `atomicWrite`, not `lockedChange`).
- **Test:** `test/recording-sets.test.ts`: two `addSet` calls at once → both sets listed.

### AUD-08 [LOW] `control.json` is briefly readable by others
- **Where:** `src/control-file.ts:69` (written with the default mode, then `chmod 0600` after the rename).
- **Test:** `test/control-file.test.ts`: the file is never visible at a mode other than 0600 (have `atomicWrite` take a `mode` and assert it is passed).

### AUD-09 [LOW] the job client knows four FliTools families of nine
- **Where:** `src/flitools.ts:232` (`FLITOOLS_JOB_FAMILIES`: transcribe, audio, face, listen; FliTools also has video, image, describe, embed, model jobs).
- **What is wrong:** an app that needs a proxy or an embedding hand-writes the wait (the shared-drift pattern this backlog exists for).
- **Test:** a fixture of FliTools' `api/openrpc.json`: every `<family>.job` verb has an entry.
