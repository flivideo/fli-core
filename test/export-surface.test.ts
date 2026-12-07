/**
 * The export surface is a contract: every app imports these names. `test/export-surface.json` is the committed list of
 * every name (values and types) each entry point in package.json `exports` gives. The list must be exact: a removed or
 * renamed name fails, and so does a new one, until the list is changed on purpose in the same commit.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const LIST = 'test/export-surface.json';

type ExportEntry = string | { types?: string };
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  exports: Record<string, ExportEntry>;
};
const committed = JSON.parse(readFileSync(join(ROOT, LIST), 'utf8')) as Record<string, string[]>;

/** Entry points with a TypeScript module behind them (`./ui/speed.css` and `./package.json` have none). */
const entries = Object.entries(pkg.exports).flatMap(([subpath, entry]) => {
  const types = typeof entry === 'object' ? entry.types : undefined;
  return types ? [{ subpath, types }] : [];
});

const sourceFor = (types: string): string => {
  const base = join(ROOT, types.replace(/^\.\/dist\//, 'src/').replace(/\.d\.ts$/, ''));
  for (const ext of ['.ts', '.tsx']) {
    if (ts.sys.fileExists(base + ext)) return base + ext;
  }
  throw new Error(`no source file for ${types}`);
};

const actual = (() => {
  const files = entries.map((e) => sourceFor(e.types));
  const config = ts.getParsedCommandLineOfConfigFile(
    join(ROOT, 'tsconfig.json'),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: () => undefined,
    },
  );
  const program = ts.createProgram(files, { ...config?.options, noEmit: true });
  const checker = program.getTypeChecker();
  const out: Record<string, string[]> = {};
  entries.forEach((e, i) => {
    const source = program.getSourceFile(files[i] as string);
    const symbol = source && checker.getSymbolAtLocation(source);
    if (!symbol) throw new Error(`cannot read the exports of ${e.subpath}`);
    out[e.subpath] = checker
      .getExportsOfModule(symbol)
      .map((s) => s.name)
      .sort();
  });
  return out;
})();

describe('export surface', () => {
  it('lists exactly the entry points package.json exports', () => {
    expect(
      Object.keys(committed).sort(),
      `entry points in ${LIST} differ from package.json exports`,
    ).toEqual(Object.keys(actual).sort());
  });

  for (const { subpath } of entries) {
    it(`${subpath} exports exactly the committed names`, () => {
      const listed = new Set(committed[subpath] ?? []);
      const real = new Set(actual[subpath]);
      const missing = [...listed].filter((n) => !real.has(n));
      const added = [...real].filter((n) => !listed.has(n));
      const said = [
        ...missing.map(
          (n) =>
            `${subpath}: "${n}" is gone: an app importing it breaks. Restore it, or remove it from ${LIST} on purpose`,
        ),
        ...added.map((n) => `${subpath}: "${n}" is new: add it to the list in ${LIST}`),
      ];
      expect(said).toEqual([]);
    });
  }
});
