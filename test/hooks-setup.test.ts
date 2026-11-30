import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setupHooks } from '../src/hooks-setup.js';
import { runSkillCli } from '../src/skill-cli.js';

let tmp: string;
let main: string;
let tree: string;

// Nothing of this machine's git config, nor a hook's GIT_DIR (this suite runs inside pre-push too).
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const run = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-C', cwd, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
const config = (cwd: string, ...args: string[]): string => {
  try {
    return run(cwd, 'config', ...args);
  } catch {
    return '';
  }
};

const addHook = (root: string) => {
  mkdirSync(path.join(root, '.githooks'), { recursive: true });
  const hook = path.join(root, '.githooks', 'pre-push');
  writeFileSync(hook, '#!/bin/sh\necho refused-by-hook >&2\nexit 1\n');
  chmodSync(hook, 0o755);
};

beforeEach(() => {
  for (const key of Object.keys(process.env)) {
    if (key.startsWith('GIT_')) Reflect.deleteProperty(process.env, key);
  }
  tmp = mkdtempSync(path.join(os.tmpdir(), 'fli-hooks-'));
  main = path.join(tmp, 'main');
  tree = path.join(tmp, 'tree');
  mkdirSync(main);
  run(main, 'init', '-q', '-b', 'main');
  run(main, 'commit', '-q', '--allow-empty', '-m', 'first');
  run(main, 'worktree', 'add', '-q', tree, '-b', 'side');
  addHook(tree);
});
afterEach(() => rmSync(tmp, { recursive: true, force: true }));

describe('setupHooks', () => {
  it('turns the hooks on for this checkout only, and a push runs them', () => {
    expect(setupHooks(tree)).toMatchObject({ installed: true });
    expect(setupHooks(tree)).toMatchObject({ installed: true });
    expect(config(tree, '--get', 'core.hooksPath')).toBe('.githooks');
    expect(config(main, '--get', 'core.hooksPath')).toBe('');
    expect(config(main, '--local', '--get', 'core.hooksPath')).toBe('');
    const bare = path.join(tmp, 'bare.git');
    execFileSync('git', ['init', '-q', '--bare', bare], { env });
    expect(() => run(tree, 'push', bare, 'side')).toThrow(/refused-by-hook/);
    expect(() => run(main, 'push', bare, 'main')).not.toThrow();
  });

  it('works in the main checkout too, and over the shared setting an older prepare left', () => {
    addHook(main);
    run(main, 'config', 'core.hooksPath', '.githooks');
    expect(setupHooks(main)).toMatchObject({ installed: true });
    expect(config(main, '--worktree', '--get', 'core.hooksPath')).toBe('.githooks');
  });

  it('leaves another hooks setup, a subfolder, a folder with no hooks and a non-repository alone', () => {
    const sub = path.join(tree, '.githooks');
    expect(setupHooks(sub).message).toContain('repository root');
    expect(setupHooks(main).message).toContain('no .githooks folder');
    expect(setupHooks(tmp).message).toContain('not a git checkout');
    run(main, 'config', 'core.hooksPath', '.husky/_');
    expect(setupHooks(tree).message).toContain('.husky/_');
    run(main, 'config', '--unset', 'core.hooksPath');
    run(main, 'config', 'core.worktree', main);
    expect(setupHooks(tree).message).toContain('core.worktree');
    expect(config(main, '--get', 'extensions.worktreeConfig')).toBe('');
  });

  it('is the `fli-skill hooks` command, which never fails an install', () => {
    const said: string[] = [];
    expect(runSkillCli(['hooks'], { root: tmp, out: (l) => said.push(l) })).toBe(0);
    expect(runSkillCli(['hooks'], { root: tree, out: (l) => said.push(l) })).toBe(0);
    expect(said.join('\n')).toMatch(/not a git checkout[\s\S]*this checkout only/);
  });
});
