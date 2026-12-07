import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILLERS,
  FillerLang,
  defaultFillers,
  fillerBare,
  isDefaultFiller,
} from '../src/index.js';
import * as contracts from '../src/contracts.js';

// The union of the five lists the apps kept (shared-drift move 5, 6-8 Dec 2026): each app's own words must all be here.
const FLICUT_EN = ['um', 'uh', 'er', 'erm', 'ah', 'hmm', 'mm', 'umm', 'uhh', 'ahh'];
const FLICUT_RETAKES = ['um', 'uh', 'uhm', 'er', 'ah'];
const FLITOOLS_LISTEN = ['uh', 'um', 'ah', 'er', 'hmm'];
const FLITOOLS_CAPTIONS = ['um', 'uh', 'uhm', 'erm', 'er', 'ah', 'eh', 'hmm', 'hm', 'mm', 'mhm'];
const OVERLAY_PILOT = ['um', 'uh'];

describe('default fillers', () => {
  it('English is the union of the five app lists, and nothing else', () => {
    const union = new Set([
      ...FLICUT_EN,
      ...FLICUT_RETAKES,
      ...FLITOOLS_LISTEN,
      ...FLITOOLS_CAPTIONS,
      ...OVERLAY_PILOT,
    ]);
    expect(new Set(DEFAULT_FILLERS.en)).toEqual(union);
  });
  it("keeps FliCut's other languages as they were", () => {
    expect(DEFAULT_FILLERS.de).toEqual(['äh', 'ähm', 'hm', 'öhm']);
    expect(DEFAULT_FILLERS.fr).toEqual(['euh', 'hum', 'ben']);
    expect(DEFAULT_FILLERS.es).toEqual(['eh', 'em', 'este', 'mmm']);
    expect(DEFAULT_FILLERS.th).toEqual(['เอ่อ', 'อืม']);
    expect(FillerLang.options[0]).toBe('en');
  });
  it('reads a language by its first two letters; an unknown one gets English', () => {
    expect(defaultFillers('de-DE')).toBe(DEFAULT_FILLERS.de);
    expect(defaultFillers('EN-au')).toBe(DEFAULT_FILLERS.en);
    expect(defaultFillers('ja')).toBe(DEFAULT_FILLERS.en);
    expect(defaultFillers()).toBe(DEFAULT_FILLERS.en);
  });
  it('fillerBare strips case and marks', () => {
    expect(fillerBare('[UH],')).toBe('uh');
    expect(fillerBare('Um.')).toBe('um');
    expect(fillerBare('Äh!')).toBe('äh');
    expect(fillerBare('...')).toBe('');
  });
  it('isDefaultFiller matches the listed words only, unless stretched', () => {
    expect(isDefaultFiller('Um,', 'en')).toBe(true);
    expect(isDefaultFiller('[UH]')).toBe(true);
    expect(isDefaultFiller('so')).toBe(false);
    expect(isDefaultFiller('like')).toBe(false);
    expect(isDefaultFiller('')).toBe(false);
    expect(isDefaultFiller('ummm')).toBe(false);
    expect(isDefaultFiller('ähm', 'de')).toBe(true);
    expect(isDefaultFiller('ähm', 'en')).toBe(false);
    expect(isDefaultFiller('อืม', 'th')).toBe(true);
  });
  it('stretched: a trailing run of one letter squeezed to one or two', () => {
    const s = { stretched: true };
    for (const w of ['ummm', 'Uhhhh.', 'mmmm', 'hmmm', 'mhmm', 'ahhh'])
      expect(isDefaultFiller(w, 'en', s)).toBe(true);
    for (const w of ['summ', 'all', 'off', 'hello'])
      expect(isDefaultFiller(w, 'en', s)).toBe(false);
  });
  it('the browser-safe entry gives the same names', () => {
    expect(contracts.DEFAULT_FILLERS).toBe(DEFAULT_FILLERS);
    expect(contracts.isDefaultFiller('um')).toBe(true);
  });
});
