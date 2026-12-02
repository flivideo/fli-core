#!/usr/bin/env node
/**
 * Consistency report: how many verbs in every Fli app are "on the standard, emits".
 *
 * Reads each app's manifest (`api/openrpc.json`) straight from the app's `origin/main` (git objects only: no live
 * checkout is read or touched) and, per app, the result of core's event test kit. Prints, per app:
 *   verbs · on the name rule · described · with side effect and ★ fields · params marked safe · proven to emit
 * then a total ("on the standard, emits" out of all) and every verb that is not, by name, with what it misses.
 *
 * "Proven to emit" comes from core's test kit (`assertEveryVerbEmits`): a kit test calls EVERY verb in the manifest
 * through the real seam and fails unless each publishes exactly one valid event. So a passing kit test proves all of
 * the app's manifest verbs; a missing or failing one proves none. The kit is run in a scratch worktree of origin/main
 * (never the live checkout; `npm ci` runs the install scripts, as the apps build fli-core on install), or read from `--kit-results`.
 *
 * Usage (from a built fli-core: `npm run build` first, the name and secret rules come from `dist/`):
 *   node scripts/consistency-report.mjs [--apps-root DIR] [--only a,b] [--kit-results FILE | --no-kits]
 *                                       [--save-kits FILE] [--json]
 *   --apps-root   folder holding the app repos (default: the folder holding this repo's main checkout)
 *   --only        comma list of app ids (default: all eight)
 *   --kit-results JSON `{ "<app>": { "passed": true, "note": "..." } }` instead of running the kits
 *   --no-kits     skip the kits: nothing is "proven" (the standard column then reads 0)
 *   --save-kits   write the kit results it got to this file (keep it OUTSIDE fli-core: it is a public repo)
 *   --json        machine-readable output
 *
 * Writes nothing into any app. Needs the app repos to have `origin` and `git fetch` access.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** The eight apps. `manifest`: where the verbs list lives on origin/main (null = the app has none). */
const APPS = [
  { id: 'flistudio', name: 'FliStudio', manifest: 'api/openrpc.json' },
  { id: 'flitools', name: 'FliTools', manifest: 'api/openrpc.json' },
  { id: 'flicut', name: 'FliCut', manifest: 'api/openrpc.json' },
  { id: 'flichat', name: 'FliChat', manifest: 'api/openrpc.json' },
  { id: 'flihub', name: 'FliHub', manifest: 'api/openrpc.json' },
  { id: 'fliedit', name: 'FliEdit', manifest: 'api/openrpc.json' },
  { id: 'flicast', name: 'FliCast', manifest: 'api/openrpc.json' },
  { id: 'teletubby', name: 'Teletubby', manifest: 'api/openrpc.json' },
];

// ---- args ----------------------------------------------------------------------------------------------------
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
// Default: the folder that holds the main fli-core checkout (also right when this runs from one of its worktrees).
const mainCheckout = () => {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: here, encoding: 'utf8' }).trim();
    return dirname(common);
  } catch {
    return join(here, '..');
  }
};
const appsRoot = resolve(value('--apps-root') ?? dirname(mainCheckout()));
const only = value('--only')?.split(',');
const apps = APPS.filter((a) => !only || only.includes(a.id));
const asJson = flag('--json');

// ---- core's own rules (so the report cannot drift from them) ----------------------------------------------
const distIndex = join(here, '..', 'dist', 'index.js');
if (!existsSync(distIndex)) {
  console.error('consistency-report: run `npm run build` first (the name and secret rules come from dist/).');
  process.exit(2);
}
const core = await import(pathToFileURL(distIndex).href);
const isKebab = (name) => core.KebabCapabilityName.safeParse(name).success;
const looksSecret = (name) => core.looksSecret(name);
const SIDE_EFFECTS = new Set(core.SideEffects.options);

// ---- git helpers (read-only against the app repos, apart from `fetch` and a scratch worktree) ---------------
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

