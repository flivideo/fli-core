# API reference by area

Moved out of the README (18 Nov 2026) so the README stays a front door. Each section carries the version it was
written at; for the current shapes and closed sets, [schema-mirror.md](schema-mirror.md) is generated from the code and
wins over anything here, and `CHANGELOG.md` lists changes since v0.26.0.

## Exports

| Export                                                                                                                                                                                                                                                                                                                           | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Brand`, `readBrands(opts?)`, `resolveBrandRoot(brand, machine?, opts?)`, `brandFolderName(brand, machine?, opts?)`                                                                                                                                                                                                              | Brands from `~/.config/appydave/brands.json` (registry only). One bad entry is left out and listed in `skipped`, never sinking the rest. A brand root rewrites any `/Users/<anyone>` prefix to this machine's home (A5); `machine.brandRoots[key]` overrides it. `brandFolderName` is the root's basename (`guy-monroe` → `v-guy`)                                                                                                                                                                                                                                     |
| `ProjectIdentity`, `readIdentity(dir)`, `writeIdentity(dir, identity)`, `projectIntents(identity)`                                                                                                                                                                                                                               | `fli.studio.json` = `{ schema: 1, id, brand, code, name, createdAt, aspect?, languages?, shape? }`. Intents (B584): `aspect` `16:9` \| `9:16` \| `1:1`, `languages` ISO codes dominant first; `shape` `single` \| `shorts` \| `episodes` is a hint only (no behaviour yet; brains `video-as-code/project-folder-convention.md` §8). `projectIntents` fills the defaults (`16:9`, `["en"]`, `single`). Reads never throw (`null` / `valid` / `invalid`). Writes are atomic and refuse a different `id` or an unreadable existing file                                   |
| `parseProjectFolder(name)`, `projectFolderName(x)`                                                                                                                                                                                                                                                                               | `<code>-<slug>`: `a01-xmen` → `{ code: 'a01', slug: 'xmen' }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `parseRecording(name)`, `recordingFileName(x)`                                                                                                                                                                                                                                                                                   | `NN-S-slug[-TAGS].ext` → `{ chapter, segment, slug, tags, ext }` (FliHub's naming rules)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `parseVideoFile(name, videoName)`, `videoFileName(x)`                                                                                                                                                                                                                                                                            | `videos/<name>/<name>-<kind>[-<variant>].<ext>` — `flivideo-tour-audio-a100.m4a`; kinds `cut`, `audio-<treatment>`, `overlay-<variant>`, `part-<section>`; a legacy `-final` reads as `{ kind: 'legacy', tag: 'final' }` (R11, v0.25.0: `final` is no longer a kind — the final is calculated); anything else is `unknown-kind`. Needs the video name to split (names may contain kind words). No numbers (ruling "B only", 2026-09-22)                                                                                                                                |
| `parseVideoFolder(name)`, `videoFolderName(x)`                                                                                                                                                                                                                                                                                   | A video folder is its kebab name (`flivideo-tour`); legacy layout names (`first-edit`, `edits`, …) never parse as videos                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `parseAppFile(name)`, `appFileName(x)`                                                                                                                                                                                                                                                                                           | `fli.<app>[.<subject>].json` → `{ app, subject? }`. `project.json`, `meta.json`, `fli.json` are not app files                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `classifyProjectEntry(relPath, isDirectory?)`                                                                                                                                                                                                                                                                                    | Zone of a path in a project (`ProjectZone` — the values are in [docs/schema-mirror.md](docs/schema-mirror.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `projectLayout(projectDir)` / `projectLayoutPaths(projectDir)` (+ `…Sync`)                                                                                                                                                                                                                                                       | `'hub' \| 'legacy'`, self-healing (the maintainer 2026-09-23): `hub/recordings/` → hub; a top-level `recordings/`, `recording-transcripts/` or `transcripts/` → legacy; anything else (new, empty) → hub, so no marker folder is needed. `{ layout, recordings, transcripts }` — `hub/…` or legacy `recordings/` + `recording-transcripts/`; never merged                                                                                                                                                                                                                       |
| `listProjects(brandRoot)`                                                                                                                                                                                                                                                                                                        | Members (valid `fli.studio.json`), other folders, and the archive one level deep. Every collection is `scanned` with a `scannedAt` stamp or `unscanned` — never confused with empty                                                                                                                                                                                                                                                                                                                                                                                    |
| `resolveProject(brandRootOrListing, ref)`                                                                                                                                                                                                                                                                                        | Folder name, identity `id`, or a whole code → `found`; two or more matches → `ambiguous` with candidates; also `not-a-project`, `not-found`, `unscanned`                                                                                                                                                                                                                                                                                                                                                                                                               |
| `nextCode(listing, letter)`                                                                                                                                                                                                                                                                                                      | Next `<letter><NN>` after every live, other and archived code (archived ranges like `a01-a49` count whole); refuses when anything is unscanned                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `BrandSettings`, `readBrandSettings(brandRoot)`, `writeBrandSettings(brandRoot, settings)`                                                                                                                                                                                                                                       | `<brandRoot>/fli.brand.json` = `{ schema: 1, brand, colour, transcription?, gitignore?, publish?, youtube?, studioDefaults?, research?, speech? }` — `publish` is FliHub's old brand-config verbatim (loose), `youtube` the brand's playlist ids `{ activePlaylists, defaultPlaylists }`, `research` the brand's source switches `{ autocomplete? (absent = on), allowUnofficial? (absent = off) }` (v0.22.0); `speech` the language its videos are spoken in `{ language, particles? }`, loose (v0.55.0); `studioDefaults` = `{ category?, audience?, language?, aiUse?, paidPromotion? }` — the two disclosures absent = undecided, never guessed (v0.24.0)               |
| `MachineSettings`, `readMachineSettings(opts?)`                                                                                                                                                                                                                                                                                  | `~/.fli/machine.json` = `{ schema: 1, brandRoots?, labRoot?, apps? }`; missing → defaults (`labRoot` = `~/fli/lab`)                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `labPath({ brandRoot \| brand, project, app, subject? }, machine?)`                                                                                                                                                                                                                                                              | `<labRoot>/<brand folder>/<code>-<project>/<app>/[<subject>/]`. Pass `brandRoot` (from `resolveBrandRoot`): the folder is its basename. `brand` (`appydave` → `v-appydave`) is right only when the root is named `v-<key>`. Never touches the disk. **`resolveLabPath` (v0.9.0)** is the one to call when opening a project: it finds the lab by _code_, renaming a lab left under an old project name into place (FC-40)                                                                                                                                              |
| `OpenContext`, `OpenArgs`, `parseOpenArgs(argv, env?, opts?)`                                                                                                                                                                                                                                                                    | The open contract: `--brand`, `--project`, `--video` (and `--x=value`), then `FLIVIDEO_BRAND` / `FLIVIDEO_PROJECT` / `FLIVIDEO_VIDEO`; argv wins. Returns `{ context, missing }`. Pure                                                                                                                                                                                                                                                                                                                                                                                 |
| `resolveOpenContext(args, { brands, machine?, home?, requireVideo? })`, `OpenContextResult`                                                                                                                                                                                                                                      | Door 2 end to end: `parseOpenArgs(...).context` → `resolved` with an `OpenContext`, or a refusal saying why (the codes are in [docs/schema-mirror.md](docs/schema-mirror.md)). Read-only; never falls back to another project                                                                                                                                                                                                                                                                                                                                          |
| `placeWindow(saved, displays, opts)`, `loadWindow(key)`, `saveWindow(key, state)` / `saveWindowSync`, `trackWindow(win, key, opts?)`, `windowKey(app, role)`, `importWindowState(old, keyOf)`, `windowStatePath()`                                                                                                               | Windows reopen where they were left (the maintainer 2026-09-22): ONE store `~/.fli/window-state.json` (the real home, not `$HOME`) keyed `<app>/<role>` (`flicut/main`, `flicast/editor`, `teletubby/prompter`). A spot is kept while its title strip is grabbable on a current display; a monitor that is gone → centred on the main screen, clamped, never off-screen. `keepSize: false` restores position only. `trackWindow` saves after a move/resize settles and synchronously on close. Electron-free: pass `screen` displays and the `BrowserWindow`. Saves never throw |
| Result schemas: `ProjectListing`, `MemberProject`, `OtherFolder`, `ArchivedEntry`, `ResolveProjectResult`, `NextCodeResult`, `ReadIdentityResult`, `WriteIdentityResult`, `ReadBrandsResult`, `ReadBrandSettingsResult`, `MachineSettingsResult`, `ParsedOpenArgs`, … and the factories `scanned`, `validFile`, `readFileResult` | Every value a function returns has a zod schema exported under the same name as its type, so an app declares capability outputs with them instead of copying the shape                                                                                                                                                                                                                                                                                                                                                                                                 |
| `FliCoreError`, `InvalidFile`, `ProjectZone`, `IDENTITY_FILE`, `VIDEO_FOLDER_PATTERN`, …                                                                                                                                                                                                                                         | Shared error type, constants and small schemas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

**`parseRecording` is stricter than FliHub's `parseRecordingFilename`** (the working definition), in four places:
it rejects segment `0` (`01-0-intro.mov`), an empty slug (`01-1.mov`) and uppercase in the slug (`01-1-Intro.mov`),
and it reads a zero-padded segment as a number, so `01-01-intro.mov` rebuilds as `01-1-intro.mov`. Pinned in
`test/naming.test.ts`.

Name builders (`…FileName`, `…FolderName`) and `labPath` throw `FliCoreError` on input they must not turn into a
name. Readers and resolvers never throw: they return typed results.

## The agent-drivable layer (v0.7.0)

Every Fli app gives agents the same surface as FliCast (checklist:
`the FliCast repo's docs/agent-drivable-reference.md`). The app keeps its handlers; fli-core holds the
contract, the fence, the codes, the spec and the page, so no app hand-rolls them.

```ts
const CAPS = defineCapabilities({
  'project.empty-trash': defineCapability({
    kind: 'command',
    input,
    output,
    sideEffects: 'destructive',
    idempotent: true,
    confirmationRequired: true,
    failureModes: ['confirm-required'],
    humanOnly: true,
    description,
  }),
});
const CODES = defineFailureCodes({ 'confirm-required': -32002 }); // suite names keep their numbers
const gate = authorize('project.empty-trash', CAPS['project.empty-trash'], 'agent:claude', input); // → forbidden
```

- **Contract and fence**: `defineCapability` / `defineCapabilities`, `authorize(name, contract, principal, input)`.
  Principals are `human[:surface]`, `agent:<name>`, `app:<name>` (fenced as an agent), `cli`, named in the `x-fli-principal` header. `humanOnly` is
  `true` or `{ when(input), note }` (a dry run open to agents, `apply: true` a person's). The fence guides
  cooperating agents; the bearer token is what keeps other machines and web pages out.
- **Refusals are data**: `SUITE_FAILURE_CODES` keeps the numbers FliCast published; `defineFailureCodes` adds an
  app's own and throws on a clash; `assertAppendOnly` pins a published table. Typed details: `SUITE_REFUSAL_DETAILS`.
- **Discovery**: `controlFilePath(app)` (`~/Library/Application Support/<app>/control.json`), `writeControlFile`
  (0600), `readControlFile` (`live` / `stale` when the pid is gone / `absent` / `invalid`), `bearerMatches`.
- **Spec and door**: `toOpenRpc(...)` + `openRpcText` for a committed `api/openrpc.json`; `answerJsonRpc(body, seam,
{ codes })` answers JSON-RPC 2.0 with `data.failureMode` on every error; `refuseNotifications: true` answers a
  request with no `id` with −32600 instead of running it unheard (v0.23.0).
- **Page**: `renderApiPage(doc)` is the read-only reference; `renderApiPage(doc, { console: { rpcPath } })` is the
  console — pick a verb, fill the fields, fire it as a principal, see the answer (human-only verbs refuse in front of
  you). `console.dryRun: true` adds a Dry run box (v0.7.1). v0.23.0: `console.dryRunDefault` ticks it from the start,
  `console.undoBy: 'history.undoBy'` puts an Undo (this console's principal, n 1) beside every applied write, and
  `surface: { generatedAt, consoleHint }` adds the "which copy" banner — CONSOLE / LIVE — THIS MACHINE / SNAPSHOT,
  worked out at load. All three are opt-in; a page rendered without them is byte-identical. Self-contained, light-only.
- **Lifecycle**: `LIFECYCLE_CAPABILITIES` (`system.status`, `system.quit`, `system.restart`; `force` is human-only;
  a busy app refuses `app-busy`) and `appScriptArgs(verb, open?)` for driving `scripts/app.sh` from outside.

## Asking FliTools for a transcript (v0.8.0)

FliTools (`flivideo/flitools`) is the one transcription service. Apps call it through this client, never
their own engine: `transcribeQueued(path, { app, project })` queues a recording (FliTools writes `json`/`srt`/`txt`
beside it), `transcriptFor(path, { app })` says whether a current transcript exists, `transcriptJobs({ project },
{ app })` reads the app's own queue. Each answers `ok`, `refused` (FliTools' named refusal) or `unavailable` (not
running) — never a throw. Node only: it reads FliTools' control file.

**Waiting for a job (v0.43.0).** One helper for every family: `runJob('audio' | 'face' | 'listen' | 'transcribe',
params, { app, timeoutMs?, pollMs?, onProgress? })` submits and polls until the job is done. `submitAndWait` and
`waitForJob` take the verbs yourself. A failed job answers `refused` / `job-failed`; one that runs out of time
`refused` / `job-timeout`; both carry the last job view in `details`.

## Folder access — one pattern for every app (v0.10.0)

The maintainer approved it on 2026-09-24. Wherever an app shows a location, it shows two quiet icons right after it, in this
order: FliHub's outline **folder** ("Open in Finder") and **`>_`** ("Copy full path"). They stay hidden until the
line or row is pointed at, and are visible on touch screens and on keyboard focus. A copy confirms with a tick in place
of the icon for about a second, not a toast. A file opens Finder with the file selected. Clicking an icon never opens
the row.

The server half is `revealPath(abs, { roots })`. It opens a folder, or a file selected (`open -R`), and only inside
the roots the app passes (a brand root, a project), with links resolved. It answers `revealed` or `refused` with a
reason. A reveal raises a window on the person's screen, so make the capability that calls it ★ human-only. Each app
draws the icons in its own stack (there is no shared UI code): the icon, the words and the behaviour above are the
shared part.

## The word store (v0.11.0)

The maintainer ruled on 2026-09-24 that names, spelling rules and filler lists live in one store that FliStudio owns and every
app reads ("FliCut just uses the information. That way, the other tools can also use it"). It is one file,
`fli.words.json`, at up to three levels: **global** (`~/.config/appydave/`, may be empty), **brand** (`v-<brand>/`) and
**project**. A lower level wins on the same key and can turn off an entry it inherits.

`readWords({ globalFile, brandRoot, projectDir })` reads and merges them. It is a plain file read that never throws,
and a file it cannot use counts as empty. `vocabularyOf(words)` gives the names to hint to a transcriber;
`fillersOf(words, lang)` gives the fillers and the words that are never fillers. Corrections made inside an edit stay
in the edit: nothing here rewrites a transcript.

**Writing (v0.14.0+).** Every write goes through one function, `changeWordsFile(file, change)`: under a lock file beside
it (`fli.words.json.lock`) it re-reads the file, applies the pure `addWord` / `removeWord` to what is on disk now, and
writes atomically, so two writers never lose each other's entry. `addWordAt` / `removeWordAt` wrap it for one file;
`rememberWord(level, { globalFile, brandRoot, projectDir }, entry, by)` picks the file by level — `'project'` is
"remember for this video". FliStudio's `words.add` uses it; an app with no FliStudio running calls it directly, so
the rules are the same either way. A name sent with `merge: true` (v0.15.0) is "remember", not "set": the level's
existing mishearings and spelling for that term are kept and the new ones added, under the lock — so a caller never
merges by hand. An unusable file is refused (`unusable-file`), never overwritten; a held lock waits
up to 3 s then answers `busy`. The pattern across words, brand settings and resources is written up once in
`flivideo/docs/shared-data-levels.md`.

Every entry carries a **`Stamp`**, `{ at, by }`, where `by` is the principal the change came through (`human:ui`,
`cli`, `agent:<name>`, `app:<name>`). That is the answer to "who changed this, and when". It is a separate export so other stores
can adopt it.

## Video resources (v0.12.0)

Everything that belongs to a video: launch titles and thumbnails (many candidates, some chosen), description,
chapters, keywords, Skool links, affiliate slots, artefacts and private provenance. The design is flivideo
`docs/briefs/video-resources-model.md` (The maintainer approved the thin slice on 2026-09-27). It is one file,
`fli.resources.json`, with the same shape at global, brand and project level. The **registry** of kinds and groups is
data at every level, and a lower level wins or turns a row `off`. The resources themselves live at project level, each
with a `video`.

`readResources({ globalFile, brandRoot, projectDir })` merges the registry and returns the project's resources. It is a
plain file read and never throws. Only FliStudio writes the file, using the pure edits `addResource`, `updateResource`,
`tagResource`, `setResourceStatus` (which applies the choosing rules), `removeResource`, `addRegistryRow` and
`removeRegistryRow`, then `writeResourcesFile`.

Code knows only the value types (`ResourceValue`) and the choosing rules (`ResourceChoose`). A kind with no row is still
stored and falls into `other`. Every resource carries `added` and `changed` `Stamp`s.

## Transcription providers per level (v0.13.0)

`TranscriptionChoice` = `{ fast?, editGrade? }`, plain provider names (FliTools owns the list). It is optional on
`BrandSettings` (`fli.brand.json`) and on `ProjectIdentity` (`fli.studio.json`), so a rewrite of either file keeps it.
FliTools reads the levels (its own global `flitools.json` → brand → project); FliStudio's Settings → Transcription
writes the brand and project levels and sets the global one through FliTools' `config.set`.

## J / K / L — the shared speed keys (v0.16.0)

The maintainer (2026-10-05): J / K / L "feels like a global system... it probably should be part of Core." Lifted from FliCut
and FliCast unchanged; pure and browser-safe (`@flivideo/core/contracts`). Each app binds the keys itself.

| Export                                        | What                                                                                                                                                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FORWARD_SPEEDS`                              | The ladder J / L climb: `0.25 0.5 0.75 1 1.5 2 2.5 3 3.5 4`                                                                                                                                                             |
| `jkl(state, 'J' \| 'K' \| 'L')`               | the maintainer's ruling d06 (2026-09-27): L paused → 1×, else one step faster (ceiling 4×); J paused → 0.75×, else one step slower (floor 0.25×); K → 1×, playing stays (a reverse stops). Both forward. Off-ladder counts as 1× |
| `shuttle(state, action)`, `MAX_SHUTTLE`       | The NLE shuttle (FliCast, FliEdit, FliCut's ⇧J): `playForward` / `playBackward` double to ±8×, `stop`, `togglePlay`                                                                                                     |
| `shuttleLabel(playing, rate)`, `ShuttleState` | The badge (`❚❚ 1×`, `▶▶ 2×`, `◀ 1×`) and the `{ playing, rate }` shape (signed rate)                                                                                                                                    |

### The speed control — `speedWindow()` and `@flivideo/core/ui` (v0.32.0)

The maintainer (2026-11-04): "3 visible everywhere." One control for every player, so it lives here.

| Export                                      | What                                                                                                                                                                                                                        |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `speedWindow(ladder, current, visible = 3)` | Pure. The rungs on show, centred on `current`, pinned (not shrunk) at 0.25× / 4×; `canBack` / `canForward` for the chevrons. An off-ladder rate snaps to the nearest rung with `exact: false`                               |
| `SpeedControl` (`@flivideo/core/ui`)        | `[‹] [0.75x] [1x] [1.5x] [›]`. Props: `value`, `onChange`, `visible`, `ladder`, `disabled`, `triage`, `trailing`, `className`, `data-testid`. Controlled; **binds no keys** (J / K / L stay in each player through `jkl()`) |
| `@flivideo/core/ui/speed.css`               | Optional. Class hooks `fli-speed`, `fli-speed__rate`, `fli-speed__edge`, `is-active`, `is-disabled`; colours via `--fli-speed-bg / -fg / -active-bg / -active-fg / -border / -hover-bg / -disabled-fg / -focus`             |

Chevrons step the _rate_ one rung, exactly like J / L; the window follows. Keys live in tooltips (`speedTip()`, `tip()`), never
inline. `react` (`^18 || ^19`) is an **optional peer dependency**, needed only by apps that import `./ui`. `ui/` is the one
folder allowed to import react: `test/architecture.test.ts` fails if anything else does, or if anything outside `ui/` imports it.

## Ready for YouTube — the Publish rules (v0.17.0)

the maintainer's four rulings (2026-10-05, mock https://claude.ai/artifact/9hLAvSeF9b6DJWEX3yMEmP): the final video is a
**marker**, not a copy; **video, audio and captions are resource kinds** (`CORE_KINDS`, merged into every registry
with `from: 'core'`, `choose: 'one'`; a file row may restyle them); final thumbnails live in
`<project>/resources/<video>/`; marking published records the **YouTube id**.

| Export                                                                   | What                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `publishReadiness(facts)`                                                | Pure. The app gathers `PublishFacts` (the video's exports with their `.srt`, the edit files, the resources, YLO's `launch.json` via `launchFacts`) and gets nine `PublishRow`s — video, audio, captions, thumbnail, title, description, chapters, studio, published — each with `state`, `value`, `file`, `by` and a one-line `why` |
| `PublishState`                                                           | `set` (a person's choice) · `suggested` (an agent's or the CLI's choice) · `inferred` (a rule: `by` is `rule:<id>`, `PUBLISH_RULES`) · `default` · `missing` · `stale`. `ready` counts the first four; `suggestions` counts `suggested` + `inferred`                                                                                |
| `promoteFile(file, { kind, video, path }, registry, by)`                 | The marker: that file's resource becomes `chosen` (added if new); the previous chosen goes back to `candidate`                                                                                                                                                                                                                      |
| `markPublished(file, video, youtubeId, by)`                              | The chosen video becomes `published` with `meta.{youtubeId, url, publishedAt}`; the video's other chosen resources go `published` too. `NoFinalVideo` without a final                                                                                                                                                               |
| `publishedVideos(resources)`                                             | The hook for later steps (post-publish posts, related-videos linking): every published video, newest first                                                                                                                                                                                                                          |
| `acceptableRows`, `isPersonChoice`, `parseYoutubeId`, `AUDIO_TREATMENTS` | Helpers                                                                                                                                                                                                                                                                                                                             |

v0.19.0: an export may carry a `source` ("generated render", "placed file") that the rows name instead of guessing an app from the file name; a `part` or `overlay` is never inferred as the final.

The rules: a choice wins; the video is the newest export of the newest edit (stale if the edit changed after it);
captions come from the same export with a matching length; YLO texts made before the final video are stale; the rules
never choose a thumbnail or the visibility.

## Video structure — zones, parts, series, renders, `.gitignore` (v0.18.0)

Workstream C part 1 of the video-structure plan (brains `video-as-code/video-structure-composable-rendering-plan.md`
§4C), with the workstream B rulings (2026-10-05). Nothing here moves a file or changes FliCut.

| Export                                                                                                                                                       | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `classifyProjectEntry`, `describeProjectEntry(relPath, isDirectory?)`                                                                                        | New zones: `motion` `overlay` `voice` `avatar` `script` `framing` `assembly` (FliCut's `first-edit/`, or `edit/`) `renders` (`-renders/`); `cast` stays. `describeProjectEntry` adds the tier (`authored` `input` `generated` `regenerable` `output`) and, under `overlay/`, `video` / `variant` / `role` (`chapter` is the deprecated alias). `overlay/<video>/beats.json` and `framing.json` are authored; `overlay/<video>/<variant>/spec.json` is generated (R9, v0.25.0: keyed by video; `overlayPaths(projectDir, video, variant?)` builds them); `first-edit/<x>/work/` is regenerable                                                                                       |
| `part` video kind, `VideoPart`                                                                                                                               | `videos/<name>/<name>-part-<intro\|body\|outro>.<ext>`. No app writes one (FliStudio `export.place` copies it in), so `exportApp('part')` is `null` (v0.26.0; was `flicut`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `cloneFile(source, dest)`                                                                                                                                    | A copy-on-write clone (APFS `clonefile`, like `cp -c`), a plain copy where the volume has none; never overwrites (`EEXIST`). For `export.place` of a `part`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `SERIES_CAPABILITIES`, `listSeries`, `readSeries`, `createSeries`, `changeSeries`, `addSeriesMember`, `removeSeriesMember`                                   | `series.*` over `<brand root>/series/<id>/fli.series.json`: members are named by project `id` (not folder), ordered, never listed twice. Writes are locked + atomic. `fli.studio.json` is unchanged and `ProjectIdentity` stays **non-strict** (it strips unknown keys): series membership lives in the series file, so identity needs no new key, and passing unknown keys through would widen the exported type with an index signature for every app                                                                                                                                                                                                                             |
| `GROUP_CAPABILITIES`, `listGroups`, `readGroup`, `createGroup`, `changeGroup`, `addGroupMember`, `removeGroupMember`, `groupIdOf`, `groupAsSeries` (v0.37.0) | `group.*`: a named list of projects in one brand, `ordered: true` (numbered, optional label per project; a screen may call it a Series) or `false`. New groups live in `<brand root>/groups/<id>/fli.group.json` (loose: a newer field survives an older writer); the older `series/<id>/fli.series.json` files are read in place as ordered groups (`home: "series"`) and written back only in their own shape (name and projects). An id is unique across both folders. A project is in at most one ordered group (a rule kept from the series design so a reader such as Story Pilot never guesses); unordered groups have no limit. `series.*` are now the older names of these |
| `adoptIdentity(dir, input?)`                                                                                                                                 | `project.adopt`: keeps an identity\'s `id` on a re-run (`kept`), updates `code` / `name` / intents under the same `id` (`updated`, e.g. `a05` → `b05`), creates one with a given or fresh `id`, refuses a different `id`                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `rendersPath`, `rendersOf`, `clearRenders`, `FOLDER_HEAVY`                                                                                                   | R2: `<project>/-renders/<tool>/`. `rendersOf` is size per tool; `clearRenders(projectDir, { tool? })` empties it like trash (never follows a link; keeps `-renders/`); `FOLDER_HEAVY` is FliStudio\'s `TRASH_HEAVY` (hidden under 1 MB, amber over 500 MB). `labPath` / `resolveLabPath` are **deprecated**, kept only to find an old `~/fli/lab` for the migration                                                                                                                                                                                                                                                                                                                 |
| `renderGitignore`, `checkGitignore`, `gitignoreRender(brandRoot, { check? })`                                                                                | `gitignore.render`: one generated block between `# >>> BEGIN generated by fli gitignore.render` and `# <<< END generated`; hand rules outside it are untouched; deterministic, no machine text. Overlay in `fli.brand.json` `gitignore: [{ pattern, reason, note? }]`. `--check` writes nothing: `ok` / `drift` / `no-block` / `broken-markers`, plus the committed files the rules now ignore                                                                                                                                                                                                                                                                                      |
| `recipePathWarnings`, `recipePathWarningsIn(projectDir)`                                                                                                     | The ingest rule: a recipe may only reference paths inside its own project. Finds absolute, `~/`, `file://` and `../`-escaping paths in `overlay/**` and `framing/**` JSON                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

## Whole videos and one owner rule (v0.26.0)

A whole video an app made is named after **how it was made**, never "final" (R11). Changes since v0.25.0 are in
`CHANGELOG.md`.

| Export                                                                         | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `edit` and `cast` video kinds                                                  | FliEdit's export is `<name>-edit.<ext>`, FliCast's `<name>-cast.<ext>`; neither takes a variant. `-final` still reads as `legacy` and still cannot be written                                                                                                                                                                                                                                                                                                                                                                                                           |
| `WholeVideoApp`, `WholeVideoOwner`, `wholeVideoOwner(projectDir, video, file)` | The ONE owner rule, `{ app, source }`. 1 · by kind, confirmed by the decision file: `cut`/`audio` + `fli.cut.<video>.json` → flicut, `edit` + `fli.edit.…` → fliedit, `cast` + `fli.cast.…` → flicast, `overlay` → flistudio ("Overlay Pilot render"); the kind without its file → "placed file". 2 · a legacy `-final`: exactly one of `fli.edit`/`fli.cast` → that app; both → `app: null`, "two candidates: fliedit, flicast". 3 · otherwise `-renders/` or `motion/` → "generated render", else "placed file". 4 · `part` and unknown → "placed file". Never throws |
| `exportApp(kind)`                                                              | The name-only half of the rule: `cut`/`audio` → flicut, `edit` → fliedit, `cast` → flicast, `overlay` → flistudio; `legacy`, `part` and null → `null` (ask `wholeVideoOwner`). `PublishExport.kind` gains `edit`/`cast`, `PublishExport.app` is `WholeVideoApp`, `EditApp` gains `flicast`                                                                                                                                                                                                                                                                              |
| `updateBrandSettings(brandRoot, mutate, opts?)`, `UpdateBrandSettingsResult`   | The one write path for `fli.brand.json` (W8): under `fli.brand.json.lock` it re-reads, applies `mutate` (sync or async; `null` when absent; a throw releases the lock and rethrows), writes atomically and answers the written `version`. Refuses `busy`, `unusable-file` (never overwritten), `invalid-input`, `io-error`                                                                                                                                                                                                                                              |
| `brandSettingsVersion(file)`                                                   | sha256 (hex) of the file's bytes, for optimistic concurrency: hand back the version you loaded; a different one means the file changed elsewhere. Absent → `null`                                                                                                                                                                                                                                                                                                                                                                                                       |
| `takeLock(lock, waitMs, staleMs)`                                              | The suite's lock file (`wx` create, waits, breaks a stale lock), now exported                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

## Safe save (Unreleased, for v0.57.0)

Only a missing file means "empty"; anything else refuses (architecture survey AS-07).

| Export | What |
| --- | --- |
| `atomicWrite(target, content)`, `atomicWriteSync` | Temp file beside the real file, then rename. Keeps the file's mode, writes through a symlink (the link stays a link), removes the temp on every failure |
| `readJsonFile(file, schema)` | Never throws: absent → `null`, unusable → `{ kind: 'invalid', path, reason, message }`, else `{ kind: 'valid', path, value }` |
| `readJsonOrDefault(file, schema, fallback)` | Absent → `fallback()`; unusable → throws `UnusableFileError`; else the value. For every read that is followed by a write |
| `UnusableFileError`, `unusableFileMessage(invalid)` | `code: 'unusable-file'`, `path`, `reason`, `detail`; the message names the file and says "fix or move <path>; nothing was written" |

## Selection (v0.54.0)

One feature for every app's window; start it once, no screen is wired.

| Export | What it does |
| --- | --- |
| `watchSelection(window, { copy, copyOnSelect, onSelection, within })` (`/selection`, browser) | A click that ends a drag-selection (or a Shift-click stretching one) never reaches the app. Newly highlighted words are copied if `copyOnSelect()` says so. `onSelection` reports the highlight as it comes and goes. Inputs and edit boxes are left alone. Returns the way to stop |
| `selectionPointer(selected, page)` (`/selection`) | The highlight as Point and tell's `open` (nearest `data-note-target`, else the page) and `position` (`unit: 'selection'`, characters, a label with the words) |
| `readSelectionSetting(home?)`, `writeSelectionSetting(setting, home?)`, `selectionSettingPath(home?)`, `SelectionSetting` | The per-person setting in `~/.config/flivideo/selection.json`; no file = copy on select on |

## Notes capture (Unreleased, for v0.57.0)

fli-notes v2's ⌘⇧ hold-and-click gesture and the `data-note-target` convention, from FliStudio and FliCut (both built
it on 1 Nov 2026). `@flivideo/core/notes`, browser-safe. The note box itself stays in each app. Where the two apps
differ, an option says which way; the defaults are FliStudio's.

| Export | What it does |
| --- | --- |
| `stepNoteGesture(state, event, options?)`, `NOTE_GESTURE_IDLE`, `isNoteGestureArmed`, `isNoteGestureHeld` | The gesture as a pure reducer: `keydown`/`keyup`/`move`/`blur`/`hidden`/`sticky`/`pick`. Returns the same object when nothing changed. Options: `spoil` (`both` / `either`), `modifierKeyReadsFlags`, `blurEndsSticky`, `pickEndsSticky` |
| `clickAction(state, { type, onTarget, own?, button? })` | `pass` / `swallow` / `pick` for one event of a click (`NOTE_SWALLOWED_EVENTS`): held swallows everything, sticky only a target, own UI never |
| `installNoteGesture(host, { targetOf, isOwn?, onHover, onPick, onArmed?, …options })` | The gesture on a window-like host (capture phase, DOM-free); returns `dispose`, `setSticky`, `isArmed`, `state` |
| `parseNoteTarget(raw, options?)`, `noteTargetOf(el, options?)` | `entityType:entityId` (first colon splits) and the full target (`field`, `region`, `label`, `words` ≤ 500). Options: `trim`, `idless` (an id for a target with none), `label` (`as-written` / `tidy`), `ariaLabel` |
| `noteEditId(dir, fallback)` | FliCut's id for an id-less target: the open edit's file name |
| `describeNoteTarget(t, { names?, quoted? })`, `noteTargetDetail(t)` | `word “hi”` / `cut · 0.42 s removed`; the heading tail ` · field · region` without what the label already says |
| `noteTargetElement(node, { own?, mustParse?, … })`, `noteWhereOf(el)` (DOM) | The nearest target element (never inside own UI); `data-note-project` / `data-note-video` from it or an ancestor |

## Point and tell

A person marks a moment in an app, says what's wrong and sends it to a live Claude conversation they choose. The message is saved on a
note first. How an app adopts it, and the rule that a send only ever starts from a person's action: [`docs/point-and-tell.md`](docs/point-and-tell.md).

## fli-notes — notes, asks and changes (v0.27.0; life states v0.28.0)

A lasting record of what a person or agent **noticed** (`note`), **asked for** (`ask`, open until done) or **changed**
(`change`, written by the app at the door). One JSON record per line in `fli.notes.jsonl`: the project folder for a
project, the app's own data folder for the app itself. Append-only under `fli.notes.jsonl.lock`; history is never
rewritten. No ratings, three kinds only, never in `fli.status.json`.

Every record is `live` until a settle line moves it to `done`, `used` (what it fed into, `links.to`), `stale` (why,
`text`) or `replaced` (the newer record, `links.to`). Readers answer `live` by default; `{ history: true }` gives the
whole file. v1 files read unchanged (an ask's `open` → `live`, `done` → `done`). Field names are app-neutral; `where`
takes any string key. Refusals are names (`NOTE_REFUSALS`), each app keeps its own numbers. v2 brief:
`flivideo/docs/briefs/fli-notes-v2-quiet-capture-and-lab-2026-11-01.md`. Brief:
`flivideo/docs/briefs/fli-notes-suite-record-2026-10-31.md`.

| Export                                                                                                                                                                     | What                                                                                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NoteRecord`, `NoteKind`, `NoteTarget`, `NoteWhere`, `NoteLinks`, `NoteFilter`, `NoteState`, `ChangeInput`, `ResolveAskInput`, `LifeState`, `SettleInput`, `NOTE_REFUSALS` | The shape (also on `@flivideo/core/contracts`, browser-safe). `by` is a `PrincipalName`; `text` is the human's words verbatim (on a change: the `because`)                                                                                       |
| `addNote(dir, input, opts?)`                                                                                                                                               | Append a note / ask / change; fills `schema`, `id` (`n_…`), `at` and `channel` from `by`. Never creates a project folder (`createDir` for an app data folder). Refuses `invalid-input`, `notes-busy`, `io-error`                                 |
| `logChange(dir, change, opts?)`                                                                                                                                            | The door log: one `change` with before/after sized by `snapshotChange` (whole when small; an excerpt with the actual words, start offset and line for long text; only changed keys for a large object). Optional `because`, `session`, `answers` |
| `settleNote(dir, id, { by, state, reason?, to?, session? })`                                                                                                               | Settle any record: a new `change` targeting it (`entityType: 'note'`, `field: 'state'`, before → after). `stale` needs `reason`; `used` / `replaced` need `to`; `live` re-opens. Refuses `invalid-input`, `note-not-found`, `already-settled`    |
| `resolveAsk(dir, askId, { by, change?, because? })`                                                                                                                        | v1 alias: settle an ask to `done` (`change` → `links.to`). Refuses `not-an-ask` too                                                                                                                                                              |
| `readNotes(dir, filter?)`                                                                                                                                                  | `live` records by default (`{ history: true }` for every line, `state` to pick states) and `states` for every record; `exists` tells no file from an empty one, bad lines listed in `invalid`                                                    |
| `scanNotes(roots, filter?, opts?)`                                                                                                                                         | Matching records under project / brand / estate roots (to depth 4, never into a project's subfolders), each with its folded `state`; unreadable folders listed in `errors`                                                                       |
| `noteStates(records)`, `matchesNote(record, filter, state?)`                                                                                                               | The pure fold (`life`, reason, pointer, `answeredBy`) and filter behind the above                                                                                                                                                                |

## MCP tools and served skill (v0.50.0)

`@flivideo/core/mcp`, Node only. How an app adopts it: the README's
[MCP section](../README.md#mcp-tools-and-served-skill-one-source).

| Export | What |
|---|---|
| `toMcpTools(doc, { app, interaction?, provenShapes? })`, `mcpToolName`, `mcpToolsText`, `statusToolName`, `McpTool`, `McpToolSet` | One tool per verb (`.` → `_`). No tool for a person-only verb or an old name (`deprecated`, `x-alias-of`). Description = summary, permission rule, refusals. Hints from `x-side-effects` / `x-idempotent`; `anthropic/requiresUserInteraction` where `x-confirmation-required`; `outputSchema` only for proven object results. Throws on a name clash or a full name over 128 characters |
| `renderVerbReference`, `buildSkill`, `writeSkill`, `loadSkillProject`, `SkillOptions`, `SkillConfig` | The generated files: a reference file per family, the verb table in `SKILL.md`, the tool list |
| `checkSkill`, `problemText`, `SkillProblem`, `SkillRule` | The drift check: `generated-stale`, `unknown-verb`, `alias-used`, `bad-example`, `raw-route`, `stamp-stale`, `frontmatter`, `too-big` |
| `stampSkill`, `staleStamps`, `contractOf`, `verbFingerprint`, `SkillLock` | `skill/skill.lock.json`: the contract each mentioned verb had when the prose was last read |
| `createMcpServer(o)`, `serveStdio(server, io?)`, `McpServerOptions` | The stdio adapter, both protocol eras. Methods: `server/discover`, `initialize`, `ping`, `tools/list`, `tools/call`, `skills/list`, `skills/get`, `resources/list`, `resources/read`. Skill digests are computed from disk as served |
| `parseFrontmatter`, `SKILL_CONFIG_FILE`, `SKILL_LOCK_FILE` | The strict reading of a `SKILL.md`'s front matter; the two files in `skill/` that are never served |
| `MCP_STOP_PERSON_ONLY`, `MCP_STOP_ON_WORD`, `MCP_DEFAULT_RPC_PATH` | What a `forbidden` answer tells the agent; the route when a manifest names none |
| `setupHooks(root)`, `HOOKS_DIR` | `fli-skill hooks`: `core.hooksPath` in the checkout's own git config; never fails an install |
| `assertOneSource`, `assertMcpDrives` (on `/testing`) | The same check inside an app's tests; the adapter reaches the app's seam |

## Data shapes

Every exported schema, generated from the code with file:line anchors: [docs/schema-mirror.md](docs/schema-mirror.md)
(verify with `dev-team:schema-mirror`'s `verify_mirror.py docs/schema-mirror.json`).

## Develop

```bash
npm install
npm test              # vitest + v8 coverage; fails below 90% lines
npm run typecheck
npm run lint          # eslint, zero warnings; src/ may import only relative modules, zod and node:*
npm run format:check
npm run build
```

**Tests never touch the live estate.** Every fixture tree is built in a temp directory under `os.tmpdir()` and removed
after the test, and every test file runs with `HOME` pointed at an empty temp directory, so no default path can reach
the real `a video-projects folder`, `~/.config/appydave` or `~/.fli`.

## License

MIT

## Colour fallback (v0.47.0)

FliTools owns the colour rule (`video.colourplan`, `video.verify`). This is what an app runs when FliTools cannot be
asked: everything made is SDR BT.709 and tagged so. The app carries a `colour-fallback` warning and gates the output
(`colour-check-failed`).

| Export | What it does |
| --- | --- |
| `describeColourStream(stream)` | ffprobe's stream → `{ kind: hlg\|pq\|wide\|sdr, matrix, transfer, primaries, range, pixFmt }`, missing tags filled as players fill them |
| `writeColourPlan(source, dir)` (main entry) | `{ toVideo, toRgb }` filter chains; writes the `.cube` into `dir` when one is needed |
| `colourLut(source)`, `colourChains(source, lutPath)` | The same, pure: the table's file name and text, and the chains for a written table |
| `checkColourOutput(source, stream, name, video\|still)` | `{ ok, mismatches }` for a probed output |
| `probeColourStream`, `probeSourceColour`, `verifyColourFile` (main entry) | Take a `ColourProbeRunner` `(args) => Promise<{ code, stdout }>`: the app's own ffprobe |
| `colourFallbackWarning(app, why)`, `COLOUR_FALLBACK`, `COLOUR_CHECK_FAILED` | The warning sentence, its prefix and the refusal code |
| `SDR709_TAG_FILTER`, `SDR709_FROM_RGB_FILTER`, `SDR709_ENCODE_ARGS`, `colourTintFilter(hex, opacity)` | Tagging, sRGB pictures into video, the encoder's flags, a BT.709 tint |
| `colourProbeArgs`, `parseColourProbe`, `convertToSdr709`, `COLOUR_METHOD` | The pieces: probe arguments and answer, one LUT point, the method's version (for cache keys) |

## YouTube mirror (read side)

A local copy of a brand's channel, playlists with members and public videos, at `<mirrorRoot>/<brandKey>/` (`channel.json`,
`playlists.json`, `avatar.jpg` (the channel picture, v0.21.0), `videos/<id>/metadata.json` + `thumbnail.jpg`, `sync.json`). YouTube stays the truth; apps read the copy.
Design: `flivideo/docs/youtube-channel-architecture.md`.

| Export                                                                                       | What it does                                                                                                       |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `syncYouTubeChannel({ mirrorRoot, brandKey, channel: {id}\|{handle}, apiKey, fetch?, by? })` | Refresh one brand: `synced` / `failed` (record says why; last good files kept) / `busy`. Records quota units spent |
| `readYouTubeChannel`, `readYouTubePlaylists`, `readYouTubeSync`, `readYouTubeVideos`         | Read the copy; never-synced → `null` / empty                                                                       |
| `YouTubeReader`                                                                              | The read-only Data API v3 client (API key; If-None-Match on playlist members)                                      |

## Events (v0.48.0, roll-up v0.49.0)

How to wire an app: the README's [Events](../README.md#events) section. Exports are listed in `CHANGELOG.md` under
v0.48.0.
