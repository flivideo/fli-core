# fli-core: notes for agents

_True at c0d175c (13 Dec 2026)._

fli-core (`@flivideo/core`) is a library. It starts no server and owns no port. Checked by `test/claude-md.test.ts`:
every port and repo path in this file is real.

## Ports it reads (other apps' defaults)

- FliTools' event service: `127.0.0.1:7162` when FliTools' control file names none (`DEFAULT_EVENTS_PORT`,
  `src/publisher.ts`).
- Tool Trail: `127.0.0.1:7186` unless `FLI_TOOLTRAIL_URL` says otherwise (`TOOLTRAIL_URL`, `src/announce.ts`).

Tests never reach either: every test file runs with `HOME` pointed at an empty folder (`test/setup/isolate-home.ts`).

## Commands

```bash
npm test             # vitest run --coverage (90% line threshold)
npm run typecheck    # tsc --noEmit
npm run lint         # eslint, zero warnings
npm run format:check # prettier
npm run build        # dist/ (also runs on install, from prepare)
```

Read `README.md` §"What is in it" before adding anything: the entry points are listed there.

@docs/AGENT-NOTES.md
