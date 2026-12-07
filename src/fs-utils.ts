import { randomBytes } from 'node:crypto';
import {
  chmodSync,
  constants,
  promises as fs,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';
import { issuesOf, type InvalidFile, type ReadFileResult } from './results.js';

export function errorCode(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Write `content` to `target` atomically: a temp file beside the real file, then rename over it. A reader sees the old
 * file or the new one, never half of either.
 *
 * - A symlink is written THROUGH: the file it points at is replaced, the link stays a link (a dangling link gets its
 *   file made where it points).
 * - The file keeps its permissions: an owner-only file is still owner-only after the save. A new file gets the usual
 *   mode (0666 less the umask).
 * - The temp file is removed on every failure; the target is then untouched.
 */
export async function atomicWrite(target: string, content: string): Promise<void> {
  const real = await realTargetOf(target);
  const mode = await fs.stat(real).then(
    (st) => st.mode & 0o7777,
    () => null,
  );
  const tmp = tempPathFor(real);
  try {
    await fs.writeFile(tmp, content, { flag: 'wx', ...(mode === null ? {} : { mode }) });
    if (mode !== null) await fs.chmod(tmp, mode); // the umask may have narrowed the create
    await fs.rename(tmp, real);
  } catch (error) {
    await fs.rm(tmp, { force: true });
    throw error;
  }
}

/** `atomicWrite`, synchronously: for a write that must land before the process exits (a window's close-time save). */
export function atomicWriteSync(target: string, content: string): void {
  const real = realTargetOfSync(target);
  let mode: number | null;
  try {
    mode = statSync(real).mode & 0o7777;
  } catch {
    mode = null;
  }
  const tmp = tempPathFor(real);
  try {
    writeFileSync(tmp, content, { flag: 'wx', ...(mode === null ? {} : { mode }) });
    if (mode !== null) chmodSync(tmp, mode);
    renameSync(tmp, real);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

const MAX_LINKS = 40;

/** The file a write to `target` must replace: `target` itself, or where its symlink (chain) ends, existing or not. */
async function realTargetOf(target: string): Promise<string> {
  let at = path.resolve(target);
  for (let i = 0; i < MAX_LINKS; i++) {
    let link: string;
    try {
      link = await fs.readlink(at);
    } catch (error) {
      const code = errorCode(error);
      if (code === 'EINVAL' || code === 'ENOENT') return at; // not a link, or nothing there yet
      throw error;
    }
    at = path.resolve(path.dirname(at), link);
  }
  throw Object.assign(new Error(`too many symlinks: ${target}`), { code: 'ELOOP' });
}

function realTargetOfSync(target: string): string {
  let at = path.resolve(target);
  for (let i = 0; i < MAX_LINKS; i++) {
    let link: string;
    try {
      link = readlinkSync(at);
    } catch (error) {
      const code = errorCode(error);
      if (code === 'EINVAL' || code === 'ENOENT') return at;
      throw error;
    }
    at = path.resolve(path.dirname(at), link);
  }
  throw Object.assign(new Error(`too many symlinks: ${target}`), { code: 'ELOOP' });
}

const NO_HARD_LINKS = new Set(['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EXDEV']);

/**
 * Create `target` with `content` only if it does not exist yet, atomically: a temp file in the same directory, then
 * `link` it into place, which fails with `EEXIST` when another writer got there first (rename would replace). On a
 * volume without hard links it falls back to an exclusive `wx` create of the target itself: still no overwrite, but a
 * reader may briefly see a partly written file. Throws the underlying error, `EEXIST` included.
 */
export async function atomicCreate(target: string, content: string): Promise<void> {
  const tmp = tempPathFor(target);
  try {
    await fs.writeFile(tmp, content, { flag: 'wx' });
    try {
      await fs.link(tmp, target);
    } catch (error) {
      const code = errorCode(error);
      if (code === undefined || !NO_HARD_LINKS.has(code)) throw error;
      await fs.writeFile(target, content, { flag: 'wx' });
    }
  } finally {
    await fs.rm(tmp, { force: true });
  }
}

function tempPathFor(target: string): string {
  return path.join(
    path.dirname(target),
    `.${path.basename(target)}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`,
  );
}

/** Read and validate a JSON file. Never throws: absent → `null`, anything unusable → an `invalid` result. */
export async function readJsonFile<S extends z.ZodType>(
  file: string,
  schema: S,
): Promise<ReadFileResult<z.infer<S>>> {
  let text: string;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return null;
    return { kind: 'invalid', path: file, reason: 'unreadable', message: errorMessage(error) };
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { kind: 'invalid', path: file, reason: 'not-json', message: errorMessage(error) };
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return {
      kind: 'invalid',
      path: file,
      reason: 'schema',
      message: issuesOf(parsed.error).join('; '),
    };
  }
  return { kind: 'valid', path: file, value: parsed.data };
}

/**
 * A JSON file that is there but cannot be used: unreadable, not JSON, or not the expected shape. Thrown by
 * `readJsonOrDefault` so a caller can never mistake it for "no file yet" and save over it. `code` is the apps' shared
 * failure name `unusable-file`; the message names the file and the way out.
 */
export class UnusableFileError extends Error {
  readonly code = 'unusable-file' as const;
  readonly path: string;
  readonly reason: InvalidFile['reason'];
  readonly detail: string;

  constructor(invalid: InvalidFile) {
    super(unusableFileMessage(invalid));
    this.name = 'UnusableFileError';
    this.path = invalid.path;
    this.reason = invalid.reason;
    this.detail = invalid.message;
  }
}

const REASON_WORDS: Record<InvalidFile['reason'], string> = {
  unreadable: 'cannot be read',
  'not-json': 'is not valid JSON',
  schema: 'is not in the expected shape',
};

/** The one sentence for an unusable file: what is wrong with which file, and what a person does about it. */
export function unusableFileMessage(invalid: InvalidFile): string {
  return `${invalid.path} ${REASON_WORDS[invalid.reason]} (${invalid.message}): fix or move ${invalid.path}; nothing was written.`;
}

/**
 * Read a JSON file through `schema`, with the one safe rule: ONLY a missing file (ENOENT) gives `fallback()`. A file
 * that is there but cannot be read, parsed or matched throws `UnusableFileError` and is never treated as empty, so a
 * read-change-write can never replace weeks of saved work with a default.
 */
export async function readJsonOrDefault<S extends z.ZodType>(
  file: string,
  schema: S,
  fallback: () => z.infer<S>,
): Promise<z.infer<S>> {
  const read = await readJsonFile(file, schema);
  if (read === null) return fallback();
  if (read.kind === 'invalid') throw new UnusableFileError(read);
  return read.value;
}

/**
 * Copy `source` to `dest` as a copy-on-write clone where the volume has them (APFS `clonefile`, the same as `cp -c`),
 * a plain copy where it does not (`COPYFILE_FICLONE` falls back, so this never fails for want of clone support).
 * Never overwrites: an existing `dest` throws `EEXIST`. A clone shares disk blocks with its source until one of them is
 * written, so a placed video costs no space (video-structure plan §4C, `export.place` for `part`). Node does not say
 * which of the two happened.
 */
export async function cloneFile(source: string, dest: string): Promise<void> {
  await fs.copyFile(source, dest, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
}

/**
 * Take a lock file (`wx` create). Waits up to `waitMs` for another writer to let go, breaks a lock older than `staleMs`
 * (a crashed writer's), and answers `false` if it could not. Shared by every locked read-modify-write (words, series).
 */
export async function takeLock(lock: string, waitMs: number, staleMs: number): Promise<boolean> {
  const until = Date.now() + waitMs;
  for (;;) {
    try {
      await fs.writeFile(lock, `${process.pid} ${new Date().toISOString()}\n`, { flag: 'wx' });
      return true;
    } catch (error) {
      if (errorCode(error) !== 'EEXIST') throw error;
    }
    try {
      if (Date.now() - (await fs.stat(lock)).mtimeMs > staleMs) {
        await fs.rm(lock, { force: true });
        continue;
      }
    } catch (error) {
      if (errorCode(error) === 'ENOENT') continue;
      throw error;
    }
    if (Date.now() >= until) return false;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}
