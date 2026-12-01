# Door standard: fli-core v0.51.0 (1 Dec 2026)

Branch `door-standard` from `16d6e79`. Not merged, not tagged. How to adopt each item: README "The door standard".
**All items are opt-in** (the old result shape and a kept string `error.code` end in v0.60.0). Tests: `test/door-standard.test.ts` (new), `test/door-standard-compat.test.ts` (old-way app).

| Item | Test (describe) | App changes to adopt | Limits |
|---|---|---|---|
| D7 `decidePrincipal` | D7 | Check proof, call it, drop own rule and defaults | The app vouches for the proof; core cannot check it |
| D3 aliases | D3; kit `assertAliasesResolve` | `aliases` on the contract; resolve first in the seam | Not in `describe/1`; `fli-skill check` calls an old name unknown |
| D3 kebab | D3 | Pass `grandfathered` to make it strict | **Without a list a new camelCase name only warns**; own generators are not checked unless they use `assertKebabNames` |
| D2 result shape | D2 | `result: 'value'`; change `x-value` readers | **Off by default** (see below) |
| D10 `rpc.discover` | D10; toy door | Two spreads; regenerate | Apps with their own contracts bind it themselves |
| D5 `doorRefusal` | D5 | Send its status and body; pass `keep`, `codes` | Where an old string `error.code` is kept, the number is only in `error.data.code`, so not strict JSON-RPC |
| D5 recording | D5 | `record: { observer, verb }`; default off | David's call pending; one verb per refusal, none for an unknown name |
| D4 call options | D4 | `options` on the contract; regenerate | Declaration only: not read, stripped, enforced or offered as MCP inputs |
| D9 long jobs | D9; `docs/long-jobs.md` | Use the types | Types and words only |

**My call, check it:** the brief asks for the bare result shape and that a pin bump breaks nothing. Both hold only if
the shape is opt-in: FliCut and FliTools tests read `result.schema['x-value']` (`test/mcp-server.test.ts`), and every
app compares its committed manifest byte for byte. To make it the default, change `?? 'envelope'` in `src/openrpc.ts`.

**Compatibility proof**
- Toy app written the v0.50.0 way, against fixtures the v0.50.0 build wrote: manifest, MCP tools, skill reference and
  stamps byte-identical; door answers; event test kit passes. Its camelCase name warns once.
- Old and new core on the committed manifests (`origin/main`) of 7 apps, 1,015 verbs: tools, stamps, reference and
  events identical (FliHub: tools and reference throw on both). A one-off script, not in the suite.
- Not done: no app was bumped, built or run; no app's own tests were run.

**Gates:** 1159 tests pass, typecheck, lint. `format:check` still flags `src/publish.ts`, `test/publish.test.ts`
(unformatted on `main`, left alone).
