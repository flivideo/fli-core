# @flivideo/core

**The shared rules of a FliVideo video project, in one small library every Fli app consumes** — so FliStudio, FliHub,
FliCut, FliCast, Teletubby, FliEdit and FliTools agree on what a project is without copying each other's code.

```ts
import { readBrands, resolveBrandRoot, listProjects, parseProjectFolder } from '@flivideo/core';

parseProjectFolder('a01-xmen'); // → { code: 'a01', slug: 'xmen' }
```

It knows where a brand's projects live on a machine, what makes a folder a project (`fli.studio.json`), how the project
layout and file names work, where an app keeps working files outside the project, and how an app is told which brand
and project to open. It also holds the suite's shared agent-drivable layer (capability contracts, the human-only fence,
failure codes, OpenRPC and the API page) and the `describe/1` document an app answers at `/describe` and draws at `/map`.
It holds no business logic and no app code.

- TypeScript, ESM, strict. Every shape is a [zod](https://zod.dev) schema with the type inferred from it. The only
  runtime dependency is `zod`; `react` is an optional peer, needed only by the UI entry point.
- Readers and resolvers never throw: they return typed results. Name builders throw `FliCoreError` on input they must
  not turn into a name.

## Install

Pin a tag. Never use a `file:` path.

```json
{ "dependencies": { "@flivideo/core": "github:flivideo/fli-core#v0.42.0" } }
```

The package builds itself on install (`prepare` runs `tsc`), so the git dependency ships `dist/` without committing it.
From a tagged release an app can pin the ready-built tarball instead, which builds nothing on install: see
[Releasing](#releasing).
**Needs:** Node (see `engines` in `package.json`).

## Entry points

| Import                                 | For                                                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `@flivideo/core`                       | The whole library. Reads the disk, so it will not bundle for a browser                                             |
| `@flivideo/core/contracts`             | Browser-safe: the agent-drivable layer and the pure naming parsers, no `node:*` in its graph                       |
| `@flivideo/core/selection`             | Browser: select is not click, copy on select, the highlight as a pointer (needs a DOM)                             |
| `@flivideo/core/notes`                 | Browser: fli-notes capture, the ⌘⇧ hold-and-click gesture and the `data-note-target` parse (pure; DOM optional)    |
| `@flivideo/core/ui` · `./ui/speed.css` | Shared React UI (the speed control); the only entry that imports `react`                                           |
| `@flivideo/core/serve`                 | Reading who called through Tailscale Serve                                                                         |
| `@flivideo/core/testing`               | The event, one-source and MCP test kits an app runs in its own tests                                               |
| `@flivideo/core/mcp`                   | Node only: MCP tools and a served skill generated from the manifest, the drift check, the adapter. Bin `fli-skill` |

Both main entries re-export `z` (zod 4), so an app on zod 3 declares its capability shapes with it.

## What is in it

Each area is described, with its exports and the version it arrived in, in
[docs/api-reference.md](docs/api-reference.md):

- **Estate**: brands, project identity, project folder and file naming, layout (`hub` or legacy), project listing and
  resolving, lab paths, window state, the open contract (`--brand`, `--project`, `--video`).
- **Agent-drivable layer**: `defineCapability`, `authorize`, failure codes, control files, OpenRPC, the API page and the
  lifecycle verbs.
- **Per-project data**: the word store, video resources, the Publish rules, groups and series, renders, `.gitignore`
  rules, fli-notes, brand settings.
- **Selection**: one select-to-copy and select-is-not-click feature for every app's window, with its setting.
- **Clients**: the whole FliTools client (`flitoolsCall` finds the door and calls any verb; `submitAndWait`, `waitForJob` and `runJob` submit a job and poll it to the end; the transcript queue is one use of it), and a read-side mirror of a brand's YouTube channel. Look here before writing another FliTools client.
- **Naming the thing**: two shapes, pick one: see [docs/which-thing-shape.md](docs/which-thing-shape.md).

## MCP tools and served skill (one source)

Each verb is typed once, in its contract. The manifest (`api/openrpc.json`) is generated from it, and from the manifest
`fli-skill build` generates one MCP tool per verb (`api/mcp-tools.json`) and the verb reference
(`skill/reference/<family>.md`, plus a table in `skill/SKILL.md`). The recipes in `SKILL.md` are written by hand and
checked.

1. `skill/skill.config.json`:
   `{ "app": "flicut", "manifest": "api/openrpc.json", "toolsOut": "api/mcp-tools.json", "provenShapes": "api/mcp-proven-shapes.json" }`
   (also `notVerbs`, `foreignVerbs`, `allowRoutes`). Add `"manifestCommand": ["node", "scripts/manifest.mjs"]` (a program
   that prints the manifest from the app's own verb source; no shell) and `fli-skill build` writes the manifest too,
   and `fli-skill check` fails `manifest-stale` when the committed file differs: one command for the whole chain, so
   `api:check` is no longer a separate step.
2. `skill/SKILL.md`: front matter `name` (the app's) and `description`, no `allowed-tools` or `hooks`, and the two
   lines `<!-- verbs:begin -->` and `<!-- verbs:end -->`. `build` writes the first rule itself, above your text: a
   `forbidden` refusal ends the job.
3. Scripts: `"skill:build": "fli-skill build"`, `"skill:check": "fli-skill check"`, `"skill:stamp": "fli-skill stamp"`.
4. A test that calls `assertOneSource({ root })` from `@flivideo/core/testing`. This is the gate.
5. The hook: copy `templates/pre-push` to `.githooks/pre-push` and add `"prepare": "fli-skill hooks"`. `npm install`
   then turns it on for that checkout only (`git config --worktree`), so there is nothing to unset by hand.
   `git push --no-verify` skips it, which is why step 4 matters.
6. The adapter, about 15 lines: `serveStdio(createMcpServer({ … }))` from `@flivideo/core/mcp`, with
   `controlFile: controlFilePath('<app>')` and `logFile: process.env.FLI_MCP_LOG`.

`check` fails on: `manifest-stale`, `generated-stale`, `unknown-verb`, `alias-used`, `bad-example` (a ` ```call ` block: the verb, then
its JSON input), `raw-route`, `stamp-stale`, `frontmatter`, `too-big`, `hand-skill`. The text rules read hand-written text only.
Write another app's verb as `flitools:audio.clean`. After a mentioned verb changes, re-read the prose and run
`fli-skill stamp --verbs a,b` (it prints the old and new contract first).

**It cannot catch** prose that describes a verb wrongly while the name and parameters still match, a wrong order of
steps, or wrong value types in an example. Facts about one verb belong in its contract description.

**The adapter** is spoken to over stdio, in both protocol eras: per-request `_meta` (2026-07-28: tools and the skill)
and `initialize` (2025-06-18 and earlier: tools only). It calls the running app's RPC door as `agent:mcp`: the route is the path in the manifest's `servers[0].url`, the
address the control file's `url` (its `port` when it writes no `url`)
(`FLI_PRINCIPAL` overrides; a person's name and `app:<name>` are refused), so the app's seam keeps the ★ fence and records the call. It
never starts the app. A `forbidden` answer carries a stop instruction (`MCP_STOP_PERSON_ONLY`, or
`MCP_STOP_ON_WORD` for an agent-on-word verb) in its text and in `structuredContent` (`stop: true`). Environment: `FLI_MCP_LOG`, `FLI_PRINCIPAL`, `FLI_MCP_INTERACTION=none` (no forced prompt).

## The `fli` command (one CLI for every app)

```bash
fli apps                                   # which Fli apps are running (from their control files)
fli cut help                               # FliCut's verbs, by family, from the running app
fli studio help overlay                    # one family; `help overlay plan` for one verb's flags
fli tools system status --read-only        # call a verb; --json for { ok, value }
fli cast zoom add --start 2000 --level 1.8 --as agent:me
fli hub asset list --json '{"project":"a01-demo"}'
```

- **Apps are found** by the control files they publish (`~/Library/Application Support/<app>/control.json`;
  `FLI_APPS_ROOT` moves the folder, `<APP>_HOME` moves one app's, as the apps read it). `<app>` may drop `fli`.
- **Verbs, flags, types and help** come from the running app's manifest on every call (`rpc.discover`, else the
  `openrpc.json` beside its door). Nothing is generated, so nothing goes stale.
- **The call** is one JSON-RPC `POST` to the route in the manifest's `servers[0].url`, with the control file's token and
  the caller in `x-fli-principal`: `--as agent:<name>`, else `FLI_PRINCIPAL`, else `cli`. A person's name and
  `app:<name>` are refused: the app's own screen is where a person acts.
- **One job, one number**: set `FLI_RUN` (letters, digits, `_ : . -`, at most 80) and every request `fli` makes carries
  it as `x-fli-run`, so the job's calls can be read back together. Unset or empty, none is sent and none is made up. A
  value that is not a run number is not sent: one line on stderr says so and the call still runs. Only the command reads
  it: fli-core's client, imported by an app, never does.
- **Fences, before anything is sent**: a person-only verb (★ in help), an on-word verb (✋) without `--on-word '{…}'`,
  and with `--read-only` any verb that writes. A `forbidden` answer from the app prints the stop line.
- **Exit codes**: 0 ok · 1 the app refused or failed · 2 usage (unknown verb or flag, wrong type, missing flag) ·
  3 not running (no control file, its pid gone, or nothing answers).
- A verb whose manifest lists no parameters takes any flag untyped and says so on stderr (FliHub's manifest leaves
  many out).

## Served-skills parts (v0.52.0)

Each is opt-in and one import; an app that does nothing behaves as before.

| Part                               | Import                                                         | Adopt                                                                                                                                                                                                                    |
| ---------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| One chain, one command             | `fli-skill`                                                    | Add `manifestCommand` to `skill/skill.config.json` (see above). `build` writes manifest, tools and skill; `check` and `assertOneSource` fail on any drift. The hook then needs only `skill:check`.                       |
| Refusal stops the job, files a gap | `createMcpServer({ …, gaps })`                                 | Pass `gaps: gapFileSink(gapFilePath('<app>'))` (from `@flivideo/core/mcp`) or your own `GapSink`; set `"gaps": true` in `skill.config.json` and run `fli-skill build` so the served skill's first rule says it too.      |
| Gap record                         | `newGap`, `fileGap`, `GapRecord`; `appendGap` in `/mcp`        | Call `fileGap(sink, { app, kind, verb, what, why, fix, principal, trace, ids })` from anywhere an app finds a gap. Ids, plus short sentences that never copy an input or result; an id that is not id-shaped is refused. |
| Outcome events                     | `observer.timed(name, input, principal, ids, run, judge?)`     | Wrap the handler: the event is recorded after the answer with `ok`, `ms` and `error` (a failure-mode name). Old `called`/`refused`/`failed` are unchanged and carry no outcome.                                          |
| Fixture kit                        | `createSampleProject`, `assertEveryVerbProven` from `/testing` | Point the app's brand root at `sample.brandRoot`; list a case for each agent-callable verb, or a written reason to skip it.                                                                                              |

**Gap record** (`gap-record/1`): `app`, `kind` (`refused` · `no-tool` · `said-wrong`), `verb` or `missing`, `failureMode`,
`what`, `why`, `fix` (each one short line), `principal`, `trace`, `ids`. Where it lands is the app's choice: the sink is a
function.

## More served-skills parts (v0.53.0)

| Part                           | Where                                       | Adopt                                                                                                                                                                                                                                                                                              |
| ------------------------------ | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Several skills, one server     | `skill.config.json` `skills`; `extraSkills` | `"skills": [{ "name": "storypilot", "dir": "skills/storypilot", "families": ["story"] }]`: each folder (outside `skill/`) holds a `SKILL.md` named for it. `build`, `check` and `stamp` cover all of them; pass `extraSkills: [{ name, dir }]` to `createMcpServer`. They share the one tool list. |
| Drift check, hand-written ones | `skill.config.json` `handSkills`            | `"handSkills": ["../plugins/flicut/skills/flicut"]` (folders, relative to the app's root). `check` fails an unknown verb name, an old name or a bad example in them. Only those rules: recipes, routes and stamps stay theirs. A folder that is not there fails (`hand-skill`).                    |
| `gap_record` tool              | `createMcpServer({ gaps })`                 | Served when a sink is set: an agent files a `no-tool` or `said-wrong` gap (what, why, fix, short sentences, no copied input) to the same sink; the answer says to stop. A verb may not take the name.                                                                                              |
| Test kit asserts stop and gap  | `assertMcpDrives({ …, gapFiled? })`         | The refusal must carry the stop line, a gap line and `structuredContent.stop`; if `gap_record` is served it is driven too. `gapFiled: true / false` pins whether the sink is set.                                                                                                                  |

## Events

Every call to an app's verbs is recorded (what, when, who), reads, polls and refusals included. The record is a
`tool-event/1` event, sent to **this Mac's** event service (in FliTools). Inputs are recorded only when marked safe,
and only ids should be marked: history is kept forever. Of a result, only the ids marked `logRef` are kept.

```ts
import { announce, createObserver, markUsualIds, sentCallIds, callHeaders } from '@flivideo/core';

export const CAPS = markUsualIds(defineCapabilities({ … })); // or `logSafe: ['brand', 'jobId']` on one contract
const observer = createObserver({ owner: 'flicut', manifest: CAPS, mode: () => 'real' }); // `mode` is optional

function call(name, input, principal, headers = {}) {
  return observer.timed(name, input, principal, sentCallIds(headers), async (ids) => {
    // … fence, parse, handle. Forwarding to another app: fetch(url, { headers: callHeaders(ids, principal) })
  });
}

void announce('flicut', 'http://127.0.0.1:7121/api/openrpc.json'); // once the door is listening
```

- **Where to call it:** `timed` around the handler in the seam; `refused` from every refusal answered before the seam.
  Not from inside `answerJsonRpc`'s `call` (screens, REST and CLIs skip it). A name that is not in the manifest is not
  published. An app still on `called` records on arrival: if that call is then refused or throws, it calls
  `observer.failed(ids)` with the object `called` returned. Without that, a failed read is counted among the reads that
  worked; `assertFailureIsChange` (below) checks it.
- **A JSON-RPC door:** pass `refused: recordRefused(observer, ids)` to `answerJsonRpc`, and give a batch refused for its
  caller to `tellRefused(body, recordRefused(observer, ids))`. Each request that names a known verb is then one event:
  `agent:anonymous`, marked params only, with the failure the door answered (`invalid-input`, or the app's name for
  it) or `forbidden` for a caller refusal.
- **An HTTP answer the app writes itself:** inside `timed`, let `run` wait on `onAnswer(res, resolve)` and judge with
  `(outcome) => outcome`. An answer closed before `res.end`, after its headers, is `ok: false`, `internal`.
- **A call with no event:** a judge that answers `{ ok: true, drop: true }`.
- **Flush on stop:** a server calls `installFlushOnExit()` once at start-up. On SIGTERM or SIGINT (a `launchd` or
  `my-app` restart, Ctrl-C) it sends the held reads and the queue (≤ 500 ms). When the app has no listener of its own
  for the signal, the calls still open are written first (`ok: false`, `error: unanswered`, the `ms` so far) and the
  process then ends by that signal. An app with its own listener keeps ending the process itself: no open call is
  written at the signal, and it must `await flushEvents()` before `process.exit`, which writes what is still open. An
  app's own quit (Electron's `before-quit`) does the same. `observer.flush()` only sends what is held and is safe at any
  time: it is not enough on the way out. A quit, restart or relaunch verb answers before the flush, or it is recorded
  `unanswered`. SIGKILL and a direct `process.exit` cannot be caught.
- **Real or demo:** `mode` on the observer (`'real'`, `'demo'`, or asked per call with the verb and its input). Said by
  the app about its own data; left out, the events say neither.
- **Which record:** mark a result field with `logRef: { 'clips.clipId': 'clip' }` (a field or dotted path, and the
  kind of record; `x-log-ref` on the method's `result` in the manifest). `timed` copies those ids into `refs`, at most
  20, from a successful call that was not a dry run. Never mark an id made from a person's name.
- **Read or change:** each event has `kind`. `read` means the manifest says `read-only` (`x-side-effects`), the verb is
  not a task, and the call was not refused or failed. Everything else is `change`. The observer itself sees a caller
  the manifest's fence refuses (not a principal, a kind not allowed, a human-only verb); a refusal that depends on the
  input or on the app's own rules is known only through `refused` or `failed`.
- **Roll-up:** reads, and calls to a verb declared `kind: query` and `idempotent: true` whose side effects are
  `reversible-write` or `external-side-effect` (a preview that writes a cache; the event stays a `change`), are rolled
  up. Declare a query idempotent in one of those classes only if its effect is no worse than a cache write. Never
  rolled up: `destructive` verbs, commands, tasks, and (outside reads) any verb with a person-only rule of any form.
  Calls with the same owner, verb, principal, safe params, `ids.user`, `ids.agent`, `ids.run`, `mode`, `refs` and
  passed-in `ids.trace` within 60 s become one event: the first call's (its `t` and trace id) with `count`, `first` and
  `last`; one call alone has none of those three. Other inputs do not keep reads apart. A trace id the observer made
  does not either, and the later calls' ones are not kept; reads forwarded under different traces stay separate. It is
  sent when the window closes, so history can show it after a later change. All other changes, tasks, refusals and
  failures are never collapsed and are sent at once. A failure takes its call out of the window (call `failed` for
  these queries too); one reported after the window
  closed is sent again as a `change` (and stays in that count). A window does not keep every call, so after a failed
  read `last` can be the failed call's time (and after two, so can `first`). At most 500 windows are held (the oldest
  is sent early). `rollUpMs: 0` turns it off.
- **`manifest`** is the capability set, or the OpenRPC document of an app with its own generator
  (`"x-log-safe": true` on a parameter).
- **`owner`** is the app's id, or a function of the verb (a FliStudio extension owns its verbs).
- **Recorded values:** id-shaped strings, numbers, booleans and lists of those, re-checked against the field's
  schema. A string must match `^[\w.:@-]{1,120}$` (no spaces, no `/`), so free text or a path in a marked field is not kept: that field
  is dropped (a list with one such string, whole), never the event. A whole list is at most 2,000 as JSON. Objects never. A name that looks secret (`token`, `key`, `secret`, `password`, …)
  cannot be marked. `markUsualIds` marks `brand`, `project`, `code`, `video`, `edit`, `job`, `run`, `runId`, `id`:
  leave out any verb where one of those holds text. With no run number sent, a marked `runId`, `run`, `jobId` or `job`
  is copied to the event's `ids.run`.
- **Who and which chain:** the principal is recorded only when it is a principal name (`human[:surface]`,
  `agent:<name>[@<rig>]`, `app:<name>`, `cli`) of at most 200 characters, else as `agent:anonymous`. An `ids.trace` that is not a
  trace id is replaced with a new one. `ids.user` and `ids.agent` must be principal names, and `ids.run` at most 80
  of letters, digits, `-`, `_`, `:` and `.`; one that fails is dropped, and the call is still recorded.
- **One run number per job:** whoever starts a job makes it and sends `x-fli-run`; `readCallIds` reads it into
  `ids.run` and `callHeaders` (so `flitoolsCall`) sends it on with the trace. Nobody makes one up.
- **Polls with no trace:** `sentCallIds(headers)` gives only what the caller sent, so identical polls roll up.
  `readCallIds` makes a trace when none came and says so (`traceMade`); a batch door passes that on whole, to tie the
  batch's calls together.
- **No anonymous callers from our own apps:** every screen and background poller sends its name in
  `x-fli-principal`, from `principalFor('ui')` (`human:ui`) or `principalFor('poller', 'flihub')`
  (`app:flihub-ui`). `app:` names are fenced as agents. The app being called must be on v0.49.0 or later first.
- **Never blocks:** a queue of 1,000, one sender, 1 s timeout, back-off while the service is away. A short-lived CLI
  ends with `await observer.flush()` (≤ 500 ms), which sends held reads first. An in-process service passes its own
  `publish` and calls `observer.flush()` before it closes its history.
- **Address:** `eventsPort` in FliTools' local control file; 7162 when FliTools is not running. A running FliTools
  with no `eventsPort`, or a 404, means the service is away: events are kept and tried again. `FLI_EVENTS_URL`
  overrides the address and `off` publishes nothing; set that for end-to-end runs. Under Vitest, `node --test` or
  `NODE_ENV=test` nothing is sent without it. `FLI_TOOLTRAIL_URL` does the same for `announce`.
- **This Mac only:** both addresses must be on `127.0.0.1`, `::1` or `localhost`. Any other is never posted to
  (events are counted as refused and one line is logged; `announce` answers false). `allowRemote: true` is for tests.
- **Announcing repeats:** `announce` resolves with the first answer, then posts again every 60 s while the process
  lives, so a Tool Trail that started later still learns the owner. It never keeps the process alive. Pass `signal`
  and abort it when the door closes; `intervalMs: 0` announces once. A second call for an owner replaces the first.
- **Can be lost:** the oldest events past the queue, a batch the service refuses, and what is unsent at exit (held
  reads too, if the process is killed outright, calls `process.exit` without flushing, or has no `installFlushOnExit`
  or flush of its own when it is signalled). A batch that timed out is sent again, so a slow service can hold an event
  twice.
- **Wire:** `POST /events` takes one event, or an array of up to 100.

Each app proves it in its own tests, **with handlers stubbed** (the kit calls them):

```ts
import {
  assertDoorEmits,
  assertEveryVerbEmits,
  assertFailureIsChange,
  assertUnsafeInputsNeverAppear,
  assertTroubleNeverSlowsCalls,
  createRecorder,
} from '@flivideo/core/testing';

const recorder = createRecorder(); // reading it yourself? `await flushEvents()` first: reads are held
const app = buildApp({ publish: recorder.publish });
const kit = { manifest: CAPS, recorder, callThroughSeam: (n, i, p) => app.call(n, i, p) };
await assertEveryVerbEmits(kit); // one valid event per call: each verb refused and accepted
await assertUnsafeInputsNeverAppear(kit); // unmarked inputs never; text with a space and paths not even when marked
await assertTroubleNeverSlowsCalls({
  build: (publish) => buildApp({ publish }).call,
  verb: 'system.status',
});
const broken = buildApp({ publish: recorder.publish, handlers: { 'system.status': throws } });
await assertFailureIsChange({
  manifest: CAPS,
  recorder,
  verb: 'system.status', // a read; give `input` if it needs some to reach the handler
  callThroughSeam: (n, i, p) => broken.call(n, i, p),
});
await assertDoorEmits({
  recorder,
  verb: 'system.status',
  doors: { rpc: callOverRpc, rest: callOverRest, cli: runCli }, // each: (verb) => one real call, in this process
});
```

The kit calls each verb twice: as `probe!` (`principal`), which core's `authorize` refuses before any handler, and as
`human:ui` (`acceptedPrincipal`), which reaches the handler. An app whose fence differs passes its own two.
`assertDoorEmits` covers only the doors it is given: name every one (RPC, REST, CLI, window). It does not read the
source to find a handler reachable some other way.

## The door standard (v0.51.0)

Each item is adopted on its own. Moving the pin alone changes nothing but one warning for camelCase names.
**Ends in v0.60.0:** `result` defaults to `'value'`, and a string `error.code` can no longer be kept.

**Caller name (D7).** In every door, replace the app's own rule:

1. Check the proof yourself (screen token, own window, `serveCallerOf`), then `decidePrincipal({ headers, proof })`.
2. `ok: false` → `doorRefusal(decision.refusal)`. `ok: true` → pass `principal` to the seam.
3. Delete any default such as `agent:http`, and any rule that believes a claimed person.

**Aliases and kebab (D3).** For each camelCase verb:

1. Rename it; add `aliases: ['old.name']` to the contract (own generator: write `x-aliases` on the method).
2. First line of the seam: `name = resolve(name)`, with `const resolve = verbResolver(CAPABILITIES)`.
3. Test with `assertAliasesResolve` (from the event test kit).
4. Now: `defineCapabilities(set, { grandfathered: [names still camelCase] })`, and shrink the list as you rename.

**Result shape (D2).**

1. Find readers of `result.schema['x-value']` (tests too); change them to `resultValueSchema(method)`.
2. Pass `result: 'value'` to `toOpenRpc`; regenerate the manifest. Skill stamps and tool lists do not change.
3. Own generator: write the value's schema as `result.schema` and `result['x-shape'] = 'value'`.

**rpc.discover (D10).** Spread `...DISCOVER_CAPABILITIES` into the set and `...discoverHandlers(() => DOC)` into the
handlers; regenerate the manifest, tool list and skill.

**Refusals before the seam (D5).**

1. Bad token, bad caller name, host guard, wrong content type: send `doorRefusal(refusal)`'s `status` and `body`.
2. Pass what callers read today as `keep`, e.g. `keep: { body: { ok: false }, error: { code: 'unauthorized' } }`.
3. Pass `codes` (the app's table). Leave `record` out until David rules on recording these.

**Call options (D4).** Add `options: ['dryRun', …]` to each contract whose seam honours them; regenerate. Core neither
reads nor enforces them.

**Long jobs (D9).** [docs/long-jobs.md](docs/long-jobs.md): use the types when a job verb is next touched.

## Docs

| Read                                                             | For                                                                                    |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [docs/schema-mirror.md](docs/schema-mirror.md)                   | Every exported schema and closed set, generated from the code with `file:line` anchors |
| [docs/api-reference.md](docs/api-reference.md)                   | The exports by area                                                                    |
| [docs/brand-settings-folders.md](docs/brand-settings-folders.md) | Which brand folders are settings, not projects                                         |
| [docs/point-and-tell.md](docs/point-and-tell.md)                 | Marking a moment in an app and sending it to a live Claude conversation                |
| [docs/long-jobs.md](docs/long-jobs.md)                           | The shape of a job that outlasts one call                                              |
| [docs/door-standard-report.md](docs/door-standard-report.md)     | v0.51.0: each item, its test and its limits                                            |
| [CHANGELOG.md](CHANGELOG.md)                                     | What changed in each release since v0.26.0                                             |

## Develop

```bash
npm install && npm test && npm run typecheck && npm run lint && npm run build
```

`npm install` turns on the pre-push gate for that checkout (`prepare` builds, then runs `fli-skill hooks`). The hook
runs the typecheck only, so it stays fast; CI runs typecheck, lint and test on every push and pull request, and the merge
gate reads that result. On a clone made before this, or to turn it on by hand:

```bash
git config core.hooksPath .githooks
```

The released tarball ships no `prepare`, so an app's install of fli-core never runs it, and `fli-skill hooks` never
fails an install.

`test/export-surface.json` lists every name each entry point exports. Removing, renaming or adding an export fails the
tests until that list is changed on purpose in the same commit.

Tests never touch a live estate: every fixture is built in a temp directory and every test file runs with `HOME` pointed
at an empty one.

## Releasing

A tag makes a ready-built package (a tarball, `.tgz`), so an app's install unpacks `dist/` and builds nothing. No npm
registry is used; the repo is public, so the file downloads with no key.

1. Bump `version` in `package.json`, add the CHANGELOG entry, merge to main.
2. Tag that commit `v<version>` (it must match `package.json`, or the run fails) and push the tag.
3. `.github/workflows/release.yml` runs on GitHub's runners: typecheck, lint, test, then
   `node scripts/pack-release.mjs`, and attaches `flivideo-core-<version>.tgz` to that tag's GitHub Release.
4. An app pins the release URL, one app per change:

```json
{
  "dependencies": {
    "@flivideo/core": "https://github.com/flivideo/fli-core/releases/download/vX/flivideo-core-X.tgz"
  }
}
```

With a real version, e.g. `v0.55.0` → `.../releases/download/v0.55.0/flivideo-core-0.55.0.tgz`.

The tarball is `npm pack` minus the `prepare` script. A git pin (`github:flivideo/fli-core#vX`) still needs it to build
on install, so the repo keeps it. In a tarball npm 11 lists it as an install script: blocked by default, but if an app
ever allowed it, the install would delete `dist/` and then fail (an app has no `tsc`). Git pins keep working; apps move
to the URL one at a time.

Run the workflow by hand (Actions → release → Run workflow) for a dry run: same gate and pack, the tarball kept as a run
artifact, no Release touched.

Nothing in CI says an app is behind: the M2 baseline prints each app's pin.

## Suite

Part of the FliVideo suite — map: [flivideo/flivideo](https://github.com/flivideo/flivideo#readme). Consumers: FliStudio ·
FliHub · FliCut · FliCast · Teletubby · FliEdit · FliTools.

## Status

**Active; tagged releases, consumers pin a tag.** True at `82f2594` (2026-11-18).

Public repo `flivideo/fli-core` · MIT, see [LICENSE](LICENSE)