function readManifest(app) {
  const dir = join(appsRoot, app.id);
  if (!existsSync(dir)) return { error: `no repo at ${dir}` };
  try {
    git(dir, 'fetch', '-q', 'origin');
  } catch (e) {
    return { error: `git fetch failed: ${String(e.message).split('\n')[0]}` };
  }
  const sha = git(dir, 'rev-parse', '--short', 'origin/main').trim();
  if (!app.manifest) return { sha, error: 'the app has no manifest' };
  try {
    return { sha, doc: JSON.parse(git(dir, 'show', `origin/main:${app.manifest}`)) };
  } catch {
    return { sha, error: `no ${app.manifest} on origin/main` };
  }
}

// ---- the per-verb checks ----------------------------------------------------------------------------------
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;

/** What one verb misses (empty = nothing). `emits` is whether the app's kit passed. */
function verbMisses(method, emits) {
  const misses = [];
  if (!isKebab(method.name)) misses.push('name not kebab');
  if (!hasText(method.summary) || method.summary.trim() === method.name) misses.push('no description');
  if (!SIDE_EFFECTS.has(method['x-side-effects'])) misses.push('no side-effect class');
  const fence = method['x-human-only'];
  const fenceOk = typeof fence === 'boolean' || (fence && typeof fence === 'object' && hasText(fence.when));
  if (!fenceOk) misses.push('no ★ (x-human-only)');
  if (method['x-human-only'] !== false && !hasText(method['x-permission'])) misses.push('★ without x-permission');
  const secretSafe = (method.params ?? []).filter((p) => p['x-log-safe'] === true && looksSecret(p.name));
  if (secretSafe.length > 0) misses.push(`secret-looking param marked safe (${secretSafe.map((p) => p.name).join(', ')})`);
  if (!emits) misses.push('not proven to emit');
  return misses;
}

// ---- the kit ------------------------------------------------------------------------------------------------
const stored = value('--kit-results') ? JSON.parse(readFileSync(resolve(value('--kit-results')), 'utf8')) : null;

