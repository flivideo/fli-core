/**
 * AS-07 (a): saving a file safely, and never reading "unreadable" as "empty". The node entry exports `atomicWrite`,
 * `readJsonFile`, `readJsonOrDefault` and `UnusableFileError`. Only a missing file (ENOENT) means "use the default"; a
 * file that is there but cannot be read, parsed or matched REFUSES, naming the file and the way out.
 */
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  atomicWrite,
  atomicWriteSync,
  readJsonFile,
  readJsonOrDefault,
  UnusableFileError,
} from '../src/index.js';

let dir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(tmpdir(), 'fli-core-safe-save-'));
});
afterEach(async () => {
  await fs.chmod(dir, 0o755).catch(() => {});
  await fs.rm(dir, { recursive: true, force: true });
});

const Shape = z.object({ n: z.number() });
const temps = async (d = dir) => (await fs.readdir(d)).filter((f) => f.endsWith('.tmp'));

describe('readJsonOrDefault: only a missing file means "default"', () => {
  it('absent → the default, nothing written', async () => {
    const file = path.join(dir, 'a.json');
    expect(await readJsonOrDefault(file, Shape, () => ({ n: 0 }))).toEqual({ n: 0 });
    await expect(fs.access(file)).rejects.toThrow();
  });

  it('valid → the value', async () => {
    const file = path.join(dir, 'a.json');
    await fs.writeFile(file, '{"n":3}');
    expect(await readJsonOrDefault(file, Shape, () => ({ n: 0 }))).toEqual({ n: 3 });
  });

  for (const [what, text, reason] of [
    ['a stray comma', '{"n":3,}', 'not-json'],
    ['a torn file', '{', 'not-json'],
    ['an empty file', '', 'not-json'],
    ['the wrong shape', '{"n":"three"}', 'schema'],
  ] as const) {
    it(`${what} → refuses naming the file and the way out; bytes unchanged`, async () => {
      const file = path.join(dir, 'a.json');
      await fs.writeFile(file, text);
      const err = await readJsonOrDefault(file, Shape, () => ({ n: 0 })).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(UnusableFileError);
      const u = err as UnusableFileError;
      expect(u.code).toBe('unusable-file');
      expect(u.path).toBe(file);
      expect(u.reason).toBe(reason);
      expect(u.message).toContain(file);
      expect(u.message).toContain(`fix or move ${file}; nothing was written`);
      expect(await fs.readFile(file, 'utf8')).toBe(text);
    });
  }

  it('a file that is there but cannot be read (a folder in its place) refuses as unreadable, never "default"', async () => {
    const file = path.join(dir, 'a.json');
    await fs.mkdir(file);
    const err = await readJsonOrDefault(file, Shape, () => ({ n: 0 })).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(UnusableFileError);
    expect((err as UnusableFileError).reason).toBe('unreadable');
  });

  it('readJsonFile itself keeps its answer: absent null, unusable `invalid` with the path, valid the value', async () => {
    const file = path.join(dir, 'a.json');
    expect(await readJsonFile(file, Shape)).toBeNull();
    await fs.writeFile(file, '{');
    expect(await readJsonFile(file, Shape)).toMatchObject({
      kind: 'invalid',
      path: file,
      reason: 'not-json',
    });
    await fs.writeFile(file, '{"n":1}');
    expect(await readJsonFile(file, Shape)).toEqual({ kind: 'valid', path: file, value: { n: 1 } });
  });
});

describe('atomicWrite keeps the file what it was', () => {
  it("keeps the target's mode: an owner-only file stays owner-only", async () => {
    const file = path.join(dir, 'secret.json');
    await fs.writeFile(file, 'old');
    await fs.chmod(file, 0o600);
    await atomicWrite(file, 'new');
    expect(await fs.readFile(file, 'utf8')).toBe('new');
    expect((await fs.stat(file)).mode & 0o777).toBe(0o600);
  });

  it('sync: keeps the mode too', async () => {
    const file = path.join(dir, 'secret.json');
    await fs.writeFile(file, 'old');
    await fs.chmod(file, 0o640);
    atomicWriteSync(file, 'new');
    expect((await fs.stat(file)).mode & 0o777).toBe(0o640);
  });

  it('writes THROUGH a symlink to its real target; the link stays a link', async () => {
    const real = path.join(dir, 'real');
    await fs.mkdir(real);
    const target = path.join(real, 'data.json');
    await fs.writeFile(target, 'old');
    await fs.chmod(target, 0o600);
    const link = path.join(dir, 'data.json');
    await fs.symlink(path.relative(dir, target), link);
    await atomicWrite(link, 'new');
    expect((await fs.lstat(link)).isSymbolicLink()).toBe(true);
    expect(await fs.readFile(target, 'utf8')).toBe('new');
    expect((await fs.stat(target)).mode & 0o777).toBe(0o600);
    expect(await temps()).toEqual([]);
    expect(await temps(real)).toEqual([]);
  });

  it('sync: writes through a symlink too', async () => {
    const target = path.join(dir, 'target.json');
    await fs.writeFile(target, 'old');
    const link = path.join(dir, 'link.json');
    await fs.symlink(target, link);
    atomicWriteSync(link, 'new');
    expect((await fs.lstat(link)).isSymbolicLink()).toBe(true);
    expect(await fs.readFile(target, 'utf8')).toBe('new');
  });

  it('a dangling symlink: the file is made where the link points, the link kept', async () => {
    const target = path.join(dir, 'later.json');
    const link = path.join(dir, 'link.json');
    await fs.symlink(target, link);
    await atomicWrite(link, 'first');
    expect((await fs.lstat(link)).isSymbolicLink()).toBe(true);
    expect(await fs.readFile(target, 'utf8')).toBe('first');
  });

  it('a new file is made as before (no mode to keep)', async () => {
    const file = path.join(dir, 'new.json');
    await atomicWrite(file, 'x');
    expect(await fs.readFile(file, 'utf8')).toBe('x');
    expect(await temps()).toEqual([]);
  });

  it('the temp file is removed when the rename fails; the target is untouched', async () => {
    const file = path.join(dir, 'taken');
    await fs.mkdir(file);
    await fs.writeFile(path.join(file, 'inside'), 'keep'); // a non-empty folder: rename onto it fails
    await expect(atomicWrite(file, 'new')).rejects.toThrow();
    expect(await temps()).toEqual([]);
    expect(await fs.readFile(path.join(file, 'inside'), 'utf8')).toBe('keep');
  });

  it('sync: the temp file is removed when the rename fails', async () => {
    const file = path.join(dir, 'taken');
    await fs.mkdir(file);
    await fs.writeFile(path.join(file, 'inside'), 'keep');
    expect(() => atomicWriteSync(file, 'new')).toThrow();
    expect(await temps()).toEqual([]);
  });

  it('nothing is left behind when the folder cannot be written at all', async () => {
    const ro = path.join(dir, 'ro');
    await fs.mkdir(ro);
    await fs.writeFile(path.join(ro, 'a.json'), 'old');
    await fs.chmod(ro, 0o500);
    await expect(atomicWrite(path.join(ro, 'a.json'), 'new')).rejects.toThrow();
    await fs.chmod(ro, 0o755);
    expect(await fs.readdir(ro)).toEqual(['a.json']);
    expect(await fs.readFile(path.join(ro, 'a.json'), 'utf8')).toBe('old');
  });
});
