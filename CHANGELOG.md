# Changelog

Releases before v0.26.0 are described in their tag's commit message (`git log --oneline`).

## v0.64.0 — 2026-12-31

One job, one run number from the `fli` command. Additive: nothing renamed or removed.

### Added

- `fli` reads `FLI_RUN` and sends it as `x-fli-run` on every request it makes to an app (the manifest read and the
  call). Unset or empty sends none. A value that is not a run number is not sent: one line on stderr says so and the
  call runs as before. Only the command reads it; `flitoolsCall` and the other library clients do not.
- `logRefMarks(marks)` on `.` and `./contracts`: the `x-log-ref` marks that may be used.

## v0.63.0 — 2026-12-31

A fuller trail: which job a call belongs to, whether its data is real, which records it touched, and no call lost at a
stop. Everything is an optional field or a new name. A reader on an older release strips the new event fields.

### Added

- `tool-event/1`: optional `mode` (`real` or `demo`) and `refs` (up to 20 `{ kind, id }`). `createObserver({ mode })`.
- `logRef` on a capability contract (`x-log-ref` on a method's `result` in the OpenRPC file): the only result fields
  copied into `refs`.
- `x-fli-run` (`RUN_HEADER`): read into `ids.run` by `readCallIds`, sent on by `callHeaders` and so by `flitoolsCall`.
- `sentCallIds(headers)`, and `traceMade` on `readCallIds` when it made the trace.
- `observer.timed`: a judge may answer `{ drop: true }` (no event) or `{ result }` (where marked ids are read from).
- `onAnswer(res, report, judge?)`: an HTTP answer is ok only when it finished.
- `recordRefused`, `tellRefused`, and `answerJsonRpc`'s `refused` option.
- `flitoolsCall`: `bodyTimeoutMs`, default 10 s.

### Changed

- A call still open at `flushEvents()` is now one event, `ok: false`, `error: unanswered`. So is one open at a signal
  under `installFlushOnExit()` when the app has no listener of its own. It used to leave none. `observer.flush()` still
  only sends.
- With a listener of the app's own, the signal hook writes no open call: the app's `await flushEvents()` does.
- `observer.refused` takes an optional fifth argument, the failure mode (default `forbidden`).
- `observer.called` / `refused` no longer hand back a run number they read from an input (the event still has it), so
  `callHeaders` cannot send an app's job id on as the run number.
- `readCallIds` with no good trace sent now has one more key, `traceMade`.
- A FliTools answer whose body takes over 10 s after its headers is now `unavailable`; a 404 that never ends is
  `no-door` in seconds.

### What an app does when it moves, and what it can drop

1. **Mode:** an app with demo data passes `mode`. Nothing else is needed, and no app must.
2. **Run number:** nothing, when it forwards with `callHeaders` / `flitoolsCall` and the ids `timed` gave it. A client
   of its own sends `callHeaders(ids)`. A browser app with a CORS header list adds `x-fli-run`.
3. **Records:** mark result ids with `logRef` and regenerate the OpenRPC file. An app with its own generator writes
   `x-log-ref` on the method's `result`. Never mark an id made from a person's name. A judge that hands `timed` something
   other than the result also returns `result`.
4. **Stop:** a server keeps `installFlushOnExit()`; an app with its own signal handler or quit path calls
   `await flushEvents()` there. **Exit paths that use only `observer.flush()` must move to `flushEvents()`**, or their
   open calls leave no event. **A quit, restart or relaunch verb must answer before it flushes**, or it records itself
   `unanswered`.
5. **Trace:** replace the app's own "was a trace sent" helper with `sentCallIds`. Keep `readCallIds` for a batch of more
   than one call. A door that made its own trace for one press keeps it.
6. **HTTP seam:** an app that writes its own answers replaces its own end-or-close watcher with `onAnswer`, and updates
   any test that expected a cut answer to be `ok: true`.
7. **FliTools calls:** nothing. Set `bodyTimeoutMs` only for a body that really takes longer.
8. **Silenced calls:** an app that must leave no event answers `drop` from its judge, and can stop working round it.
9. **Door refusals:** pass `refused: recordRefused(observer, ids)` to `answerJsonRpc` and use `tellRefused` for a batch
   refused for its caller; drop the app's own copies, or each refusal is recorded twice. An app that wraps
   `observer.refused` passes its fifth argument on, or every refusal reads `forbidden`.

## v0.62.2 — 2026-12-25

`flitoolsCall` hands back the answer as it came. No app's screen changes.

### Added

- **`http`** on `refused` and `unavailable` answers, optional: `{ status, body }` from the reply, with no `body` when it
  wasn't JSON. A 404 that can't be read also has the reason in `detail`.

### Changed

- A 404 whose body never ends is answered `no-door` only after the time limit, not as soon as the headers arrive.
- A reply body of `null` answers `unavailable` (`not-json`) instead of throwing.

## v0.62.1 — 2026-12-24

### Added

- **`FILLER_LISTS['flitools-transcript-word']`**: the list behind FliTools' `wordKind`, with its words and matching rule
  (lower case, only a to z kept). No app's result changes; no new export name.

## v0.62.0 — 2026-12-24

Shared pieces FliTools, FliStudio and FliCut need before they drop their own copies. No app's result changes.

### Changed (breaking: three names removed)

- **One filler list per use.** `FILLER_LISTS` holds `flicut-cut`, `flicut-retake-start`, `flitools-near-time`,
  `flitools-captions` and `overlay-title-start`, each with that app's words and matching rule:
  `FILLER_LISTS[use].matches(word, lang)`. `FillerUse` and `FillerList` are new. `DEFAULT_FILLERS`, `defaultFillers`,
  `isDefaultFiller` and `DefaultFillerOptions` are gone (no app imported them): they joined five lists into one.
  `FillerLang` and `fillerBare` stay.
- **FliCut's help screens** are generated from FliCut's current `Help.tsx` (`scripts/gen-flicut-help.mjs`): "Tell", not
  "Tell Claude", and no DEBUG spot key.

### Added

- **`spoiledEmptyClick`** (`NoteGestureOptions`; `clickAction` takes the options as a third argument): `pass` (default,
  FliCut) or `swallow` (FliStudio).

## v0.61.0 — 2026-12-15

### Added

- **`fli-skill` serves a big manifest.** A family whose reference would pass 80 KB splits into `reference/<family>.md`
  (an index) and `reference/<family>-part-N.md` files, so no file nears the 100 KB limit. `skill.config.json` takes a
  top-level `families` list for the first skill (as `skills[].families` already did), so a large app (FliStudio, 548 verbs)
  shares its verbs over several served skills inside the 400 KB total.

## v0.60.0 — 2026-12-09

Publish readiness, from David's E01 publish (9 Dec). Behaviour change only; no renames.

### Fixed

- **A chosen captions file counts** whatever it is called (`captionsRow`): `<video>-cut.srt` chosen for an overlay
  render is the decision, not a same-name guess.
- **A silent end is not stale.** Captions that stop up to `CAPTION_TRAILING_HOLD_SEC` (30 s) before the video ends are
  `inferred`, with a plain note; captions that run past the video (beyond `CAPTION_LENGTH_TOLERANCE_SEC`) or stop far
  short are still `stale`.
- **`wholeVideoOwner` no longer says "Overlay Pilot render"** for every `-overlay-` file: the source reads
  `overlay render` (a HyperFrames script makes them too). `app` is unchanged (`flistudio`).

## v0.59.0 — 2026-12-09

One `fli` command line for every Fli app, read from the running app's own manifest (step 1: the engine; app
shortcuts come later). Additive: nothing renamed or removed.

