import { promises as fs } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BRAND_SETTINGS_FILE,
  readBrandSettings,
  updateBrandSettings,
  writeBrandSettings,
  type BrandSettings,
} from '../src/brand-settings.js';
import { tempDir } from './helpers/fixtures.js';

/**
 * v0.55.0 (brief brand-speech, 2026-12-05): `speech` is a named block of fli.brand.json. Before it, BrandSettings
 * stripped the key on every read-modify-write, so a FliStudio write to a brand that spoke Thai lost its language.
 * The synthetic values here are not any real brand's.
 */
const BASE: BrandSettings = { schema: 1, brand: 'brand-x', colour: '#112233' };

describe('BrandSettings.speech', () => {
  it('survives a write and a read, with the fields the apps add (the block is loose)', async () => {
    const root = await tempDir('fli-core-speech-');
    const speech = { language: 'xx', particles: ['ya', 'ko'], pauseGap: 0.2, minLine: 1.5, engine: 'scribe', copyLanguage: 'en' };
    await writeBrandSettings(root, { ...BASE, speech });
    const read = await readBrandSettings(root);
    expect(read?.kind).toBe('valid');
    if (read?.kind === 'valid') expect(read.value.speech).toEqual(speech);
    expect(JSON.parse(await fs.readFile(path.join(root, BRAND_SETTINGS_FILE), 'utf8')).speech).toEqual(speech);
  });

  it('an update that touches something else keeps the block (the strip that lost it)', async () => {
    const root = await tempDir('fli-core-speech-');
    await writeBrandSettings(root, { ...BASE, speech: { language: 'xx', particles: ['ya'] } });
    await updateBrandSettings(root, (cur) => ({ ...(cur as BrandSettings), colour: '#445566' }));
    const read = await readBrandSettings(root);
    if (read?.kind !== 'valid') throw new Error('not valid');
    expect(read.value.colour).toBe('#445566');
    expect(read.value.speech).toEqual({ language: 'xx', particles: ['ya'] });
  });

  it('a file without the block reads as before, and a block without a language is invalid, never guessed', async () => {
    const root = await tempDir('fli-core-speech-');
    await writeBrandSettings(root, BASE);
    const plain = await readBrandSettings(root);
    if (plain?.kind !== 'valid') throw new Error('not valid');
    expect(plain.value.speech).toBeUndefined();
    await fs.writeFile(path.join(root, BRAND_SETTINGS_FILE), JSON.stringify({ ...BASE, speech: { particles: ['ya'] } }));
    expect((await readBrandSettings(root))?.kind).toBe('invalid');
  });

  it('particles must be words', async () => {
    const root = await tempDir('fli-core-speech-');
    await fs.writeFile(path.join(root, BRAND_SETTINGS_FILE), JSON.stringify({ ...BASE, speech: { language: 'xx', particles: [3] } }));
    expect((await readBrandSettings(root))?.kind).toBe('invalid');
  });
});
