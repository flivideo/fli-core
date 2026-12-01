# Review: v0.51.1 roll-up of idempotent queries (7a33eda, 1 Dec 2026, Opus on the M2)

**Verdict: MERGE** core as is. One FliEdit fix must land before FliEdit takes v0.51.1 (below).

1. **The rule**: rolls up only reads, or `kind: query` + `idempotent: true` + `reversible-write`/`external-side-effect` + no person fence (`humanOnly`, all-human principals, `x-permission` ≠ agent). Never destructive, command, task, refused, failed. Both manifest shapes are covered. Mutation check: removing each of the 8 guards (query, idempotent, destructive, humanOnly, principals, document permission, refusal, rollsUp-vs-read) fails 1–8 tests.
2. **What this rolls up in the 7 apps** (from each `origin/main:api/openrpc.json`): FliStudio, FliCut, FliCast, Teletubby, FliHub have none.
   - FliEdit `preview.chunk/frame/peaks/strip`: these only write a cache, so rolling them up is the intended fix. No log-safe params, so every frame in a 60 s window merges into one event.
   - **FliEdit `task.cancel`** (`external-side-effect`, `kind: query`): **not a cache write.** It stops an export and deletes the partial file. Rolled up, the first cancel reaches Tool Trail up to **60 s late**, so the export stops with no cause shown for a minute. **Fix in FliEdit: relabel it `kind: command`.** It changes state, so `query` was never right.
   - FliTools `video.verify` (`reversible-write`): the post-render gate. Fine, but it shows 60 s late, and verifies of *different* outputs merge (no log-safe params). Optional: mark `source`/`output` log-safe.
3. **Reads unchanged**: same `read` test, same failed-read path; all 1185 existing tests pass.
4. **Gates (run by me)**: typecheck, lint and 1185/1185 tests pass. The touched files pass Prettier. The branch is origin/main (530ecf5) plus one commit, so it fast-forwards.
5. **What this did not check**: the Tool Trail UI showing `count` on a `change` event (only the wire schema), and the apps' local trees (I read origin/main only).