/** Run the app's kit test(s) in a scratch worktree of origin/main. Returns `{ passed, note }`. */
function runKit(app) {
  const dir = join(appsRoot, app.id);
  let files;
  try {
    files = git(dir, 'grep', '-l', 'assertEveryVerbEmits', 'origin/main', '--', '*.test.ts', '*.test.mjs', '*.test.js')
      .split('\n')
      .map((l) => l.replace(/^origin\/main:/, ''))
      .filter(Boolean);
  } catch {
    files = [];
  }
  if (files.length === 0) return { passed: false, note: 'no kit test (assertEveryVerbEmits) on origin/main' };
  const scratch = mkdtempSync(join(tmpdir(), `consistency-${app.id}-`));
  const tree = join(scratch, app.id);
  try {
    git(dir, 'worktree', 'add', '--detach', tree, 'origin/main');
    const install = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: tree, encoding: 'utf8', env: { ...process.env, ELECTRON_SKIP_BINARY_DOWNLOAD: '1' } });
    if (install.status !== 0) return { passed: false, note: `npm ci failed: ${(install.stderr ?? '').split('\n')[0]}` };
    // A workspace app (FliStudio) tests against its sibling packages' built output: build them first. A failed build
    // is not fatal here: the tests then say what is missing.
    const rootPackage = JSON.parse(readFileSync(join(tree, 'package.json'), 'utf8'));
    if (rootPackage.workspaces && rootPackage.scripts?.build) {
      spawnSync('npm', ['run', 'build'], { cwd: tree, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    }
    // Run each test file from the folder of its own package (a workspace app keeps vitest under `server/`), with
    // coverage off: a one-file run would fail an app's coverage threshold whatever the kit says.
    const byPackage = new Map();
    for (const file of files) {
      let at = dirname(file);
      while (at !== '.' && !existsSync(join(tree, at, 'package.json'))) at = dirname(at);
      byPackage.set(at, [...(byPackage.get(at) ?? []), file.slice(at === '.' ? 0 : at.length + 1)]);
    }
    const failures = [];
    for (const [at, group] of byPackage) {
      const run = spawnSync('npx', ['vitest', 'run', '--coverage.enabled=false', ...group], { cwd: join(tree, at), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      if (run.status !== 0) failures.push(`${at}: ${tail(run)}`);
    }
    return failures.length === 0
      ? { passed: true, note: `kit passed (${files.join(', ')})` }
      : { passed: false, note: `kit FAILED (${files.join(', ')}): ${failures.join(' || ')}` };
  } catch (e) {
    return { passed: false, note: `kit could not run: ${String(e.message).split('\n')[0]}` };
  } finally {
    try {
      git(dir, 'worktree', 'remove', '--force', tree);
    } catch {
      /* the scratch folder goes below either way */
    }
    rmSync(scratch, { recursive: true, force: true });
  }
}
const tail = (run) => `${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split('\n').slice(-3).join(' | ').slice(0, 300);

// ---- build the report -------------------------------------------------------------------------------------
const report = [];
const kitsOut = {};
for (const app of apps) {
  const m = readManifest(app);
  const row = { id: app.id, name: app.name, sha: m.sha ?? '-', error: m.error ?? null, verbs: [], kit: null };
  if (m.doc) {
    row.kit = stored ? (stored[app.id] ?? { passed: false, note: 'not in --kit-results' }) : flag('--no-kits') ? { passed: false, note: 'kits skipped' } : runKit(app);
    kitsOut[app.id] = row.kit;
    for (const method of m.doc.methods ?? []) {
      const misses = verbMisses(method, row.kit.passed);
      const params = method.params ?? [];
      row.verbs.push({
        name: method.name,
        misses,
        // the columns
        kebab: isKebab(method.name),
        described: hasText(method.summary) && method.summary.trim() !== method.name,
        classed: SIDE_EFFECTS.has(method['x-side-effects']) && !misses.some((x) => x.startsWith('no ★') || x.startsWith('★ without')),
        params: params.length,
        safe: params.filter((p) => p['x-log-safe'] === true).length,
      });
    }
  }
  report.push(row);
}
if (value('--save-kits')) writeFileSync(resolve(value('--save-kits')), `${JSON.stringify(kitsOut, null, 2)}\n`);

// ---- print ------------------------------------------------------------------------------------------------
const total = { verbs: 0, ok: 0 };
for (const r of report) {
  total.verbs += r.verbs.length;
  total.ok += r.verbs.filter((v) => v.misses.length === 0).length;
}

if (asJson) {
  console.log(JSON.stringify({ total, apps: report }, null, 2));
  process.exit(0);
}

const pad = (s, n) => String(s).padEnd(n);
const num = (s, n) => String(s).padStart(n);
console.log(`${pad('app', 11)}${pad('origin/main', 12)}${num('verbs', 6)}${num('name', 6)}${num('descr', 7)}${num('effect+★', 9)}${num('safe params', 12)}${num('emits', 7)}${num('standard', 9)}`);
for (const r of report) {
  if (r.error) {
    console.log(`${pad(r.name, 11)}${pad(r.sha, 12)}  ${r.error}`);
    continue;
  }
  const n = r.verbs.length;
  const count = (f) => r.verbs.filter(f).length;
  const params = r.verbs.reduce((s, v) => s + v.params, 0);
  const safe = r.verbs.reduce((s, v) => s + v.safe, 0);
  console.log(
    `${pad(r.name, 11)}${pad(r.sha, 12)}${num(n, 6)}${num(count((v) => v.kebab), 6)}${num(count((v) => v.described), 7)}${num(count((v) => v.classed), 9)}${num(`${safe}/${params}`, 12)}${num(r.kit?.passed ? n : 0, 7)}${num(count((v) => v.misses.length === 0), 9)}`,
  );
}
console.log(`\nTOTAL: ${total.ok} of ${total.verbs} verbs are on the standard and emit.`);

console.log('\nKit results:');
for (const r of report) if (r.kit) console.log(`  ${r.name}: ${r.kit.passed ? 'PASS' : 'NOT PROVEN'} — ${r.kit.note}`);
for (const r of report) if (r.error) console.log(`  ${r.name}: ${r.error}`);

console.log('\nNot on the standard (by name, with what each misses):');
for (const r of report) {
  const bad = r.verbs.filter((v) => v.misses.length > 0);
  if (bad.length === 0) continue;
  // Group by the same set of misses so an app with one cause is one line, not hundreds.
  const groups = new Map();
  for (const v of bad) {
    const key = v.misses.join('; ');
    groups.set(key, [...(groups.get(key) ?? []), v.name]);
  }
  console.log(`\n${r.name} (${bad.length} of ${r.verbs.length})`);
  for (const [misses, names] of groups) console.log(`  misses: ${misses}\n    ${names.join(', ')}`);
}
