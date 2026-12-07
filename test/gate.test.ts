/**
 * fli-core's own gate: the pre-push hook and CI run typecheck, lint and test. The hook is turned on per clone with
 * `git config core.hooksPath .githooks`, never from `prepare` (a failure there would break every app's install).
 */
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');

describe('the gate', () => {
  it('the pre-push hook runs typecheck, lint and test and can run', () => {
    const hook = read('.githooks', 'pre-push');
    expect(hook.startsWith('#!/bin/sh')).toBe(true);
    expect(hook).toContain('set -e');
    expect(hook).toContain('unset $(git rev-parse --local-env-vars)');
    expect(hook).toContain('npm run --silent typecheck');
    expect(hook).toContain('npm run --silent lint');
    expect(hook).toContain('npm test');
    expect(statSync(join(ROOT, '.githooks', 'pre-push')).mode & 0o111).not.toBe(0);
  });

  it('CI runs the same three on GitHub runners, on push and pull_request', () => {
    const ci = read('.github', 'workflows', 'ci.yml');
    expect(ci).toMatch(/^\s*push:/m);
    expect(ci).toMatch(/^\s*pull_request:/m);
    expect(ci).toContain('runs-on: ubuntu-latest');
    expect(ci).not.toMatch(/self-hosted/);
    for (const step of ['npm run typecheck', 'npm run lint', 'npm test'])
      expect(ci).toContain(step);
  });

  it('the hook is not installed from package.json (prepare stays the build)', () => {
    const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
    expect(pkg.scripts.prepare).toBe('npm run build');
    expect(JSON.stringify(pkg.scripts)).not.toContain('hooksPath');
  });

  it('the README says how to turn the hook on', () => {
    expect(read('README.md')).toContain('git config core.hooksPath .githooks');
  });
});
