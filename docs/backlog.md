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

### 5. Default filler-word list per language (S)
- **Today:** five lists that already differ (`hmm`, `umm`, `mhm`): FliCut `src/shared/transcript.ts:48` and `src/shared/retakes.ts:38`; FliTools `src/listen/service.ts:191` and `src/transcribe/captions.ts:32`; Overlay Pilot `modules/overlay-pilot/server/plan.ts:119`. The word store (`words.ts`) has per-language fillers per project but no exported default.
- **Should:** export a default list per language from `words.ts`. Check the cause first (shared too narrow, likely).
- **Then:** FliCut (FC-60 `take.fillers` builds on its own list today), FliTools, Overlay Pilot move onto it.

## Merge review, 6 Dec 2026 (Fable): 4 findings from the merges since 1 Dec

Reading review of every merge on origin/main since 1 Dec 2026. Nothing was run; each is a hand trace of the code. Full report, with a proposed failing test for each finding: `/Users/davidcruwys/dev/ad/brains/openrig/rigs/exec/flivideo/pages/audits/merges-since-1-dec.md` (look up the id). **Nothing here gets built without David's go.**

### MR-16 [MEDIUM] the hand-skill drift check says "skill is current." for text it never looked at

- **Merge:** 6c63c7f (branch `served-skills-step0`) · **Kind:** bug / missing test
- **Where:** `src/skill-source.ts:399-415` (inside a code fence only a ```` ```call ```` block is read; backticked spans are collected only outside fences), `src/skill-source.ts:449` (`else if (known.has(name.split('.')[0]))`: a dotted name is flagged only when its family still exists), `src/skill-source.ts:707` (hand skills keep only `unknown-verb`, `alias-used`, `bad-example`), `src/skill-cli.ts:76-77` (prints `skill is current.` when the list is empty).
- **What is wrong:** A missing folder or a missing SKILL.md does fail (good, lines 691-706). But a hand skill that is found and read can still pass with nothing checked, in three ways: (1) every command sits in a ```` ```bash ```` or plain fence, which is how plugin skills are usually written (`rpc.py cut.gone`, `curl ...`): none of it is read; (2) the skill names a verb whose whole family was renamed or removed (`takes.list` after `takes` became `take`): skipped as "not ours"; (3) it names tools in MCP form (`cut_gone`, `mcp__flicut__cut_gone`): the pattern at line 422 only matches dotted names. In each case the output is the same "skill is current." as a real pass. The config comment at lines 96-98 says "a check that cannot read what it checks must not look like success"; that holds for a missing folder, not for these. The plan's own evidence (FliHub's hand skill is "mostly raw web calls"; Teletubby's has "12 old names that no longer exist") is the kind of content that falls in these gaps.
- **Fix sketch:** For hand skills, scan fenced lines for dotted verb words too, and flag a `family.verb` whose family is unknown unless it is in `notVerbs`/`foreignVerbs`. At least print how many verb mentions were checked per hand skill, and fail or warn on zero.

### MR-55 [LOW] the four step-0 review nits ("later, one commit") were never done and are not in the backlog

- **Merge:** 6c63c7f · **Kind:** follow-up never filed
- **Where:** `docs/backlog.md` on origin/main (28 lines, five shared-drift items, nothing on served skills or gaps). Still true in code: `src/skill-source.ts:162-167` + `src/skill-source.ts:296` (the `gap_record` sentence is added by the config's `"gaps": true`) versus `src/mcp-server.ts:213` and `:448` (the tool exists only when `createMcpServer({ gaps })` has a sink).
- **What is wrong:** (b) is the one with a user-visible effect: an app with `"gaps": true` in `skill.config.json` but no sink passed to its adapter serves a skill that says "call `gap_record`", and the call answers `Unknown tool: gap_record` (a JSON-RPC error). The stop line still holds, so the agent stops, but the skill names a tool that is not there and nothing checks the two switches agree. (a) `skills` in the config and `extraSkills` in the adapter are two lists nothing compares, so a skill can be built and checked but never served. (d) problems from two skill folders with the same basename look alike. Also open from the plan and in no backlog: the filer that reads `~/.fli/gaps/*.jsonl` (`scripts/gaps-file.mjs` in the plan) does not exist, so nothing reads the records yet.
- **Fix sketch:** Have `assertMcpDrives` (or `assertOneSource`) fail when the served skill names `gap_record` and the tool list lacks it, and when a configured skill is not served; file the rest.

### MR-56 [LOW] the gap file has no cap and no repeat check

- **Merge:** 520d370 + 6c63c7f · **Kind:** missing test / risky behaviour
- **Where:** `src/gap-file.ts:16-21` (`appendFileSync`, nothing else), fed from `src/mcp-server.ts:333` (every `forbidden` answer), `:454` (every call to a tool name that does not exist) and `:349` (`gap_record`).
- **What is wrong:** What is safe: the path is fixed (`<home>/.fli/gaps/<app>.jsonl`, app name checked at `gap-file.ts:8`), the caller cannot choose it; each line is re-validated and is at most about 1.2 KB; ids must be id-shaped; `app`, `principal`, `trace` come from the adapter, never the agent; only an agent principal can drive the adapter (`mcp-server.ts:154`); without a sink the tool is neither listed nor callable. What is not bounded: the number of lines. An agent that retries a refused verb, probes tool names, or calls `gap_record` in a loop adds a line each time, forever, and the plan's "drop repeats within 7 days" lives in a filer that is not built. The three sentences are free text (up to 200 characters each): a path or a secret typed there is stored; the review accepted this, the tool description forbids it, nothing checks.
- **Fix sketch:** In the file sink, skip a record equal to the last one for the same app + kind + verb/missing within a short window, and stop appending past a size cap (answer "not filed").

### MR-57 [LOW] the consistency report can count verbs as "proven to emit" when no kit test ran, and the scripts have no tests

- **Merge:** 0c258a2 · **Kind:** bug on a side path / missing test
- **Where:** `scripts/consistency-report.mjs:126` (kit files are any test file that contains the word `assertEveryVerbEmits`), `:156-160` (pass = vitest exit code 0), `:204-208` and `:231` (TOTAL sums only apps whose manifest was read); `scripts/consistency-live-check.mjs:104` (always asks `after=<before>&limit=1000`).
- **What is wrong:** (1) A kit test that is skipped (`it.skip`), or a file that only mentions the name, exits 0, and every verb of that app is then counted "proven". (2) An app whose repo is missing, whose fetch fails or which has no manifest adds 0 to both sides of "TOTAL: X of Y verbs", so the headline can read complete while an app is absent (its row does show the error). (3) The live check re-reads the same first 1,000 events each second; on a busy Mac with more than 1,000 events in the 75 s wait, a late event is never seen and a good app shows "NO EVENT" (a false fail, not a false pass). Neither script has a test.
- **Fix sketch:** Ask vitest for a JSON report and require at least one passed, zero skipped test in the kit file; print "N apps not counted" beside TOTAL; page the live check with the returned head.

