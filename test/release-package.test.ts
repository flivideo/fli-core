/**
 * The release tarball (AS-D2): a `v*` tag makes GitHub's runners pack fli-core once and attach
 * flivideo-core-<version>.tgz to that tag's Release, so an app pins a URL and its install builds nothing.
 * scripts/pack-release.mjs is the one packing step, used by CI and by hand.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const pkg = JSON.parse(read('package.json')) as {
  version: string;
  scripts: Record<string, string>;
};

describe('the release tarball', () => {
  let out = '';
  let tarball = '';
  const entries = () =>
    execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' }).trim().split('\n').sort();
  const packedJson = () =>
    JSON.parse(
      execFileSync('tar', ['-xzOf', tarball, 'package/package.json'], { encoding: 'utf8' }),
    ) as {
      version: string;
      scripts: Record<string, string>;
    };

  beforeAll(() => {
    if (!existsSync(join(ROOT, 'dist', 'index.js')))
      execFileSync('npm', ['run', 'build'], { cwd: ROOT });
    out = mkdtempSync(join(tmpdir(), 'fli-core-release-'));
    const printed = execFileSync('node', [join(ROOT, 'scripts', 'pack-release.mjs'), out], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    tarball = printed.trim().split('\n').at(-1) ?? '';
  }, 120_000);
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  it('is named flivideo-core-<version>.tgz', () => {
    expect(basename(tarball)).toBe(`flivideo-core-${pkg.version}.tgz`);
    expect(existsSync(tarball)).toBe(true);
  });

  it('holds exactly the files `npm pack` would ship, dist/ included', () => {
    const [plain] = JSON.parse(
      execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
        cwd: ROOT,
        encoding: 'utf8',
      }),
    ) as [{ files: { path: string }[] }];
    expect(entries()).toEqual(plain.files.map((f) => `package/${f.path}`).sort());
    expect(entries()).toContain('package/dist/index.js');
  });

  it('ships no prepare script, and is otherwise the repo package.json', () => {
    const packed = packedJson();
    expect(packed.scripts.prepare).toBeUndefined();
    expect(pkg.scripts.prepare).toBe('npm run build && node dist/bin/fli-skill.js hooks');
    const rest = Object.fromEntries(
      Object.entries(pkg.scripts).filter(([name]) => name !== 'prepare'),
    );
    expect(packed).toEqual({ ...JSON.parse(read('package.json')), scripts: rest });
  });

  it('leaves the repo package.json untouched', () => {
    expect(JSON.parse(read('package.json'))).toEqual(pkg);
  });

  it('CI packs it on a v* tag on GitHub runners and attaches it to the Release; no registry publish', () => {
    const wf = read('.github', 'workflows', 'release.yml');
    expect(wf).toMatch(/tags: \['v\*'\]/);
    expect(wf).toMatch(/^\s*workflow_dispatch:/m);
    expect(wf).toContain('runs-on: ubuntu-latest');
    expect(wf).not.toMatch(/self-hosted/);
    for (const step of [
      'npm run typecheck',
      'npm run lint',
      'npm test',
      'node scripts/pack-release.mjs',
    ])
      expect(wf).toContain(step);
    expect(wf).toContain('gh release create');
    expect(wf).not.toMatch(/npm publish/);
  });

  it('the README says how an app pins the release URL', () => {
    expect(read('README.md')).toContain(
      'https://github.com/flivideo/fli-core/releases/download/vX/flivideo-core-X.tgz',
    );
  });
});
