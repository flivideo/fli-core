import { describe, expect, it } from 'vitest';
import { FILLER_LISTS, FillerLang, FillerUse, fillerBare } from '../src/index.js';
import * as contracts from '../src/contracts.js';

const is = (use: FillerUse, word: string, lang?: string) => FILLER_LISTS[use].matches(word, lang);

describe('filler lists', () => {
  // Pinned word for word: a changed list changes what an app cuts, shows or finds.
  it('each list holds exactly its own words', () => {
    expect(Object.fromEntries(FillerUse.options.map((u) => [u, FILLER_LISTS[u].words]))).toEqual({
      'flicut-cut': {
        en: ['um', 'uh', 'er', 'erm', 'ah', 'hmm', 'mm', 'umm', 'uhh', 'ahh'],
        de: ['äh', 'ähm', 'hm', 'öhm'],
        fr: ['euh', 'hum', 'ben'],
        es: ['eh', 'em', 'este', 'mmm'],
        th: ['เอ่อ', 'อืม'],
      },
      'flicut-retake-start': { en: ['um', 'uh', 'uhm', 'er', 'ah'] },
      'flitools-near-time': { en: ['uh', 'um', 'ah', 'er', 'hmm'] },
      'flitools-captions': {
        en: ['um', 'uh', 'uhm', 'erm', 'er', 'ah', 'eh', 'hmm', 'hm', 'mm', 'mhm'],
      },
      'flitools-transcript-word': {
        en: ['um', 'umm', 'uh', 'uhh', 'uhm', 'er', 'erm', 'ah', 'eh', 'hmm', 'hm', 'mm', 'mhm'],
      },
      'overlay-title-start': { en: ['um', 'uh'] },
    });
  });
  it('every list matches its own words, and no real word', () => {
    for (const use of FillerUse.options) {
      for (const [lang, words] of Object.entries(FILLER_LISTS[use].words)) {
        for (const w of words) expect(is(use, w, lang), `${use} ${w}`).toBe(lang !== 'th');
      }
      for (const w of ['so', 'like', 'summer', 'the', '']) expect(is(use, w), w).toBe(false);
    }
  });
  it('FliCut cut: case and marks dropped, by language; Thai matches nothing', () => {
    expect(is('flicut-cut', '[UH],')).toBe(true);
    expect(is('flicut-cut', 'ähm', 'de-DE')).toBe(true);
    expect(is('flicut-cut', 'ähm', 'en')).toBe(false);
    expect(is('flicut-cut', 'um', 'de')).toBe(false);
    expect(is('flicut-cut', 'um', 'ja')).toBe(true);
    expect(is('flicut-cut', 'um', 'th')).toBe(false);
    expect(is('flicut-cut', 'อืม', 'th')).toBe(false);
    expect(is('flicut-cut', 'ummm')).toBe(false);
  });
  it('FliCut retake start and the title start keep an apostrophe', () => {
    for (const use of ['flicut-retake-start', 'overlay-title-start'] as const) {
      expect(is(use, 'Um,')).toBe(true);
      expect(is(use, "um'")).toBe(false);
    }
    expect(is('flicut-retake-start', 'uhm')).toBe(true);
    expect(is('overlay-title-start', 'uhm')).toBe(false);
  });
  it('FliTools near a time: brackets and one end mark', () => {
    expect(is('flitools-near-time', '[UH].')).toBe(true);
    expect(is('flitools-near-time', 'um,,')).toBe(false);
    expect(is('flitools-near-time', ' um')).toBe(false);
    expect(is('flitools-near-time', 'ummm')).toBe(false);
  });
  it('FliTools captions: end marks and stretched um, uh, mm', () => {
    for (const w of [' Ummm?! ', 'uhhhh.', 'mmmm', 'mhm,'])
      expect(is('flitools-captions', w), w).toBe(true);
    for (const w of ['ahh', 'hmmm', 'errr', '[um]', '...um'])
      expect(is('flitools-captions', w), w).toBe(false);
  });
  it('FliTools word kind: everything but a to z is dropped', () => {
    for (const w of ['[Um],', ' uh-', "e'r", 'mm2', 'hmmä'])
      expect(is('flitools-transcript-word', w), w).toBe(true);
    for (const w of ['ummm', 'ahh', 'äh', 'อืม'])
      expect(is('flitools-transcript-word', w), w).toBe(false);
  });
  it('fillerBare strips case and punctuation, keeps marks', () => {
    expect(fillerBare('[UH],')).toBe('uh');
    expect(fillerBare('อืม!')).toBe('อืม');
    expect(fillerBare('...')).toBe('');
    expect(FillerLang.options[0]).toBe('en');
  });
  it('the browser-safe entry gives the same lists', () => {
    expect(contracts.FILLER_LISTS).toBe(FILLER_LISTS);
  });
});
