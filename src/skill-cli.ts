import path from 'node:path';
import { errorMessage } from './fs-utils.js';
import { setupHooks } from './hooks-setup.js';
import {
  checkSkill,
  loadSkillProject,
  skillsOf,
  problemText,
  stampSkill,
  type SkillOptions,
  writeManifest,
  staleStamps,
  writeSkill,
} from './skill-source.js';

/** Every stale verb across the app's served skills, sorted, once each. */
const staleVerbs = (project: SkillOptions): string[] =>
  [...new Set(skillsOf(project).flatMap((skill) => staleStamps(skill).map((s) => s.verb)))].sort();

/** The `fli-skill` command, run from an app's repository root. */

export type SkillCliOptions = {
  root?: string;
  out?: (line: string) => void;
};

const USAGE = `usage: fli-skill build            write the manifest (when skill.config.json has manifestCommand), the verb
                              reference, the verb block in SKILL.md and the tool list
       fli-skill check            fail on any drift: verb source → manifest → tools → skill
       fli-skill stamp --verbs a,b  say the prose was re-read against exactly these changed verbs
       fli-skill hooks            turn on .githooks for this checkout only (for "prepare"; never fails)`;

function verbsArgument(args: readonly string[]): string[] | null {
  const at = args.findIndex((a) => a === '--verbs' || a.startsWith('--verbs='));
  if (at < 0) return null;
  const arg = args[at] as string;
  const value = arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : (args[at + 1] ?? '');
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Returns the exit code: 0 fine, 1 drift or a refusal, 2 a wrong command. */
export function runSkillCli(argv: readonly string[], options: SkillCliOptions = {}): number {
  const out = options.out ?? ((line: string) => process.stdout.write(`${line}\n`));
  const [command, ...args] = argv;
  if (command === 'hooks') {
    out(`fli-skill: ${setupHooks(options.root ?? process.cwd()).message}`);
    return 0;
  }
  if (command !== 'build' && command !== 'check' && command !== 'stamp') {
    out(USAGE);
    return 2;
  }
  try {
    let project = loadSkillProject(options.root ?? process.cwd());
    if (command === 'build') {
      const manifestChanged = project.manifestCommand ? writeManifest(project) : false;
      // The skill and tools are built from the manifest just written, not the one read before.
      if (manifestChanged) project = loadSkillProject(options.root ?? process.cwd());
      const changed = writeSkill(project);
      if (manifestChanged) changed.unshift(project.manifestFile ?? 'manifest');
      for (const file of changed) out(`wrote ${file}`);
      out(`skill built: ${changed.length} file(s) changed.`);
      return 0;
    }
    if (command === 'check') {
      const problems = checkSkill(project);
      for (const problem of problems) out(problemText(problem));
      const stale = problems.filter((p) => p.rule === 'stamp-stale').length;
      if (stale > 0) {
        out(`re-read the prose, then: fli-skill stamp --verbs ${staleVerbs(project).join(',')}`);
      }
      out(
        problems.length === 0
          ? 'skill is current.'
          : `skill check failed: ${problems.length} problem(s).`,
      );
      return problems.length === 0 ? 0 : 1;
    }
    const stale = skillsOf(project).flatMap((skill, i) =>
      staleStamps(skill).map((s) => ({
        ...s,
        file: i === 0 ? s.file : `${path.basename(skill.dir)}/${s.file}`,
      })),
    );
    for (const s of stale) {
      out(`\n=== ${s.verb} (${s.file}:${s.line})\n--- old`);
      out(s.old ?? '(never stamped)');
      out('--- new');
      out(s.new);
    }
    const verbs = verbsArgument(args);
    if (verbs === null) {
      out(
        stale.length === 0
          ? 'Nothing is stale.'
          : `\nNot stamped. Re-read the prose, then: fli-skill stamp --verbs ${staleVerbs(project).join(',')}`,
      );
      return stale.length === 0 ? 0 : 1;
    }
    // Every stale verb must be named, across all the app's skills; each skill's lock takes its own.
    const everyStale = staleVerbs(project);
    if (everyStale.length === 0) throw new Error('Nothing is stale, so there is nothing to stamp.');
    if (verbs.slice().sort().join(',') !== everyStale.join(',')) {
      throw new Error(`Name exactly the stale verbs: --verbs ${everyStale.join(',')}`);
    }
    for (const skill of skillsOf(project)) {
      const own = staleStamps(skill).map((s) => s.verb);
      if (own.length > 0) stampSkill(skill, own);
    }
    out(`\nstamped ${verbs.length} verb(s).`);
    return 0;
  } catch (error) {
    out(`fli-skill: ${errorMessage(error)}`);
    return 1;
  }
}
