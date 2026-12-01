# Review: door standard v0.51.0 (`door-standard` f7427e3), Opus, M2, 1 Dec 2026
**Verdict: FIX FIRST.** One one-line must-fix in `decidePrincipal`; everything else is sound and merge-ready.
**Gates (run by me):** `npm test` 58 files / 1157 tests pass; `typecheck` 0; `lint` 0. `origin/main` (16d6e79) is the merge
base, so it fast-forwards. Probes: a scratch build of `src/` run with node (not committed).
**Must-fix**
1. **`decidePrincipal` fails open on a malformed proof** (`src/principal.ts:52`, `proven = proof.kind !== 'none'`). Any
   kind that is not exactly `'none'` counts as proof. Probe: `proof: {}` → `human:ui`; `{kind: undefined}` +
   `human:admin` → `human:admin`; `{kind:'None'}` → `human:ui`. TS rejects these, but a JS caller or an
   `as`-cast (e.g. `{ kind: ok ? 'screen-token' : undefined }`) gets a person with no proof. Fix: allow-list
   `proof.kind === 'screen-token' || proof.kind === 'own-window'` and add the three cases to the D7 test.
**Checked and holding**
- D7 otherwise unbreakable by the header: no proof + `human`, `human:ui`, any casing of the header name, fetch `Headers`,
  `[human:ui, agent:a]` → refused; `Human:ui`, `"agent:a, human:ui"` (Node's join of a doubled header) → `invalid-input`;
  none or blank → `agent:anonymous`; `agent:x@rig` → taken; Tailscale ignores the header.
- All 8 items have a describe in `test/door-standard.test.ts` that would fail without them (D7:85, D3:146, D2:225,
  D10:264, D5:274, D4:372, D9:390, toy door :416 incl. `assertAliasesResolve` :464).
- Aliases (item 5): `verbResolver` maps old → new, leaves real and unknown names (incl. `__proto__`) as sent;
  `aliasesOf` throws when an alias is a verb or claimed twice; the observer records the new name (test :169).
- Back-compat: the old-way toy app against frozen v0.50.0 fixtures is byte-identical (compat test). **FliHub is real, not a
  test artefact:** its hand-made route-table manifest has no `errors` / `x-principals`, fails `OpenRpcDocument` and makes
  `toMcpTools` throw on any core version. A FliHub-side gap, not a regression.
- The builder's three calls are right for a phased rollout: bare result shape opt-in (manifests compared byte for
  byte; FliCut/FliTools read `x-value`); kebab warn-only until an app passes `grandfathered`; a kept string
  `error.code` is opt-in through `keep` and preserves what old callers read today.
**Should-fix (fine after merge)**
- Name the release where `result` defaults to `'value'` and `keep.error.code` strings go (JSON-RPC requires an integer
  `code`), so the phase has an end.
- `indexAliases` on a document: two verbs claiming one alias → last wins silently (`src/manifest-index.ts:84`); the
  contract path throws. Make it consistent.
- `principal.ts` says a name "sent twice" is refused; an array header takes its first value (no escalation). Fix the comment.
