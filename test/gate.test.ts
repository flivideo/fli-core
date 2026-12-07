/**
 * fli-core's own gate (AS-02b, 8 Dec 2026): the pre-push hook runs the fast check only (typecheck), so nobody is
 * tempted to skip it; CI runs typecheck, lint and test on every push and pull request, and the merge gate reads CI.
 * `npm install` turns the hook on: `prepare` builds, then runs fli-core's own `fli-skill hooks` (this checkout only,
 * never fails an install). The released tarball ships no `prepare` (release-package.test.ts), so apps never run it.
 */
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');

describe('the gate', () => {
  it('the pre-push hook runs the typecheck, no suite, and can run', () => {
    const hook = read('.githooks', 'pre-push');
    expect(hook.startsWith('#!/bin/sh')).toBe(true);
    expect(hook).toContain('set -e');
    expect(hook).toContain('unset $(git rev-parse --local-env-vars)');
    expect(hook).toContain('npm run --silent typecheck');
    expect(hook).not.toMatch(/npm (run --silent )?(test|lint)|vitest/);
    expect(statSync(join(ROOT, '.githooks', 'pre-push')).mode & 0o111).not.toBe(0);
  });

  it('CI runs typecheck, lint and test on GitHub runners, on push and pull_request', () => {
    const ci = read('.github', 'workflows', 'ci.yml');
    expect(ci).toMatch(/^\s*push:/m);
    expect(ci).toMatch(/^\s*pull_request:/m);
    expect(ci).toContain('runs-on: ubuntu-latest');
    expect(ci).not.toMatch(/self-hosted/);
    for (const step of ['npm run typecheck', 'npm run lint', 'npm test'])
      expect(ci).toContain(step);
  });

  it('npm install turns the hook on: prepare builds, then runs fli-skill hooks', () => {
    const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
    expect(pkg.scripts.prepare).toBe('npm run build && node dist/bin/fli-skill.js hooks');
  });

  it('the README says how the hook is turned on', () => {
    expect(read('README.md')).toContain('git config core.hooksPath .githooks');
    expect(read('README.md')).toContain('`prepare` builds, then runs `fli-skill hooks`');
  });
});
