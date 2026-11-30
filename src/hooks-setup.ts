import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';

/**
 * Turn an app's committed hooks on (`.githooks/`), for THIS checkout only. Run by the app's `prepare` script, so
 * `npm install` is all a builder does.
 *
 * `git config core.hooksPath` writes the config every checkout of the repository shares: a worktree's install changed
 * the main checkout too, so builders unset it by hand and then had no hook. The setting is written to the checkout's
 * own config instead (`git config --worktree`). It never fails an install.
 */

export const HOOKS_DIR = '.githooks';

export type HooksSetup = { installed: boolean; message: string };

const git = (root: string, args: string[]): string | null => {
  try {
    return execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return null;
  }
};

export function setupHooks(root: string): HooksSetup {
  const skipped = (why: string): HooksSetup => ({
    installed: false,
    message: `hooks not set: ${why}`,
  });
  const top = git(root, ['rev-parse', '--show-toplevel']);
  if (top === null) return skipped('not a git checkout');
  if (realpathSync(top) !== realpathSync(root))
    return skipped(`run from the repository root, ${top}`);
  if (!existsSync(path.join(root, HOOKS_DIR))) return skipped(`there is no ${HOOKS_DIR} folder`);
  const shared = git(root, ['config', '--local', '--get', 'core.hooksPath']);
  if (shared !== null && shared !== HOOKS_DIR) {
    return skipped(`this repository already sets core.hooksPath to ${shared}`);
  }
  // git: these two must move to the main checkout's own config before per-checkout config is turned on.
  if (
    git(root, ['config', '--local', '--get', 'core.worktree']) !== null ||
    git(root, ['config', '--local', '--type=bool', '--get', 'core.bare']) === 'true'
  ) {
    return skipped('the shared config sets core.worktree or core.bare=true');
  }
  if (
    git(root, ['config', '--local', 'extensions.worktreeConfig', 'true']) === null ||
    git(root, ['config', '--worktree', 'core.hooksPath', HOOKS_DIR]) === null
  ) {
    return skipped('git refused the setting');
  }
  return { installed: true, message: `hooks set: ${HOOKS_DIR}, this checkout only` };
}
