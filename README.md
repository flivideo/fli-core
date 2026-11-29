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
**Needs:** Node (see `engines` in `package.json`).

## Entry points

| Import                                 | For                                                                                          |
| -------------------------------------- | -------------------------------------------------------------------------------------------- |
| `@flivideo/core`                       | The whole library. Reads the disk, so it will not bundle for a browser                       |
| `@flivideo/core/contracts`             | Browser-safe: the agent-drivable layer and the pure naming parsers, no `node:*` in its graph |
| `@flivideo/core/ui` · `./ui/speed.css` | Shared React UI (the speed control); the only entry that imports `react`                     |
| `@flivideo/core/serve`                 | Reading who called through Tailscale Serve                                                   |
| `@flivideo/core/testing`               | The event test kit an app runs in its own tests                                              |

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
- **Clients**: FliTools' transcript queue, a read-side mirror of a brand's YouTube channel.

## Events

Every call to an app's verbs is recorded (what, when, who), reads, polls and refusals included. The record is a
`tool-event/1` event, sent to **this Mac's** event service (in FliTools). Inputs are recorded only when marked safe,
and only ids should be marked: history is kept forever.

```ts
import { announce, createObserver, markUsualIds, readCallIds, callHeaders } from '@flivideo/core';

export const CAPS = markUsualIds(defineCapabilities({ … })); // or `logSafe: ['brand', 'jobId']` on one contract
const observer = createObserver({ owner: 'flicut', manifest: CAPS });

async function call(name, input, principal, headers = {}) {
  const ids = observer.called(name, input, principal, readCallIds(headers)); // FIRST line of the seam
  // … fence, parse, handle. Forwarding to another app: fetch(url, { headers: callHeaders(ids, principal) })
}

void announce('flicut', 'http://127.0.0.1:7121/api/openrpc.json'); // once the door is listening
```

- **Where to call it:** first in the seam, and from every refusal answered before the seam. Never from
  `answerJsonRpc` (screens, REST and CLIs skip it). A name that is not in the manifest is not published.
- **`manifest`** is the capability set, or the OpenRPC document of an app with its own generator
  (`"x-log-safe": true` on a parameter).
- **`owner`** is the app's id, or a function of the verb (a FliStudio extension owns its verbs).
- **Recorded values:** id-shaped strings, numbers, booleans and lists of those, re-checked against the field's
  schema. A string must match `^[\w.:@-]{1,120}$` (no spaces, no `/`), so free text or a path in a marked field is not kept: that field
  is dropped (a list with one such string, whole), never the event. A whole list is at most 2,000 as JSON. Objects never. A name that looks secret (`token`, `key`, `secret`, `password`, …)
  cannot be marked. `markUsualIds` marks `brand`, `project`, `code`, `video`, `edit`, `job`, `run`, `runId`, `id`:
  leave out any verb where one of those holds text. A marked `runId`, `run`, `jobId` or `job` is copied to `ids.run`.
- **Who and which chain:** the principal is recorded only when it is a principal name (`human[:surface]`,
  `agent:<name>[@<rig>]`, `cli`) of at most 200 characters, else as `agent:anonymous`. An `ids.trace` that is not a
  trace id is replaced with a new one. `ids.user` and `ids.agent` must be principal names, and `ids.run` at most 80
  of letters, digits, `-`, `_`, `:` and `.`; one that fails is dropped, and the call is still recorded.
- **Never blocks:** a queue of 1,000, one sender, 1 s timeout, back-off while the service is away. A short-lived CLI
  ends with `await observer.flush()` (≤ 500 ms). An in-process service passes its own `publish`.
- **Address:** `eventsPort` in FliTools' local control file; 7162 when FliTools is not running. A running FliTools
  with no `eventsPort`, or a 404, means the service is away: events are kept and tried again. `FLI_EVENTS_URL`
  overrides the address and `off` publishes nothing; set that for end-to-end runs. Under Vitest, `node --test` or
  `NODE_ENV=test` nothing is sent without it. `FLI_TOOLTRAIL_URL` does the same for `announce`.
- **This Mac only:** both addresses must be on `127.0.0.1`, `::1` or `localhost`. Any other is never posted to
  (events are counted as refused and one line is logged; `announce` answers false). `allowRemote: true` is for tests.
- **Announcing repeats:** `announce` resolves with the first answer, then posts again every 60 s while the process
  lives, so a Tool Trail that started later still learns the owner. It never keeps the process alive. Pass `signal`
  and abort it when the door closes; `intervalMs: 0` announces once. A second call for an owner replaces the first.
- **Can be lost:** the oldest events past the queue, a batch the service refuses, and what is unsent at exit. A batch
  that timed out is sent again, so a slow service can hold an event twice.
- **Wire:** `POST /events` takes one event, or an array of up to 100.

Each app proves it in its own tests, **with handlers stubbed** (the kit calls them):

```ts
import {
  assertDoorEmits,
  assertEveryVerbEmits,
  assertUnsafeInputsNeverAppear,
  assertTroubleNeverSlowsCalls,
  createRecorder,
} from '@flivideo/core/testing';

const recorder = createRecorder();
const app = buildApp({ publish: recorder.publish });
const kit = { manifest: CAPS, recorder, callThroughSeam: (n, i, p) => app.call(n, i, p) };
await assertEveryVerbEmits(kit); // one valid event per call: each verb refused and accepted
await assertUnsafeInputsNeverAppear(kit); // unmarked inputs never; text with a space and paths not even when marked
await assertTroubleNeverSlowsCalls({
  build: (publish) => buildApp({ publish }).call,
  verb: 'system.status',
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

## Docs

| Read                                                             | For                                                                                    |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [docs/schema-mirror.md](docs/schema-mirror.md)                   | Every exported schema and closed set, generated from the code with `file:line` anchors |
| [docs/api-reference.md](docs/api-reference.md)                   | The exports by area                                                                    |
| [docs/brand-settings-folders.md](docs/brand-settings-folders.md) | Which brand folders are settings, not projects                                         |
| [docs/point-and-tell.md](docs/point-and-tell.md)                 | Marking a moment in an app and sending it to a live Claude conversation                |
| [CHANGELOG.md](CHANGELOG.md)                                     | What changed in each release since v0.26.0                                             |

## Develop

```bash
npm install && npm test && npm run typecheck && npm run lint && npm run build
```

Tests never touch a live estate: every fixture is built in a temp directory and every test file runs with `HOME` pointed
at an empty one.

## Suite

Part of the FliVideo suite — map: [flivideo/flivideo](https://github.com/flivideo/flivideo#readme). Consumers: FliStudio ·
FliHub · FliCut · FliCast · Teletubby · FliEdit · FliTools.

## Status

**Active; tagged releases, consumers pin a tag.** True at `82f2594` (2026-11-18).

Public repo `flivideo/fli-core` · MIT, see [LICENSE](LICENSE)
