#!/usr/bin/env node
/**
 * Packs the release tarball an app pins by URL: flivideo-core-<version>.tgz, written to <outDir>.
 *
 * Usage: npm run build && node scripts/pack-release.mjs <outDir>
 *
 * It is `npm pack` with one change: the packed package.json has no `prepare` script. A git pin needs `prepare` (it
 * builds dist/ on install), so the repo keeps it. A tarball already holds dist/, and npm 11 treats `prepare` in a
 * tarball dependency as an install script: blocked by default, but if an app ever allowed it, its install would run
 * `npm run build`, which deletes dist/ and then fails (an app has no tsc). Without it the install unpacks and builds
 * nothing. The repo's own package.json is never touched: the pack is staged in a temp folder.
 *
 * Prints the tarball's absolute path as its last line.
 */
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const outDir = process.argv[2];
if (!outDir) {
  console.error('usage: node scripts/pack-release.mjs <outDir>');
  process.exit(2);
}
if (!existsSync(join(ROOT, 'dist', 'index.js'))) {
  console.error('dist/ is not built: run `npm run build` first');
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
delete pkg.scripts.prepare;

const stage = mkdtempSync(join(tmpdir(), 'fli-core-pack-'));
try {
  writeFileSync(join(stage, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  for (const name of ['README.md', 'LICENSE', ...pkg.files])
    cpSync(join(ROOT, name), join(stage, name), { recursive: true });
  const out = resolve(outDir);
  mkdirSync(out, { recursive: true });
  const [result] = JSON.parse(
    execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', out], {
      cwd: stage,
      encoding: 'utf8',
    }),
  );
  console.log(join(out, result.filename));
} finally {
  rmSync(stage, { recursive: true, force: true });
}
