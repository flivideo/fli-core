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

### 4. Help / key tables: finish the follow-on (S each)
- **Today:** `HELP_SCREENS` (`src/help.ts`, 4 Nov) is read only by FliStudio. FliCut `src/renderer/src/Help.tsx` (115, own data) and FliCast `src/renderer/src/ShortcutsPanel.tsx` + `shortcuts.ts` keep their own. `help.ts` itself says switching FliCut over is "a follow-on"; it was never filed.
- **Should:** check `HELP_SCREENS` covers FliCut's and FliCast's keys; add what is missing.
- **Then:** FliCut and FliCast items move onto it.
- **Built, not merged (8 Dec 2026):** branch `drift-help-fillers` here and in FliCut and FliCast; each app needs the v0.57.0 pin.

### 5. Default filler-word list per language (S)
- **Today:** five lists that already differ (`hmm`, `umm`, `mhm`): FliCut `src/shared/transcript.ts:48` and `src/shared/retakes.ts:38`; FliTools `src/listen/service.ts:191` and `src/transcribe/captions.ts:32`; Overlay Pilot `modules/overlay-pilot/server/plan.ts:119`. The word store (`words.ts`) has per-language fillers per project but no exported default.
- **Should:** export a default list per language from `words.ts`. Check the cause first (shared too narrow, likely).
- **Then:** FliCut (FC-60 `take.fillers` builds on its own list today), FliTools, Overlay Pilot move onto it.
- **Built, not merged (8 Dec 2026):** `src/fillers.ts` on branch `drift-help-fillers`, and the same branch in FliCut, FliTools and FliStudio; each app needs the v0.57.0 pin.