### Added

- **`fli`, one command line for every Fli app** (bin beside `fli-skill`; `src/fli-cli.ts`, not an import). `fli apps`
  lists the apps that are running, from the control files they already publish
  (`~/Library/Application Support/<app>/control.json`; no list of apps anywhere). `fli <app> help [family [verb]]`
  prints the app's verbs, flags and fences, read from the running app's manifest at that moment (`rpc.discover`, else
  the `openrpc.json` served beside its door). `fli <app> <family> <verb> --key value` (or `--json '{…}'`) is one
  JSON-RPC call to the route the manifest names, under `--as agent:<name>` / `FLI_PRINCIPAL` / `cli`, so the app's
  seam keeps its fences and records it. Flags are typed from each parameter's JSON Schema (numbers, booleans, enums,
  lists, objects, `null`); an unknown, missing or mistyped flag stops before anything is sent. Fences before sending:
  a person-only verb (★), an on-word verb without `--on-word`, and any writing verb under `--read-only`; a person's
  name and `app:<name>` are refused as callers. A `forbidden` answer prints the MCP adapter's stop line. `<app>` may
  drop `fli` (`fli cut` = `fli flicut`). Exit 0 ok, 1 refused/failed, 2 usage, 3 not running (no control file, its
  pid gone, or nothing answers on its port). `--json` prints `{ ok, value }` or `{ ok: false, error }`. Environment:
  `FLI_APPS_ROOT`, `<APP>_HOME`, `FLI_TIMEOUT_MS`.

## v0.58.0 — 2026-12-08

The hub client (FliStudio as the hub for "where I am" and Tell), one fli-notes capture gesture (shared-drift move 3),
help screens for FliCut and FliCast and a default filler list per language (shared-drift moves 4 + 5). Additive:
nothing renamed or removed.

### Added

