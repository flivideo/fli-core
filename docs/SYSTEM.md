---
generated: 2026-12-13
generator: system-context
audience: human
status: snapshot
commit: 0298d99
sources:
  - CLAUDE.md
  - README.md
  - package.json
  - docs/api-reference.md
  - docs/long-jobs.md
  - docs/which-thing-shape.md
  - docs/schema-mirror.md
  - src/index.ts
  - src/contracts.ts
  - src/capability.ts
  - src/fli-cli.ts
  - src/mcp-server.ts
  - src/describe.ts
  - src/observer.ts
regenerate: "Run /dev-team:system-context in the repo root; gate: scripts/check_context.py"
---

# fli-core: System Context

Part of the FliVideo flow: ~/dev/ad/brains/flivideo/FLOW.md

## Purpose

`@flivideo/core` is the small shared library every Fli app imports, so the apps agree on what a video project is and
how an agent may drive them, without copying each other's code. It also ships the `fli` command. It is a library:
it starts no server and owns no port, and it has no `api/openrpc.json` of its own (it defines verbs for apps; it has none).

## Core Abstractions

- **The estate**: brands, where a brand's projects live, what makes a folder a project (`fli.studio.json`), project
  naming and layout, per-app working files, and the open contract (`--brand`, `--project`, `--video`) that tells
  an app what to open.
- **The agent-drivable layer**: `defineCapability` contracts, the person-only fence, failure codes, control files,
  OpenRPC generation, the served API page, the `describe/1` document an app answers at `/describe` and draws at `/map`.
  Each verb is typed once; the manifest is generated from it.
- **Observation**: every call to an app's verbs is recorded as a `tool-event/1` event sent to this machine's event
  service (in FliTools). Only ids are logged as safe input, and of a result only the ids marked `logRef`. An event can
  also carry `mode`, `refs` and the job's run number (`x-fli-run`); a call still open at a stop is `unanswered`.
- **Shared clients and data**: the FliTools client (find the door, call a verb, run a long job to its end), per-project
  stores (words, resources, publish rules, groups, renders, notes, brand settings), selection and notes behaviour for
  every window, a shared UI part.
- **Served skills (`fli-skill`)**: from a manifest, one MCP tool per verb plus a generated verb reference, with a
  drift check and an adapter spoken over stdio.
- **The `fli` command**: one CLI for every app.

## Key Workflows

### An app adopts the shared layer
1. Declare each verb once as a capability; mark ids log-safe.
2. Generate `api/openrpc.json` from it and serve it, the API page and `describe/1`.
3. Add the observer as the first line of the call seam, and announce the app once it listens.
4. Optionally add `skill/` and `fli-skill`, the one-source test and the pre-push hook so the manifest, tools and skill
   cannot drift apart.

### A person or agent drives any app from a shell
1. `fli apps` lists running apps from the control files they publish.
2. `fli <app> help [family [verb]]` reads the live manifest; `fli <app> <family> <verb> --flag value` calls one.
3. Fences apply before anything is sent: person-only verbs, on-word verbs, and `--read-only`. Exit codes: 0 ok,
   1 refused or failed, 2 usage, 3 not running.

### Releasing
Apps pin a tag, never a `file:` path. A tagged release can also ship a ready-built tarball so installs build nothing.

## Design Decisions

- **Small and logic-free.** Rules every app needs live here; business logic and app code do not. *Rejected*: copying
  helpers per app, which let apps disagree about what a project is.
- **Readers and resolvers never throw**; they return typed results. Name builders throw on input they must not turn
  into a name.
- **Every shape is a zod schema with the type inferred**; the only runtime dependency is zod (React is an optional peer).
- **`fli` generates nothing**: verbs, flags and help come from the running app's manifest on every call, so nothing
  goes stale.
- **Several entry points** (whole library, browser-safe contracts, selection, notes, ui, serve, testing, mcp) so a
  browser bundle never pulls in Node code.

## Non-obvious Constraints

- The main entry reads the disk and will not bundle for a browser; use `/contracts` there.
- A git dependency builds on install (`prepare` runs `tsc`); pin a tag.
- A caller that names itself as a person, or as `app:<name>`, is refused by the CLI and the MCP adapter: the app's
  own screen is where a person acts.
- Tests run with the home folder pointed at an empty one, so they never reach another app's real files.

## Expert Mental Model

- A change here lands in every app at its next pin, so a shape change is a suite change: add, do not rename.
- Facts about one verb belong in its contract description; prose that restates a verb is a drift site.

## Scope Limits

- Does NOT run a server or own a port.
- Does NOT hold any one app's business logic.
- Does NOT start an app: the CLI and MCP adapter only call a running one.
- Does NOT catch prose that describes a verb wrongly while its name and parameters still match.

## Failure Modes

- **`fli` exits 3**: no control file, its process is gone, or nothing answers; start the app.
- **A manifest that lists no parameters** makes `fli` accept any flag untyped and say so on stderr.
- **Skill drift**: `fli-skill check` fails with named reasons (`manifest-stale`, `generated-stale`, `unknown-verb`,
  and others); `--no-verify` skips the hook, which is why the in-repo test is the real gate.
- **A failed call counted as a read**: call `observer.failed` with the object `called` returned.
