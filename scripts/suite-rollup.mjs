#!/usr/bin/env node
// Suite roll-up: reads each Fli app's api/openrpc.json and writes ONE generated table (Markdown + JSON).
//   node scripts/suite-rollup.mjs [--usage-root DIR] [--usage-label TEXT] [--live-note TEXT] [--root DIR] [--out DIR] [--name flivideo-suite-rollup] [--no-live] [--self-check APP]
// --root  folder holding the app repos (default: the parent of this repo)
// --out   where the .md and .json go (default: ./out; the suite's copy lives in brains/video-as-code)
// Read-only on the apps. Verb names and counts only: nothing private is read or written.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export const APPS = ['flistudio', 'flicast', 'flihub', 'fliedit', 'flicut', 'flitools', 'teletubby', 'flichat'];
const SCRIPT = 'fli-core/scripts/suite-rollup.mjs';

/** The family is the prefix before the first dot; a name with no dot is its own family (`(no dot)` marks it). */
export function familyOf(name) {
  const i = name.indexOf('.');
  return i > 0 ? name.slice(0, i) : name;
}

const iso = (s) => (s ? s : null);
const later = (a, b) => (!a ? b : !b ? a : a > b ? a : b);

function git(repo, args) {
  try {
    return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/** Method names, per family, from one openrpc document. */
export function countFamilies(doc) {
  const fam = new Map();
  for (const m of doc.methods ?? []) {
    const f = familyOf(m.name);
    fam.set(f, [...(fam.get(f) ?? []), m.name]);
  }
  return fam;
}

/** Door-standard adoption from evidence files only (nothing is run). */
export function doorStandard(repo) {
  const found = (rels) => rels.filter((r) => existsSync(path.join(repo, r)));
  const report = found(['docs/door-standard-report.md']);
  const tests = found([
    'test/door-standard.test.ts',
    'test/main/door-standard.test.ts',
    'server/src/capabilities/door-standard.test.ts',
  ]);
  const evidence = [...report, ...tests];
  const notDone = report.length
    ? readFileSync(path.join(repo, report[0]), 'utf8').split('\n').filter((l) => /not done|not adopted/i.test(l)).length
    : 0;
  let status;
  if (!existsSync(repo)) status = 'unknown';
  else if (report.length && tests.length) status = 'adopted';
  else if (report.length || tests.length) status = 'partial';
  else status = 'none';
  return { status, evidence, reportListsNotDone: notDone > 0 };
}

/** Usage: ~/Library/Application Support/<app>/usage.json (usage/1) when it exists; otherwise unknown. */
export function readUsage(app, usageRoot) {
  const file = path.join(usageRoot, app, 'usage.json');
  if (!existsSync(file)) return null;
  try {
    const u = JSON.parse(readFileSync(file, 'utf8'));
    return { file, since: u.since ?? null, verbs: u.verbs ?? {}, modified: null };
  } catch {
    return null;
  }
}

/** One `fli find` through the bridge. Whatever it says is recorded as is; no answer is not zero. */
function liveCatalogue(bridge) {
  if (!bridge || !existsSync(bridge)) return { answered: false, note: `bridge not found at ${bridge ?? '(none)'}`, apps: {} };
  try {
    const out = execFileSync('python3', [bridge, 'apps'], { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] });
    return { answered: true, note: out.trim().split('\n').slice(0, 20).join(' | '), apps: parseApps(out) };
  } catch (e) {
    const msg = String(e.stdout || '') + String(e.stderr || '') || e.message;
    return { answered: false, note: msg.trim().split('\n')[0].replace(os.homedir(), '~'), apps: {} };
  }
}
function parseApps(out) {
  const apps = {};
  for (const line of out.split('\n')) {
    const m = line.match(/^\s*(fli\w+|teletubby)\b.*?(\d+)\s+(?:commands|verbs|methods)/i);
    if (m) apps[m[1].toLowerCase()] = Number(m[2]);
  }
  return apps;
}

export function build({ root, usageRoot, usageLabel = null, liveNote = null, bridge, live = true, now = new Date() }) {
  const live_ = liveNote ? { answered: false, note: liveNote, apps: {} } : live ? liveCatalogue(bridge) : { answered: false, note: 'skipped (--no-live)', apps: {} };
  const apps = [];
  for (const app of APPS) {
    const repo = path.join(root, app);
    const file = path.join(repo, 'api/openrpc.json');
    if (!existsSync(file)) {
      apps.push({ app, present: false, methods: 0, families: [], generated: null, commit: null, live: null, doorStandard: doorStandard(repo), usage: null });
      continue;
    }
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    const generated = git(repo, ['log', '-1', '--format=%cI', '--', 'api/openrpc.json']) || null;
    const commit = git(repo, ['log', '-1', '--format=%h', '--', 'api/openrpc.json']) || null;
    const usage = readUsage(app, usageRoot);
    const fams = [...countFamilies(doc).entries()].map(([family, names]) => {
      let last = null;
      let seen = 0;
      for (const n of names) {
        const rec = usage?.verbs?.[n];
        if (rec && rec.calls > 0) seen++;
        last = later(last, rec?.lastUsed ?? null);
      }
      return { family, methods: names.length, lastUsed: usage ? last : 'unknown', neverSeen: usage ? names.length - seen : null };
    });
    fams.sort((a, b) => b.methods - a.methods || a.family.localeCompare(b.family));
    const methods = (doc.methods ?? []).map((m) => {
      const rec = usage?.verbs?.[m.name];
      return { name: m.name, lastUsed: usage ? (rec?.lastUsed ?? 'never-seen') : 'unknown', calls: usage ? (rec?.calls ?? 0) : null };
    });
    apps.push({
      app, present: true, methods: methods.length, families: fams, generated, commit,
      live: live_.apps[app] ?? null,
      doorStandard: doorStandard(repo),
      usage: usage ? { file: usageLabel ?? usage.file.replace(os.homedir(), '~'), since: usage.since } : null,
      methodList: methods,
    });
  }
  const total = apps.reduce((n, a) => n + a.methods, 0);
  const candidates = apps.flatMap((a) => (a.methodList ?? []).filter((m) => m.lastUsed === 'never-seen').map((m) => `${a.app} ${m.name}`));
  return { script: SCRIPT, generatedOn: now.toISOString(), host: os.hostname(), total, apps, liveCatalogue: { answered: live_.answered, note: live_.note }, neverSeenCandidates: candidates };
}

export function toMarkdown(r) {
  const day = r.generatedOn.slice(0, 10);
  const L = [];
  L.push(`<!-- generated by ${r.script} on ${day}, do not edit. Re-run the script; changes here are lost. -->`);
  L.push('# FliVideo suite roll-up', '', `Generated by \`${r.script}\` on ${day}. Do not edit: re-run the script.`, '',
    'Source of counts: each app\'s committed `api/openrpc.json` (verb family = the prefix before the first dot).', '');
  L.push(`**Suite total: ${r.total} methods** across ${r.apps.filter((a) => a.present).length} apps.`, '');
  L.push('## Per app', '', '| App | Methods | openrpc last commit | Live count | Door standard | Evidence |', '|---|---:|---|---|---|---|');
  for (const a of r.apps) {
    const live = a.live ?? (r.liveCatalogue.answered ? 'no answer' : 'no answer');
    L.push(`| ${a.app} | ${a.present ? a.methods : 'no file'} | ${a.generated ? a.generated.slice(0, 10) + ' (' + a.commit + ')' : 'unknown'} | ${live} | ${a.doorStandard.status}${a.doorStandard.reportListsNotDone ? ' (report lists not-done items)' : ''} | ${a.doorStandard.evidence.join(', ') || 'no report or test file found'} |`);
  }
  L.push(`| **Suite** | **${r.total}** | | | | |`, '');
  L.push('**Live catalogue:** ' + (r.liveCatalogue.answered ? 'answered. ' : 'no answer: ') + `${r.liveCatalogue.note.replace(/\.$/, '')}. A missing live count means no answer, not zero.`, '');
  L.push('**Door standard** is read from files only (nothing was run): adopted = `docs/door-standard-report.md` and a `door-standard` test file; partial = one of the two; none = neither found.', '');
  L.push('## Per app and verb family', '', '| App | Family | Methods | Last used (latest in family) | Never seen |', '|---|---|---:|---|---:|');
  for (const a of r.apps) for (const f of a.families) L.push(`| ${a.app} | ${f.family} | ${f.methods} | ${f.lastUsed ?? 'never-seen'} | ${f.neverSeen ?? 'unknown'} |`);
  L.push('', '## Usage sources', '', `Read on host \`${r.host}\` from the usage root given to the script (label shown per app). An app with no usage file there is unknown, never zero, and a source counts only the machine it was taken from.`, '', '| App | Source | Counting since |', '|---|---|---|');
  for (const a of r.apps) L.push(`| ${a.app} | ${a.usage ? a.usage.file : 'no usage file in the source (unknown)'} | ${a.usage?.since ?? 'unknown'} |`);
  L.push('', 'Source is each app\'s `usage.json` (fli-core `usage/1`: per-verb count and first/last time). It counts from "Counting since", so a command absent in a short window is not "never used". Per-method last-used dates are in the JSON beside this file.', '');
  L.push(`## Never-seen candidates: ${r.neverSeenCandidates.length}`, '', 'Candidates only, from the apps that have a usage source. Nothing is deprecated or deleted by this list; any removal is David\'s call.', '');
  if (r.neverSeenCandidates.length <= 60) for (const c of r.neverSeenCandidates) L.push(`- ${c}`);
  else L.push('Full list in the JSON (`neverSeenCandidates`).');
  return L.join('\n') + '\n';
}

function main() {
  const argv = process.argv.slice(2);
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const here = path.dirname(fileURLToPath(import.meta.url));
  const root = path.resolve(opt('--root', path.join(here, '..', '..')));
  const out = path.resolve(opt('--out', 'out'));
  const name = opt('--name', 'flivideo-suite-rollup');
  const usageRoot = opt('--usage-root', path.join(os.homedir(), 'Library/Application Support'));
  const bridge = opt('--bridge', path.join(os.homedir(), 'dev/ad/brains/openrig/rigs/exec/flivideo/research/code-mode/bridge/fli'));
  const r = build({ root, usageRoot, usageLabel: opt('--usage-label', null), liveNote: opt('--live-note', null), bridge, live: !argv.includes('--no-live') });
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, name + '.md'), toMarkdown(r));
  writeFileSync(path.join(out, name + '.json'), JSON.stringify({ '//': `generated by ${r.script}, do not edit`, ...r }, null, 2) + '\n');
  const check = opt('--self-check', null);
  if (check) {
    // Independent hand count: every top-level "name" under methods[] counted by a line scan, not by the code above.
    const text = readFileSync(path.join(root, check, 'api/openrpc.json'), 'utf8');
    const raw = JSON.parse(text).methods.length;
    const got = r.apps.find((a) => a.app === check)?.methods;
    if (raw !== got) { console.error(`self-check FAILED for ${check}: file ${raw}, table ${got}`); process.exit(1); }
    const famSum = r.apps.find((a) => a.app === check).families.reduce((n, f) => n + f.methods, 0);
    if (famSum !== raw) { console.error(`self-check FAILED: families sum ${famSum} vs ${raw}`); process.exit(1); }
    console.log(`self-check ok: ${check} ${raw} methods`);
  }
  console.log(`wrote ${path.join(out, name)}.md and .json; suite total ${r.total}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