- **The hub client** (`src/studio-hub.ts`, main entry): an app tells FliStudio where the
  person is in it and sends it a Point and tell message. `setPlace(place, { app })` calls FliStudio's `place.set`,
  `clearPlace({ app })` forgets the app's place, `sendTell({ brand, project, message, words?, to? }, { app })` calls
  `tell.send` (FliStudio saves the message as a note in the project's notes file first, then its chat thread hears it),
  and `hubCall(method, params, options)` is the one JSON-RPC call under them. FliStudio is found through its control
  file and called as `agent:<app>` with that file's token; every answer is `ok`, `refused` (with the failure mode) or
  `unavailable` (`not-running`, `timeout`, `no-answer`, `not-json`, `no-door`), never a throw. Default limit 3 s per
  call. Types `HubPlace`, `HubTell`, `HubPlaceResult`, `HubTellResult`, `HubAnswer`, `HubOptions`,
  `HubUnavailableCause`. Needs a FliStudio with `place.set` / `tell.send`; an older one answers `refused`
  (`method-not-found`).
- **`@flivideo/core/notes`** (new browser entry, shared-drift move 3): fli-notes capture, the ⌘⇧ hold-and-click
  gesture and the `data-note-target` parse, from FliStudio's `noteGesture.ts` and FliCut's `note-gesture.ts` +
  `notes-target.ts` (built twice to one spec on 1 Nov 2026). Pure reducer `stepNoteGesture` + `clickAction`, FliCut's
  DOM-free `installNoteGesture`, `parseNoteTarget` / `noteTargetOf` / `describeNoteTarget` / `noteTargetDetail` /
  `noteEditId`, and two DOM helpers (`noteTargetElement`, `noteWhereOf`). Where the two apps differed, each way is an
  option (defaults are FliStudio's):
  - `spoil`: another key spoils the hold while BOTH keys are down, clean again when either goes up (FliStudio,
    `both`), or while EITHER is down, clean only when both are up (FliCut, `either`; ⌘C then ⇧ does not arm).
  - `modifierKeyReadsFlags`: a ⌘/⇧ key event also reads the other key's flag (FliStudio) or not (FliCut).
  - `blurEndsSticky`: blur / a hidden page ends the ✎ sticky mode (FliStudio) or keeps it (FliCut, whose app ends it on
    a hidden page itself).
  - `pickEndsSticky`: sticky ends at the pick (FliCut) or stays until the box saves (FliStudio).
  - Target: `trim` the attributes (FliCut); `idless` gives an id to `player` / `edit` / `app` (FliCut), otherwise
    such a target is not one (FliStudio); `label: 'as-written'` (FliStudio: attribute as written, then `aria-label`,
    then 80 of the words, empty → "type id") or `'tidy'` (FliCut: collapsed, cut to 79 + "…", empty stays empty).
  - `noteTargetElement`: `own` selector (FliStudio `[data-note-ui]`, FliCut `[data-note-capture-ui]`); `mustParse`
    (FliStudio only counts an element whose target parses; FliCut takes any element with the attribute).
    One rule was made the same: with sticky on AND ⌘⇧ held but spoiled, a click on empty space now passes (FliCut);
    FliStudio swallowed it.
- Help screens for FliCut and FliCast in `HELP_SCREENS` (shared-drift move 4): `flicut` (the cheat sheet),
  `flicut-strip-review` / `-watch` / `-removed` / `-loupe` / `-word` (the key strip per moment) and `flicast-editor`
  (the shortcuts panel). `HelpRow` gains an optional `keyList` (the keys one by one, for apps that draw each as a key
  cap; `keys` is then those joined by spaces; a row with empty `keys` is a note) and `HelpScreen` an optional `strip`
  (a one-moment strip needs no `?` row). The existing screens are unchanged.
- A default filler list per language (shared-drift move 5), in `src/fillers.ts`, browser-safe, on both entries and
  re-exported from `words.ts`: `DEFAULT_FILLERS`, `FillerLang` (`en` `de` `fr` `es` `th`), `defaultFillers(lang)` (`en-AU`
  reads `en`; unknown → English), `fillerBare(word)` and `isDefaultFiller(word, lang, { stretched })`. English is the
  union of the five lists the apps kept (FliCut's two, FliTools' two, Overlay Pilot's): `um uh er erm ah hmm mm umm uhh
ahh uhm eh hm mhm`; the other languages are FliCut's as they were. `fillerBare` keeps combining marks, so the Thai
  list matches (FliCut's own copy stripped them and never matched Thai). The word store's per-project `fillers` are
  unchanged; an app adds them to (or takes `never` words from) this default itself.

## v0.57.0 — 2026-12-08

Saving a file safely, and never reading "unreadable" as "empty" (architecture survey AS-07 a), a FliTools client
wide enough to be every app's one client (shared-drift move 1: FliChat, FliCut and FliHub each kept their own), and
one FliTools colour door (shared-drift move 2). Additive: nothing renamed or removed; an existing caller of the
client sees the same answers, with more detail on them.

Also two fixes from the 7 Dec 2026 audit (below, "Fixed"); a pin move alone changes nothing for a caller that
worked before.

### Added

- The node entry exports `atomicWrite`, `atomicWriteSync` and `readJsonFile` (in `src/fs-utils.ts` since early
  releases, used inside fli-core only), plus `readJsonOrDefault(file, schema, fallback)`, `UnusableFileError` and
  `unusableFileMessage`. The rule: **only a missing file (ENOENT) means "use the default"**. A file that is there but
  cannot be read, is not JSON or is not the expected shape makes `readJsonOrDefault` throw `UnusableFileError`
  (`code: 'unusable-file'`, `path`, `reason`: `unreadable` / `not-json` / `schema`), whose message names the file and
  the way out: "fix or move <path>; nothing was written". `readJsonFile` keeps its never-throwing answer (absent
  `null`, unusable `invalid` with the path, else `valid`).
- `FliToolsOptions`: `principal` (the whole `x-fli-principal`, e.g. `app:flicut`; default still `agent:<app>`),
  `headers` (more headers on every call, e.g. an app's `forwardHeaders()`), `fetch` (injected, for tests).
- `unavailable` answers carry `cause` (`not-running`, `timeout`, `no-answer`, `not-json`, `no-door`) and `detail` (the
  transport's own error text); a 404 at `/api/rpc` is `no-door`. A `refused` answer for an HTTP error with no JSON-RPC
  error carries `httpStatus`. New type `FliToolsUnavailableCause`.
- `waitForJob` / `submitAndWait` / `runJob`: `pollPrincipal` (the principal for the status polls, an app's own timer).
- `submitAndWait` / `runJob` take `SubmitAndWaitOptions`: `resubmitIfForgotten` (FliTools restarted and answers
  `job-not-found`: submit once more) and `onSubmit` (each submit's job).
- The shared busy answer (C04 step 1): `BusyAnswer` (an app's `system.status` reply carries
  `{ busy: [{ what, since? }] }` beside its own keys) and `readBusy(reply)`, on the node and browser-safe entries. A
  reply with no `busy` list, or a malformed one, reads `unknown` (can't say), never `idle`.
  `assertLifecycle(door, { expect })` on `./testing`: the check an app runs against its own door.
- `flitoolsColourDoor(options)` (shared-drift move 2): the ONE door to FliTools' `video.colourplan` /
  `video.verify`, with the fallback and the pixel gates (`colourPlan`, `verifyVideo`, `matchedPixels`). It replaces
  three app copies (FliCast, FliCut, FliEdit). Where they differed, each difference is an option: `offReason` and
  `rpc` (FliCast), `graphicFilter: false` and `recipeDigest` (FliCut). Also `ColourRecipeError`,
  `COLOUR_RECIPE_NOT_APPLIED` and the door's types. Node entry only.

### Changed

- `atomicWrite` / `atomicWriteSync` keep the target's permissions (an owner-only file stays owner-only; before, the
  replaced file took the process's default mode) and write THROUGH a symlink to the file it points at (before, the
  rename replaced the link itself with a plain file). The temp file sits beside the real file and is still removed on
  every failure. Callers inside fli-core (words, series, groups, identity, resources, brand settings, YouTube mirror …)
  get both for free.
- `submitAndWait`: a submit answered `done` without its `result` (a job reused from FliTools' cache) is read again from
  the status verb instead of being returned empty.
- The local door (it carries a token) never follows a redirect.

### Fixed

- **A whole-file write keeps keys this version does not know** (AUD-01). `BrandSettings` and `WordsFile` are loose at
  the top level, so `updateBrandSettings` / `writeBrandSettings` and every `fli.words.json` write keep a top-level key
  a newer fli-core added. Apps pin different versions and write these files whole; before this, the next new block
  would have been stripped the way `speech` was before v0.55.0. Nested blocks are unchanged.
- **The FliTools client's two timeouts are separate** (AUD-02). `requestTimeoutMs` (new) limits ONE HTTP call, default
  10 s; `waitMs` (new) is the whole wait. `transcribe()` that waits (the default) now gets its whole wait budget
  (`waitMs`, default 45 min) instead of being cut off at 10 s while the job ran on. `waitForJob` / `submitAndWait` /
  `runJob` take `waitMs` as the job deadline, and each submit and poll is limited by `requestTimeoutMs`, so one stuck
  poll ends in 10 s, not 45 minutes.
- `timeoutMs` keeps its old meaning for old callers: one call's limit on `flitoolsCall` / `transcribe`, the job
  deadline on `waitForJob` and friends (and no longer also each poll's limit). Marked deprecated.

## v0.56.0 — 2026-12-07

Six schemas are now also on the browser-safe entry. Additive: nothing renamed or removed; a pin move alone changes
nothing.

### Added

- `@flivideo/core/contracts` exports `Resource`, `YouTubeChannel`, `YouTubePlaylist`, `YouTubeVideo`,
  `YouTubeSyncRecord` and `BrandYouTubeSettings`: the same schema objects the node entry exports (they now live in
  `resource-shape.ts`, `youtube-shape.ts` and `brand-youtube-shape.ts`, which import no `node:*`, like
  `selection-shape.ts`). Why: an app extension's contracts load in a browser and may use only this entry, so a contract
  that answers with a resource or a mirrored YouTube record could not be written there.

### Release

- First version delivered as a ready-built tarball attached to the tag's GitHub Release (`flivideo-core-0.56.0.tgz`, built by `release.yml`; no `prepare` in the tarball). Apps may pin `https://github.com/flivideo/fli-core/releases/download/v0.56.0/flivideo-core-0.56.0.tgz` instead of the git tag (see README §Releasing).

### Internal

- `VIDEO_FOLDER_PATTERN` moved into `project-folder.ts` so `resource-shape.ts` can use it. Still exported from the node
  entry only, under the same name.

## v0.55.0 — 2026-12-05

A brand's spoken language is a named block. A pin move alone changes nothing.

### Added

- `BrandSettings.speech` (`BrandSpeech`): `{ language, particles? }`, loose so an app's own fields (Overlay Pilot's
  `pauseGap`, `minLine`, `engine`, `copyLanguage`) are kept. Before this, a whole-file write of `fli.brand.json` stripped
  the key, so a brand that speaks Thai lost its language on the next FliStudio write. Absent or `en` = English, as before.

## v0.54.0 — 2026-12-04

One shared selection feature for every app's window. A pin move alone changes nothing.

### Added

- `@flivideo/core/selection` (browser): `watchSelection(window, …)`: a click that ends a drag-selection never reaches the
  app; copy on select (inputs and edit boxes left alone); the highlight reported as it comes and goes.
  `selectionPointer` says it as Point and tell's `open` + `position` (unit `selection`).
- The per-person setting: `SelectionSetting` (`/contracts` too), `readSelectionSetting` / `writeSelectionSetting`
  over `~/.config/flivideo/selection.json`. No file means copy on select is on.

## v0.53.0 — 2026-12-02

The rest of the shared served-skills parts. A pin move alone changes only what is under "Changed".

### Added

- Several served skills from one app: `skill.config.json` `skills` (a name, a folder and optionally the verb `families` it
  covers) and `createMcpServer({ extraSkills })`. `build`, `check` and `stamp` cover all; the tool list stays the app's one.
- `handSkills` in `skill.config.json`: the drift check also reads hand-written skills (a plugin's `SKILL.md`) and fails an
  unknown verb name, an old name or a bad `call` example in them (`unknown-verb`, `alias-used`, `bad-example`). A folder
  that is not found fails `hand-skill`.
- `gap_record`: with a gap sink, the adapter serves this tool; an agent files a `no-tool` or `said-wrong` gap through the
  same schema and sink as the adapter's own. `GapReport`, `GAP_TOOL_NAME`. No verb may take the name.
- `assertMcpDrives` also asserts the refusal's stop line, gap line and `structuredContent` (`stop`, `gap`), and drives
  `gap_record` when it is served. New option `gapFiled`.

### Changed

- `observer.refused()` events carry `ok: false, error: 'forbidden'` (no `ms`: the call never ran). Anything that
  asserted a refused event has none of these fields must change on a pin move.
- A skill built with `"gaps": true` gains one more sentence: call `gap_record` for a missing capability. Run
  `fli-skill build`.
- `gap.ts` header: a record holds ids plus short sentences that must never copy an input or result.

## v0.52.0 — 2026-12-02

The served-skills parts every app shares. All opt-in: an app that only moves its pin gets the same manifest, tools, skill and
events, byte for byte, except that its MCP adapter's `forbidden` answer adds one line (no gap sink is set), and an
unknown tool's JSON-RPC error message, which was `Unknown tool: <name>`, now ends with the same gap line and its
`error.data` carries `stop` and `gap`.

### Added

- `manifestCommand` in `skill.config.json`: `fli-skill build` writes the manifest from the app's verb source, and
  `check` / `assertOneSource` fail `manifest-stale` when the committed file differs. One chain, one command.
- `gap-record/1`: `GapRecord`, `newGap`, `fileGap`, `GAP_STOP`; `appendGap`, `gapFileSink`, `gapFilePath` (node, in `/mcp`).
- `createMcpServer({ gaps })`: a `forbidden` answer, and a call to a tool that does not exist, file a gap record and tell
  the agent to stop (`structuredContent.gap`, the answer's text, and `error.data` for an unknown tool).
- Events carry `ok`, `ms` and `error` (a kebab failure mode); `observer.timed` records them after the answer.
- `createSampleProject` and `assertEveryVerbProven` in `/testing`: prove state-dependent verbs against real files.

### Changed

- `skill.config.json` `"gaps": true` adds the gap sentence to the served skill's first rule (off: same bytes as before).
- The adapter keeps the trace id it sends with each call, so a gap record carries the id the app saw.

## v0.51.2 — 2026-12-01

### Fixed

- "A person needs proof" is checked first; `principalKind` refuses over-long names.

## v0.51.1 — 2026-12-01

### Changed

- The observer also rolls up identical calls to a `query` declared `idempotent: true` whose side effects are
  `reversible-write` or `external-side-effect` (FliEdit's `preview.*`). They stay `kind: change`, now with `count`,
  `first` and `last`. Never destructive, person-only, command, task, refused or failed calls. Reads are unchanged.

## v0.51.0 — 2026-12-01

The door standard. Every item is opt-in: an app that only moves its pin gets the same manifest, tools, skill and events
(README "The door standard" has the how-to-adopt lists).

### Ends in v0.60.0

Both are here so apps can move one at a time. **In v0.60.0:**

- `toOpenRpc`'s `result` defaults to `'value'`. Move readers to `resultValueSchema` and pass `result: 'value'` before
  pinning it.
- A string `error.code` can no longer be kept through `doorRefusal`'s `keep.error`: `error.code` is always the integer
  JSON-RPC requires. Callers read `error.data.failureMode` before then.

### Added

- `decidePrincipal`, `ANONYMOUS_PRINCIPAL`: one caller-name rule; a person only with proof (D7).
- Contract `aliases` → `x-aliases`; `verbResolver`, `aliasesOf`; the observer records the new name by itself (D3).
- `KebabCapabilityName`, `nonKebabNames`; `defineCapabilities(set, { grandfathered })` is strict for new names (D3).
- `toOpenRpc({ result: 'value' })`: the result schema is the bare value; `resultValueSchema` reads either shape (D2).
- `rpc.discover`: `DISCOVER_CAPABILITIES`, `discoverHandlers` (D10).
- `doorRefusal`, `kebabFailureMode`: refusals before the seam (D5).
- Contract `options` → `x-call-options` (D4).
- Long-job types and `docs/long-jobs.md` (D9).
- `@flivideo/core/testing`: `assertAliasesResolve`, `assertKebabNames`.

### Changed

- `defineCapabilities` now warns (`console.warn`) on a name that is not kebab, when no `grandfathered` list is given.

## v0.50.0 — 2026-11-30

One source for every verb, served over MCP. Nothing changes until an app adopts it (README "MCP tools and served
skill").

### Added

- `@flivideo/core/mcp` (Node only): `toMcpTools`, `mcpToolName`, `mcpToolsText`; `renderVerbReference`, `buildSkill`,
  `writeSkill`, `checkSkill`, `stampSkill`, `staleStamps`, `loadSkillProject`; `createMcpServer`, `serveStdio`.
- Bin `fli-skill build | check | stamp --verbs a,b`.
- `@flivideo/core/testing`: `assertOneSource`, `assertMcpDrives`.
- `templates/pre-push`.
- A refusal ends the job: a `forbidden` answer says `person-only: stop this job and tell the user; do not try another
way` (text and `structuredContent`; its own wording for agent-on-word), `fli-skill build` writes the same as the
  first rule of every `SKILL.md`, and `assertMcpDrives` checks it.
- The adapter takes the RPC route from the manifest (`servers[0].url`) and the app's address from the control file's
  `url` (`port` when there is none).
- `fli-skill hooks` (`setupHooks`): `.githooks` for this checkout only, for an app's `prepare`.
- The adapter calls as an agent only: a person's name and `app:<name>` are refused at start.
- No MCP prompts (example prompts) are served, on purpose.
- Dev dependency `@modelcontextprotocol/client` (tests only: an independent reading of the adapter's frames). Runtime
  dependencies are still zod alone.

## v0.49.1 — 2026-11-30

The colour steadiness ceiling, calibrated on footage (FliTools `docs/colour-measure.md`).

### Changed

- `COLOUR_LIMITS.steadySpread` is a ceiling per region, `{ skin: 5, background: 4, neutral: 1 }`, in place of the one
  number `1`. A reader of the old number reads the region's. Only `unsteady` flags change; no pass limit does.

## v0.49.0 — 2026-11-29

Less event noise: on one Mac about 80% of events were polling reads, and about 3,000 calls were `agent:anonymous`
(README "Events").

### Added

- `tool-event/1`: optional `kind` (`read` | `change`), `count`, `first`, `last`. Same schema name: a reader that does
  not know them strips them. `eventKind`, `EventKind`.
- `createObserver`: identical reads within 60 s become one event (`rollUpMs`; `0` turns it off), sent when the window
  closes, on `flush`, or when the process runs out of work. `observer.refused(…)` and `observer.failed(ids)`.
  `ROLL_UP_MS`, `MAX_OPEN_WINDOWS`. Reads that arrive with different trace ids stay separate events. A window holds
  no list of its calls: after a failed read, `last` can be the failed call's time (and after two, so can `first`).
- `installFlushOnExit()`: a server sends its held reads on SIGTERM and SIGINT.
- `@flivideo/core/testing`: `assertFailureIsChange`, which an app passes when its seam calls `observer.failed`.
- Principals `app:<name>`, fenced as agents (`principalKind` answers `agent`).
- `principalFor('ui')` → `human:ui`; `principalFor('poller', 'flihub')` → `app:flihub-ui`. No anonymous callers from
  our own apps.

### Changed

- A read (`x-side-effects: read-only`, not a task) now reaches the publisher up to 60 s late. A test that reads its own
  recorder calls `flushEvents()` first, or builds the observer with `rollUpMs: 0`. The test kit does this itself.
- `observer.flush()` and `flushEvents()` send held reads first. A service with its own `publish` calls
  `observer.flush()` before it closes its history.

### Upgrade order

Move in this order: **FliTools → Tool Trail → apps**.

1. FliTools (the event service): an older one strips the new fields without an error, so a rolled-up event is kept as a
   single call and its count is lost for good. Pin the apps only to a FliTools release that keeps the fields.
2. Tool Trail: it has its own copy of the schema, so until it knows `kind` and `count` it shows one call.
3. The apps.

- A server must move before anything calls it as `app:…`: an older one refuses that name and records it as
  `agent:anonymous`.

## v0.48.1 — 2026-11-29

A safe-marked string must look like an id: most marked inputs are plain strings, so a sentence or a prompt put in one
would have been kept forever.

### Changed

- `createObserver` keeps a recorded string only when it matches `^[\w.:@-]{1,120}$` (no spaces, no `/`, so no paths; was any one-line string
  of up to 200 characters). A field that fails is dropped, a list whole, and the event is still recorded. Numbers and
  booleans are unchanged.
- `@flivideo/core/testing`: `assertUnsafeInputsNeverAppear` also calls each verb with a marker containing a space and
  a path-shaped one, neither of which may appear in an event, marked field or not.

## v0.48.0 — 2026-11-29

One shared emitter, so every call in every app can be recorded (README "Events"). Nothing changes until an app wires it.

### Added

- Both entries: `tool-event/1` (`ToolEvent`, `publishEventSchema` and Tool Trail's other schemas) and
  `owner-announce/1` (`OwnerAnnounce`), copied unchanged from Tool Trail.
- Both entries: `logSafe` on a capability contract, written as `x-log-safe` on the parameter by `toOpenRpc`; refused on a
  secret-looking or unknown name. `withUsualIds`, `markUsualIds`, `looksSecret`.
- Both entries: `x-fli-trace` and `x-fli-on-behalf-of` (`readCallIds`, `callHeaders`); `flitoolsCall` sends them when
  given `ids`.
- Main entry: `createObserver`, `createPublisher`, `sharedPublisher`, `flushEvents`, `eventServiceUrl`, `announce`.
- `@flivideo/core/testing`: `assertEveryVerbEmits`, `assertUnsafeInputsNeverAppear` (both call each verb with a refused
  and an accepted principal), `assertDoorEmits` (one call through each way in), `assertTroubleNeverSlowsCalls`.

### Kept out of the history

- The principal is recorded only when it is a principal name, else `agent:anonymous`; a bad `ids.trace` is replaced.
- A bad `ids.user`, `ids.agent` (principal names) or `ids.run` (a short id) is dropped; the event is kept.
- A recorded string is at most 200 characters.
- Events and announcements go to this Mac only (`127.0.0.1`, `::1`, `localhost`), unless `allowRemote` (tests).

`announce` repeats every 60 s (`ANNOUNCE_INTERVAL_MS`; `intervalMs`, `signal`).

## v0.47.0 — 2026-11-28

One colour fallback for FliStudio, FliCut, FliEdit and FliCast: the chain each app carried a copy of, used when
FliTools cannot be asked.

### Added

- Both entries (pure, browser-safe, `src/colour/fallback.ts`): `describeColourStream`, `colourLut`, `colourChains`,
  `checkColourOutput`, `convertToSdr709`, `colourTintFilter`, `colourProbeArgs`, `parseColourProbe`,
  `colourFallbackWarning`, `COLOUR_FALLBACK`, `COLOUR_CHECK_FAILED`, `COLOUR_METHOD`, `SDR709_TAG_FILTER`,
  `SDR709_FROM_RGB_FILTER`, `SDR709_ENCODE_ARGS`.
- Main entry only (`src/colour-probe.ts`): `writeColourPlan` (writes the LUT), `probeColourStream`,
  `probeSourceColour`, `verifyColourFile`, each reading through the app's own ffprobe (`ColourProbeRunner`).

### The same as the copies, except

- An RGB still (a PNG, `color_space: gbr`) passes the check when it says BT.709 transfer and primaries, and fails
  otherwise. That is FliEdit's and FliCast's rule (and FliTools'); FliStudio's and FliCut's copies refused every RGB
  still.
- `colourChains` throws when a source needs a LUT and is given no path.

## v0.46.0 — 2026-11-27

Colour measure-and-fix, shared part (`src/colour/`, browser-safe, both entries).

### Added

- Spaces: RGB ↔ XYZ ↔ CIELAB under one measuring convention (converted BT.709 picture, BT.1886 display light, D65) and
  CIEDE2000, tested against the 34 pairs of Sharma, Wu & Dalal.
- The technical grade: exposure and white balance on linear light (`gradeOperator`), Bradford or von Kries from a stored
  source white, with clamps (±1 stop, gains 0.8–1.25).
- `ColourRecipe` v1 (`proposed` | `approved`, and `approved` must say who, when and on which sheet). `match` and `look`
  are reserved and must be null.
- Region maths (masks, median Lab, percentiles, clipping, skin colour range, background patch choice),
  `ColourMeasureReport` v1, `judgeColour` against `COLOUR_LIMITS` (starting values, uncalibrated) and the loop
  (`proposeColour`, `STOP_RULE`). Something expected and not measured never passes.

## v0.45.0 — 2026-11-22

A third permission state: `agent-on-word` (David, 22 Nov 2026: "unlock the angle and outline so that agents can do it but only on my spoken word").

### Added

- `PermissionState` = `human` (refused for agents; the old `humanOnly: true`), `agent` (open; the old `false`) and
  `agent-on-word` (an agent may call it only carrying David's instruction). `humanOnly` now also accepts
  `'agent-on-word'`, and the per-input object takes `state: 'agent-on-word'` (default `human`). `true`/`false` read
  exactly as before (migrated on read).
- `OnWord` (`quote`: David's own words, at least 3; `channel`: `phone` or `<kind>:<name>`; `turn`: a reference to
  the conversation turn), `onWordInput` to spread into a verb's input, `onWordOf(input)`, `OnWordStamp` and
  `onWordStamp(principal, onWord)` for the history entry (`by`, `onWordOf: 'david'`, quote, channel, turn, `at`).
- `permissionOf(contract, input?)` and `permissionSummary(contract)`. `authorize` refuses an agent or CLI on an
  agent-on-word call without a valid `onWord` (`forbidden`, `details.onWord: 'missing' | 'invalid'`) and returns the
  validated `onWord` (and `permission`) when it passes. A person at the screen needs none.
- `describe`, OpenRPC (`x-permission`, an `agent-on-word` tag) and the map page carry the state per verb and per
  input (`permission`, `humanOnly.state`, `totals.agentOnWord`), with a third glyph (☆) beside ★.

### Honest limit

The door cannot hear David. `agent-on-word` is an audited promise, not proof: an agent that invents a quote passes.
It makes the claim explicit, quoted, attributable and undoable. `agent-confirm` (stage, then David taps accept) is the
stronger variant and is not built.

## v0.44.0 — 2026-11-21

### Fixed

- A principal may be `agent:<seat>@<rig>` (an OpenRig seat name such as `agent:bruce-boss@exec`). One `@` at most, the
  rig in the same character class as the name; the whole string stays the identity. `agent:a@b@c` and `agent:@x` are
  still refused; human, human:surface and cli are unchanged. `~/bin/fli` names its caller from
  `OPENRIG_SESSION_NAME`, so every seat was refused on every capability.

## v0.43.0 — 2026-11-19

C4-02: one shared FliTools job helper, for every family.

### Added

- `submitAndWait(submitVerb, params, statusVerb, options)`, `waitForJob(statusVerb, id, options)` and
  `runJob('transcribe' | 'audio' | 'face' | 'listen', params, options)`: submit a FliTools job, poll its status verb,
  stop on done, failed or `timeoutMs` (default 45 min). Never throws; same `ok` / `refused` / `unavailable` answer as
  `flitoolsCall`. A failed job is `refused` with `failureMode: 'job-failed'`, a late one `'job-timeout'`; both carry the
  last job view in `details`. `pollMs`, `onProgress`, and an injected `sleep` / `now` for tests.
- `FLITOOLS_JOB_FAMILIES` (the submit/status verb pair per family) and `FliToolsJobBase`.
- `HelpScreenId` gains `'overlay-pilot'` and `'broll-pilot'`, each with its groups in `HELP_SCREENS` (audit B4-11), so FliStudio can show the `?` button on those screens.
- Lets FliCut's `transcribeViaFlitools` / `flitools-audio` / `listen-client` and FliCast's private clients retire theirs.

## v0.42.0 — 2026-11-18

RPC Map, step 3: a command can say which files it touches.

### Added

- `defineCapability` accepts optional `dataFiles: [{ path, access: 'read' | 'write' }]` and `events: [{ name, channel?, purpose? }]`.
  `describeCapabilities` and `describeApp` carry them onto the command (`DescribedCommand.dataFiles` / `.events`), only when
  declared. Still `describe/1`: the fields are optional, an older reader ignores them.

## v0.41.0 — 2026-11-18

RPC Map, milestone 1: an app can describe itself, count its calls and draw the map.

### Added

- `describeApp({ app, parts, usage? })` → the `describe/1` document (`DescribeDocument`): who the app is (name, version,
  git sha, machine, purpose), its parts (the core and each extension, each with its own purpose, version, owner, data
  files, events, settings and docs) and every part's commands (access read / write / long-job, person-only fence, inputs,
  output, one example request, refusals, usage). Browser-safe, in `@flivideo/core/contracts` too.
- `UsageTelemetry` (`usage/1`): per verb calls, first / last used, last principal and last outcome, kept in
  `usage.json` beside `control.json` (`usageFilePath`), written at most every 5 s and never blocking a call.
  `countingCall` wraps any door's `call`. Nothing but the principal string is kept.
- `renderMapPage({ describePath, rpcPath, tokenPath })`: the RPC Map page (app → part → family → command, used / unused,
  inputs and outputs on expand, a Try it for READ commands only). `renderApiPage` is unchanged.

## v0.40.0 — 2026-11-14

Guide types are data (Story Pilot target schema v2, step 3 part 1): a guide's `type` is a kebab id checked against a
list the reader passes, not a fixed enum. A brand adds a guide type as a row in Story Pilot, with no change here.

### Changed

- `GuideDocType` is now a kebab string (`KebabSlug`), no longer `z.enum(GUIDE_DOC_TYPES)`. Its TypeScript type is
  `string`, and `GuideDoc['type']` is `string` too.
- `parseGuide(text, { types })`: `type` must be one of `types` (after the `structure` → `build` alias). Without
  `types`, the list is `GUIDE_DOC_TYPES`, so every existing caller reads exactly as before, error messages included.
- `GUIDE_TYPE_ALIASES` is typed `Record<string, string>`.

### Added

- `guideDocSchema(types)`: the header schema for a merged list. `GuideDoc` is `guideDocSchema(GUIDE_DOC_TYPES)`.
- `isGuideType(t, types?)`: kebab id, aliases mapped, in the list. `ParseGuideOptions` type.
- `GUIDE_DOC_TYPES` stays: it is the shipped default list, no longer the only one.
- Schema mirror regenerated (it had drifted since v0.37.0).

## v0.39.0 — 2026-11-13

Brand settings folders as one contract: a top-level `-` folder in a brand repo is brand settings, never a project.
Contract: `docs/brand-settings-folders.md`.

### Added

- `brand-folders.ts`: `isBrandSettingsFolder`, the register `BRAND_SETTINGS_FOLDERS` (`-theme`, `-storypilot`,
  `-reference`, `-thumbnails`, each with its owner and contents), and the thumbnail-rules lookup
  `brandPackCandidates({ brandRoot?, home? })`: the brand repo's `-thumbnails/brand-pack.md` / `brand.yaml`, then
  `~/.config/creator-skills/brand.yaml` (`BRAND_PACK_FILES`, `BRAND_PACK_USER_CONFIG`, `THUMBNAILS_SETTINGS_FOLDER`).
  Pure; no FliStudio needed.

### Changed

- `listProjects` skips settings folders through `isBrandSettingsFolder` (same behaviour as before).

## v0.38.0 — 2026-11-11

Recording sets: one project can hold several sets of takes (`hub/sets/<set>/{recordings,transcripts}/`, ordered and
titled by `hub/sets.json`). A project without `hub/sets/` reads exactly as before.

### Added

- `recording-sets.ts`: `SetsFile` / `SetEntry` (`id` = folder name, `title`, `role` `video` | `part`), `listSets` /
  `listSetsSync` (a project without sets → one implicit set, `id: null, legacy: true`; with sets → `sets.json` order,
  then unlisted set folders by name), `readSetsFileSync` (drops a bad or repeated entry, never throws), `setPaths`,
  `hasSets` / `hasSetsSync`, `setsDir`, `setsFilePath`, and `addSet` (creates the folders and appends the entry;
  refuses a project without sets, since moving one into sets is a migration).
- `recordingLocation` / `transcriptLocation`: the real project folder, set and layout from a take or transcript path
  (`-safe/`, `-chapters/`, FliTools `engines/` included), and `projectDirFromRecordingPath` on top of it.
- Constants `SETS_FOLDER`, `SETS_FILE`, `SET_DIRS`, `SET_ID`.
- Zone `sets`: `hub/sets.json` and the set folders (tier `authored`). A set's `recordings/` and `transcripts/` keep
  those zones; its `recordings/-chapters/` is `legacy`, as elsewhere.

### Changed

- `projectLayout` / `projectLayoutSync`: `hub/sets/` makes a project `hub`, like `hub/recordings/`.

## v0.37.0 — 2026-11-11

Groups: a named list of projects in one brand, ordered or not. A series is an ordered group.

### Added

- `groups.ts`: `GroupFile` at `<brand root>/groups/<id>/fli.group.json` (`ordered`, optional `note`, members by
  project id with an optional label in an ordered group), `listGroups` / `readGroup` over both `groups/` and the older
  `series/` folder (read in place as ordered groups, `home: "series"`), `createGroup`, `changeGroup`,
  `addGroupMember`, `removeGroupMember`, `orderedGroupOf`, `groupIdOf`, `groupAsSeries`, and `GROUP_CAPABILITIES`
  (`group.list/get/create/add/remove/update`).
- Refusals `group-exists`, `group-not-found` and `in-another-ordered-group` (a project is in at most one ordered
  group; kept from the series design so "the series a project is in" never needs a guess).
- `locked-change.ts`: the one locked read-modify-write, now behind both `changeSeries` and `changeGroup`.

### Changed

- `series.*` contracts are described as the older names of `group.*`. Their shapes are unchanged, and a series file
  is never given a field it did not have.

## v0.36.0 — 2026-11-11

A shared FliTools behind Tailscale Serve: the login check every Fli app uses, and a FliTools client that takes a URL.

### Added

- `serveCallerOf(socketAddress, headers, logins)`: who is really calling. Identity headers count only on a loopback
  connection that came through Serve; Funnel, no login and a login not on the list are refused with a reason. Also
  `serveLoginsFrom` (unset = nobody), `servePrincipalOf` (`human:<first name>`), `cameThroughServe`,
  `decodeTailscaleValue`, `isTailscaleHeader`, `plainAddress`, `isLoopback`, `hopsOf`. Browser-safe, also at
  `@flivideo/core/serve`.
- `FliToolsOptions.url`: call a shared FliTools at a URL. No control file is read and no token is sent.
  `flitoolsEndpoint` says where a call will go.

## v0.35.0 — 2026-11-10

Point and tell: a person marks a moment in an app, says what's wrong and sends it to a live Claude conversation.

### Security

The door trusts a Claude session file only if its `pid` and `procStart` match the running process. A file left by a crash, whose pid has been reused, is not listed.

### Added

- `TellMessage`, saved on an ordinary note at `meta.tell`, with `tellNoteInput`, `tellLine` and `tellDeliveryChange`. App-neutral; an
  app's own data goes in `detail.<app>`.
- `listLiveConversations`, `sendToConversation`, `readConversationTail`, `isLocalRequest`. Only live interactive Claude sessions, only
  at their prompt, never a slash or shell command. Delivered as a bracketed paste, then read back from the transcript.
- `docs/point-and-tell.md`: how another app adopts it.

## v0.34.0 — 2026-11-06

Guide parts: split the old `structure` type, a `sales` form, typed who-for header keys.

### Changed

- `GuideDocType` is now `voice · verbal · build · video · lens · other` (`GUIDE_DOC_TYPES`). `structure` is gone as a
  value but still READS: `type: structure` parses as `build` (`GUIDE_TYPE_ALIASES`, `normaliseGuideType`). Old files
  keep working unchanged.
- `appliesTo.form` gains `sales`.

### Added

- Optional, typed when present: `part`, `style`, `narrator`, `author`, `layer` (`canonical | synthesis`,
  `GuideDocLayer`), `canonical_source`, `owner`, `promotedTo` (a list). `GUIDE_META_KEYS` lists the who-for keys; the
  rest (`distilled_from`, `corpus_window`, `confidence`, `evidence`) stay as kept, untyped keys. Unknown keys are still
  kept.

## v0.33.0 — 2026-11-04

Remembered speed (`flivideo/.appynet/briefs/speed-remember-dev.md`).

### Added

- `@flivideo/core/ui`: `rememberedSpeed(appKey, default, { migrateFrom?, storage? })` → `{ get, set }` on
  `localStorage['fli:<app>:speed']`, snapped to the nearest `FORWARD_SPEEDS` rung; blocked or absent storage yields the
  default and never throws; `migrateFrom` moves an old key across once (write new, remove old). Also `snapSpeed`,
  `speedKey`, `SpeedStorage`. Framework-free (no react), browser-only by intent.

## v0.32.0 — 2026-11-04

The shared speed control (`flivideo/docs/research/speed-control-plan-2026-11-04.md`, step 1).

### Added

- `speedWindow(ladder, current, visible = 3)` (+ `SpeedWindow`): the rungs on show, centred, pinned at the ends; on
  `@flivideo/core` and the browser-safe `/contracts`.
- `@flivideo/core/ui`: `SpeedControl` (3 visible, chevrons step the rate like J / L, edges pin and grey, tooltips carry the
  keys) and `@flivideo/core/ui/speed.css` (colours via `--fli-speed-*` variables each app supplies).
- `react` as an optional peer dependency (`^18 || ^19`), `jsx` in the tsconfig. `src/ui/` is the only place react may be
  imported; the architecture test enforces it.

## v0.31.0 — 2026-11-04

Story guides are typed Markdown (`flivideo/.appynet/briefs/typed-guides-dev.md`).

### Added

- `GuideDoc` (zod), `parseGuide(text)` → `{header, body}` or `{error, issues, body, raw}`, `isGuide`, `splitFrontmatter`,
  `GUIDE_SCHEMA` (`storypilot.guide/1`), `GUIDE_REQUIRED`, `GuideDocType`, `GuideDocLevel`, `GuideDocAppliesTo`. A guide
  header needs `schema, id, label, type, level, gist` (one line); `appliesTo` and `brands` are optional; every other key
  is kept and ignored (forge provenance). Errors are card-ready: `no guide header`, `invalid: missing gist`,
  `invalid: type: …`. Zod only, browser-safe (also on `@flivideo/core/contracts`); the header reader is a small YAML
  subset, no new dependency.

## v0.30.0 — 2026-11-04

One help system for the Fli apps (`flivideo/docs/briefs/fli-help-system-2026-11-04.md`).

### Added

- `HELP_SCREENS` (keys per screen, grouped by job), `searchHelp`, `tip`, `speedTip`, `HelpScreenId`: the framework-free
  key data behind FliStudio's `?` cheat sheet. No React in core; also exported from the browser-safe `@flivideo/core/contracts`. Rule: keyboard shortcuts live in tooltips and the `?`
  sheet, never as inline text beside a control.

## v0.29.0 — 2026-11-03

Published accepts a platform URL (`flivideo/docs/briefs/flistudio-lastwork-and-platform-published-2026-11-03.md`).

### Added

- `markPublished(file, video, { url, platform }, by)`: records a platform link (`meta.publishedUrl`, `meta.platform`)
  with no YouTube id. `PUBLISH_PLATFORMS` (`youtube | skool | other`) and `PublishPlatform`.

### Changed

- `publishedVideos()` also returns published videos carrying `meta.publishedUrl`; `PublishedVideo` gains `platform`
  (`youtube` for every youtubeId resource, as before) and `youtubeId` becomes optional. YouTube-id publishes are unchanged.

## v0.28.0 — 2026-11-01

fli-notes v2 life states (`flivideo/docs/briefs/fli-notes-v2-quiet-capture-and-lab-2026-11-01.md`
§3, workplan `fli-notes-v2-orch-workplan-2026-11-01.md`). rc.1 promoted unchanged.

### Added

- `LifeState` (`live | done | used | stale | replaced`): every record starts `live`; a settle line (a `change`
  targeting it, `entityType: 'note'`, `field: 'state'` = `SETTLE_FIELD`) moves it, with the reason as `text` and the
  pointer as the new `links.to`. Any record can be settled, to any state; `live` re-opens.
- `settleNote(dir, id, input, opts?)` with `SettleInput` (`stale` needs `reason`; `used` / `replaced` need `to`).
  `isSettleLine(record)`.
- `NOTE_REFUSALS` / `NoteRefusal`: the refusal names, no numbers (each app keeps its own failure codes).
- `NotesRead.states`: where every record in the file stands, whatever the filter.

### Changed

- `readNotes(dir, filter?)` and `scanNotes` answer `live` records by default. `NoteFilter` gains `state` (one or many)
  and `history` (the whole file, settle lines included). `open` means a `live` ask.
- `NoteState` is `{ life, settledBy?, reason?, to?, answeredBy }` (was `{ status, statusBy?, answeredBy }`).
- New lines are `schema: 2` and carry no `status`. Schema 1 lines still read: `kept` / `open` → `live`, a v1 status
  change to `done` → `done` (its `links.follows` read as the pointer).
- `resolveAsk` is settle-to-`done` for asks; its line uses `field: 'state'`, `before: 'live'` and `links.to` (was
  `field: 'status'`, `before: 'open'`, `links.follows`).
- Refusal reasons renamed: `busy` → `notes-busy`, `not-found` → `note-not-found`, `already-done` → `already-settled`.
- `NoteWhere` takes any string key beside `brand` / `project` / `video` (app-neutral).

## v0.27.0 — 2026-10-31

Released from v0.27.0-rc.1 unchanged (fli-notes overnight, `flivideo/docs/briefs/fli-notes-suite-record-2026-10-31.md` §4A).

## v0.27.0-rc.1 — 2026-10-31

Release candidate for fli-notes (`flivideo/docs/briefs/fli-notes-suite-record-2026-10-31.md` §4A, workplan
`fli-notes-orch-workplan-2026-10-31.md`). Consumers pin `github:flivideo/fli-core#v0.27.0-rc.1`; `v0.27.0` is tagged
on `main` after merge.

### Added

- fli-notes: `NoteRecord` and its parts (`NoteKind` `note | ask | change`, `NoteChannel`, `NoteStatus`, `NoteScope`,
  `NoteTarget`, `NoteWhere`, `NoteProducer`, `NoteLinks`, `NoteForm`, `NoteExcerpt`, `NoteInput`, `ChangeInput`,
  `ResolveAskInput`, `NoteFilter`, `NoteState`), browser-safe in `note-record.ts` and on `@flivideo/core/contracts`.
  `NOTES_FILE` = `fli.notes.jsonl`, one record per line, append-only.
- `addNote(dir, input, opts?)`, `logChange(dir, change, opts?)` (the door log), `resolveAsk(dir, askId, input, opts?)`,
  `readNotes(dir)`, `scanNotes(roots, filter?, opts?)`, `notesFilePath`, `newNoteId`, `AddNoteResult`, `NotesRead`,
  `NotesScan`, `ScannedNote`, `NoteLineProblem`: locked (`fli.notes.jsonl.lock`, `takeLock`) appends that start a fresh
  line after a torn one, and never-throwing reads.
- Pure helpers: `snapshotChange(before, after, opts?)` (`full` / `excerpt` / `keys`, limit `NOTE_FULL_LIMIT` = 2000,
  context `NOTE_EXCERPT_CONTEXT` = 240), `noteStates(records)`, `matchesNote(record, filter, state?)`,
  `noteChannelOf(by)`, `noteRecordOf(input, id, at)`, `NOTE_ENTITY`.
- `Stamp` / `stampOf` are on `@flivideo/core/contracts` too.

### Changed

- Test guard also wraps `fs.appendFile`.

## v0.26.0 — 2026-10-29

Released from v0.26.0-rc.1 unchanged (merged to `main` after the overnight gates passed).

## v0.26.0-rc.1 — 2026-10-29

Release candidate for the overnight build (`flivideo/docs/briefs/overnight-2026-10-29-build-spec.md`, W3 + W7 + W8).
Consumers pin `github:flivideo/fli-core#v0.26.0-rc.1`; `v0.26.0` is tagged on `main` after merge.

### Added

- `edit` and `cast` video kinds (R11: a whole video is named after how it was made): `<name>-edit.<ext>` (FliEdit),
  `<name>-cast.<ext>` (FliCast), no variant. `-final` stays legacy-read only.
- `wholeVideoOwner(projectDir, video, file)` → `{ app, source }`, the one owner rule for whole-video files, with
  `WholeVideoApp` (`flicut | fliedit | flicast | flistudio`) and `WholeVideoOwner`. `audio` + `fli.cut.<video>.json` is
  FliCut's on evidence (flicut `pipeline.ts` `contractStem` writes `-audio-<arm>`); `part` is placed (only FliStudio
  `export.place` writes one).
- `updateBrandSettings(brandRoot, mutate, opts?)`: locked read-modify-write of `fli.brand.json`
  (`fli.brand.json.lock`), so FliHub and FliStudio never lose each other's change. `brandSettingsVersion(file)`: sha256
  of the file bytes, for optimistic concurrency.
- `takeLock` is exported.

### Changed

- `PublishExport.kind` gains `edit` and `cast`; `PublishExport.app` is `WholeVideoApp` (was `EditApp`).
  `EditApp` gains `flicast` (a `fli.cast.<video>.json` is an edit document).
- `exportApp(kind)` is the name-only half of the owner rule: `edit` → fliedit, `cast` → flicast, `overlay` →
  flistudio; `legacy` → `null` (was `fliedit`: a `-final` may be FliEdit's or FliCast's) and `part` → `null` (was
  `flicut`: no app writes one). Callers with the project use `wholeVideoOwner`.
- `window-state.ts` writes through `atomicWrite` / the new internal `atomicWriteSync` (hidden, unique temp file,
  removed on failure) instead of its own `<file>.<pid>.<ms>.tmp` rename (collided within a millisecond, no cleanup).
