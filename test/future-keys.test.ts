import { promises as fs } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BRAND_SETTINGS_FILE,
  readBrandSettings,
  updateBrandSettings,
  type BrandSettings,
} from '../src/brand-settings.js';
import { WORDS_FILE, addWordAt, readWordsFile } from '../src/words.js';
import { tempDir } from './helpers/fixtures.js';

/**
 * AUD-01 (7 Dec 2026 audit): apps pin different fli-core versions and write these files WHOLE. A key a newer fli-core
 * added must survive a read-modify-write by an older one, or the next new block is stripped the way `speech` was before
 * v0.55.0. `future` stands for any top-level key this version does not know. The values are synthetic.
 */
const FUTURE = { block: true, list: [1, 2], nested: { a: 'b' } };

describe('a whole-file write keeps keys this version does not know', () => {
  it('fli.brand.json: an update that touches the colour keeps `future`', async () => {
    const root = await tempDir('fli-core-future-');
    const file = path.join(root, BRAND_SETTINGS_FILE);
    await fs.writeFile(
      file,
      JSON.stringify({ schema: 1, brand: 'brand-x', colour: '#112233', future: FUTURE }),
    );
    const result = await updateBrandSettings(root, (cur) => ({
      ...(cur as BrandSettings),
      colour: '#445566',
    }));
    expect(result.kind).toBe('written');
    const onDisk = JSON.parse(await fs.readFile(file, 'utf8'));
    expect(onDisk.colour).toBe('#445566');
    expect(onDisk.future).toEqual(FUTURE);
    const read = await readBrandSettings(root);
    expect(read?.kind === 'valid' && (read.value as Record<string, unknown>)['future']).toEqual(
      FUTURE,
    );
  });

  it('fli.words.json: adding a word keeps `future`', async () => {
    const root = await tempDir('fli-core-future-');
    const file = path.join(root, WORDS_FILE);
    await fs.writeFile(
      file,
      JSON.stringify({ schema: 1, names: [], rules: [], fillers: [], off: [], future: FUTURE }),
    );
    const result = await addWordAt(file, { kind: 'rule', find: 'teh', write: 'the' }, 'agent:test');
    expect(result.kind).toBe('written');
    const onDisk = JSON.parse(await fs.readFile(file, 'utf8'));
    expect(onDisk.rules).toHaveLength(1);
    expect(onDisk.future).toEqual(FUTURE);
    const read = await readWordsFile(file);
    expect(read?.kind === 'valid' && (read.value as Record<string, unknown>)['future']).toEqual(
      FUTURE,
    );
  });
});
