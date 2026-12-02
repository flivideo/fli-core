import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { openRpcText } from '../src/openrpc.js';
import { runSkillCli } from '../src/skill-cli.js';
import { checkSkill, loadSkillProject } from '../src/skill-source.js';
import { manifest, makeProject, type Project } from './helpers/mcp-fixture.js';

const made: Project[] = [];
afterEach(() => {
  for (const p of made.splice(0)) rmSync(p.root, { recursive: true, force: true });
});

/** A project whose manifest comes from a generator command that prints `source/openrpc.txt` (the "verb source"). */
function generated(): Project {
  const p = makeProject();
  made.push(p);
  mkdirSync(path.join(p.root, 'source'));
  writeFileSync(path.join(p.root, 'source', 'openrpc.txt'), openRpcText(manifest()));
  writeFileSync(
    path.join(p.root, 'gen.mjs'),
    "import { readFileSync } from 'node:fs';\nprocess.stdout.write(readFileSync('source/openrpc.txt', 'utf8'));\n",
  );
  const config = path.join(p.root, 'skill', 'skill.config.json');
  const now = JSON.parse(readFileSync(config, 'utf8')) as Record<string, unknown>;
  writeFileSync(config, JSON.stringify({ ...now, manifestCommand: ['node', 'gen.mjs'] }));
  return p;
}

const run = (p: Project, command: string) => {
  const lines: string[] = [];
  const code = runSkillCli([command], { root: p.root, out: (l) => lines.push(l) });
  return { code, text: lines.join('\n') };
};

describe('verb source → manifest → tools → skill, one command', () => {
  it('is current when the generator prints what is committed', () => {
    const p = generated();
    expect(checkSkill(loadSkillProject(p.root))).toEqual([]);
    expect(run(p, 'check')).toEqual({ code: 0, text: 'skill is current.' });
  });

  it('fails check when the verb source moved and the manifest did not', () => {
    const p = generated();
    const doc = manifest();
    (doc.methods.find((m) => m.name === 'cut.list') as { summary: string }).summary = 'Changed.';
    writeFileSync(path.join(p.root, 'source', 'openrpc.txt'), openRpcText(doc));
    const result = run(p, 'check');
    expect(result.code).toBe(1);
    expect(result.text).toMatch(
      /api\/openrpc\.json:\d+ manifest-stale differs from what the verb source/,
    );
  });

  it('build writes the manifest, then the tools and skill from it, and check passes', () => {
    const p = generated();
    const doc = manifest();
    (doc.methods.find((m) => m.name === 'cut.list') as { summary: string }).summary = 'Changed.';
    writeFileSync(path.join(p.root, 'source', 'openrpc.txt'), openRpcText(doc));
    const built = run(p, 'build');
    expect(built.code).toBe(0);
    expect(built.text).toContain('openrpc.json');
    expect(readFileSync(path.join(p.root, 'api', 'openrpc.json'), 'utf8')).toBe(openRpcText(doc));
    expect(readFileSync(path.join(p.root, 'api', 'mcp-tools.json'), 'utf8')).toContain('Changed.');
    // The prose mentions cut.list, which changed: only the stamp is left to do, not the manifest.
    expect(run(p, 'check').text).not.toContain('manifest-stale');
  });

  it('says so when the generator itself fails', () => {
    const p = generated();
    writeFileSync(path.join(p.root, 'gen.mjs'), 'process.stderr.write("boom"); process.exit(3);\n');
    const result = run(p, 'check');
    expect(result.code).toBe(1);
    expect(result.text).toContain('manifest-stale');
    expect(result.text).toContain('boom');
  });

  it('leaves an app without manifestCommand exactly as before', () => {
    const p = makeProject();
    made.push(p);
    expect(loadSkillProject(p.root).manifestCommand).toBeUndefined();
    expect(run(p, 'check').code).toBe(0);
  });
});

describe('"gaps": true in skill.config.json', () => {
  it('adds the gap sentence to the first rule; without it the skill is the same bytes as before', () => {
    const plain = makeProject();
    made.push(plain);
    expect(readFileSync(path.join(plain.root, 'skill', 'SKILL.md'), 'utf8')).not.toContain(
      'is a gap, not a puzzle',
    );
    const p = makeProject();
    made.push(p);
    const config = path.join(p.root, 'skill', 'skill.config.json');
    const now = JSON.parse(readFileSync(config, 'utf8')) as Record<string, unknown>;
    writeFileSync(config, JSON.stringify({ ...now, gaps: true }));
    expect(run(p, 'check').text).toContain('generated-stale');
    expect(run(p, 'build').code).toBe(0);
    const text = readFileSync(path.join(p.root, 'skill', 'SKILL.md'), 'utf8');
    expect(text).toContain('is a gap, not a puzzle');
    expect(text.indexOf('is a gap, not a puzzle')).toBeLessThan(text.indexOf('<!-- stop:end -->'));
    expect(run(p, 'check').text).not.toContain('generated-stale');
  });
});
