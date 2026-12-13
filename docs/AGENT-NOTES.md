---
generated: 2026-12-13
generator: system-context
audience: agent
status: new 2026-12-13 (topo-04)
commit: c0d175c
---

# fli-core — Agent Notes

True at c0d175c (13 Dec 2026). Human narrative: `docs/SYSTEM.md`. Shapes: `docs/schema-mirror.md`. Entry points and their
exports: `README.md` §"What is in it".

## Traps

- Apps consume fli-core only through a pinned tag or release tarball, never a `file:` path. A change is not live for an app
  until a tag is cut and that app's pin moves (one app per change). Releasing: `README.md` §Releasing (bump `version`,
  CHANGELOG entry, tag `v<version>`; the tag must match `package.json` or the release run fails).
- `test/export-surface.json` lists every name each entry point exports. Adding, removing or renaming an export fails the
  tests until that list is changed on purpose in the same commit.
- Tests never touch a live estate: every test file runs with `HOME` pointed at an empty folder, and fixtures are built in temp
  directories. Coverage floor is 90% lines (`npm test`); lint runs with zero warnings.
- `prepare` builds `dist/` on a git-dependency install; the released tarball ships no `prepare`.
- Widen fli-core rather than copy: when another Fli app needs something fli-core almost has, move it here and have the
  app use it (the standing look-first rule).
