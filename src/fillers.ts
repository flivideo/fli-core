// The filler sounds each Fli app treats as filler, one named list per use. A list is not "the suite's fillers": each
// holds exactly the words and the matching rule that one piece of app code used on 24 Dec 2026, so moving the app onto
// it changes no result. There is deliberately no joined list: a wider list changes a cut or a caption, so widening one
// is a choice made for that one use. Browser-safe (no node imports), so a renderer can use it through
// `@flivideo/core/contracts`; `words.ts` re-exports it beside the word store.
//
// Connecting words and openers ("and", "so", "like") are real words and stay in the apps that need them.

import { z } from 'zod';

/** The languages a list can name. */
export const FillerLang = z.enum(['en', 'de', 'fr', 'es', 'th']);
export type FillerLang = z.infer<typeof FillerLang>;

/** Which list: the app and what it does with the words. */
export const FillerUse = z.enum([
  'flicut-cut',
  'flicut-retake-start',
  'flitools-near-time',
  'flitools-captions',
  'flitools-transcript-word',
  'overlay-title-start',
]);
export type FillerUse = z.infer<typeof FillerUse>;

export type FillerList = {
  /** The words by language. A language the list does not name gets `en`. */
  readonly words: Readonly<
    Partial<Record<FillerLang, readonly string[]>> & { en: readonly string[] }
  >;
  /** This list's own matching rule, applied to the word as the transcript (or the app) holds it. */
  readonly matches: (word: string, lang?: string) => boolean;
};

type Words = FillerList['words'];
type Rule = (words: readonly string[]) => (word: string) => boolean;

function list(words: Words, rule: Rule): FillerList {
  const tests = new Map(Object.entries(words).map(([lang, w]) => [lang, rule(w)]));
  const english = rule(words.en);
  return {
    words,
    matches: (word, lang = 'en') => (tests.get(lang.slice(0, 2).toLowerCase()) ?? english)(word),
  };
}

/** Listed once the word is tidied by `tidy`. */
const listedAs =
  (tidy: (word: string) => string): Rule =>
  (words) =>
  (word) =>
    words.includes(tidy(word));

/** FliCut's cut (`src/shared/transcript.ts`, `isFiller`). It drops marks, so the Thai words never match. */
const CUT: Rule = listedAs((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));

/** FliCut's retake start (`src/shared/retakes.ts`, `norm`): an apostrophe stays. */
const RETAKE: Rule = listedAs((w) => w.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, ''));

/** Overlay Pilot's title start (`modules/overlay-pilot/server/plan.ts`, `bare`): strips first, then lower-cases. */
const TITLE: Rule = listedAs((w) => w.replace(/[^\p{L}\p{N}']/gu, '').toLowerCase());

/** FliTools' word kind (`src/transcribe/transcript.ts`, `wordKind`): only the letters a to z are kept. */
const WORD_KIND: Rule = listedAs((w) => w.toLowerCase().replace(/[^a-z]/g, ''));

/** FliTools near a time (`src/listen/service.ts`): square brackets and one trailing "." or "," are allowed. */
const NEAR_TIME: Rule = (words) => {
  const re = new RegExp(`^\\[?(${words.join('|')})\\]?[.,]?$`, 'i');
  return (word) => re.test(word);
};

/**
 * FliTools captions (`src/transcribe/captions.ts`, `FILLER_WORD`): surrounding space and trailing , . ! ? are allowed,
 * and the last letter of `stretched` sounds may run on ("ummm"). Bracketed marks are events, not words in this list;
 * the captions code drops those itself.
 */
const captions =
  (stretched: readonly string[]): Rule =>
  (words) => {
    const sounds = words.map((w) => (stretched.includes(w) ? `${w}+` : w));
    const re = new RegExp(`^(${sounds.join('|')})[,.!?]*$`, 'i');
    return (word) => re.test(word.trim());
  };

export const FILLER_LISTS: Readonly<Record<FillerUse, FillerList>> = {
  'flicut-cut': list(
    {
      en: ['um', 'uh', 'er', 'erm', 'ah', 'hmm', 'mm', 'umm', 'uhh', 'ahh'],
      de: ['äh', 'ähm', 'hm', 'öhm'],
      fr: ['euh', 'hum', 'ben'],
      es: ['eh', 'em', 'este', 'mmm'],
      th: ['เอ่อ', 'อืม'],
    },
    CUT,
  ),
  'flicut-retake-start': list({ en: ['um', 'uh', 'uhm', 'er', 'ah'] }, RETAKE),
  'flitools-near-time': list({ en: ['uh', 'um', 'ah', 'er', 'hmm'] }, NEAR_TIME),
  'flitools-captions': list(
    { en: ['um', 'uh', 'uhm', 'erm', 'er', 'ah', 'eh', 'hmm', 'hm', 'mm', 'mhm'] },
    captions(['um', 'uh', 'mm']),
  ),
  'flitools-transcript-word': list(
    { en: ['um', 'umm', 'uh', 'uhh', 'uhm', 'er', 'erm', 'ah', 'eh', 'hmm', 'hm', 'mm', 'mhm'] },
    WORD_KIND,
  ),
  'overlay-title-start': list({ en: ['um', 'uh'] }, TITLE),
};

/**
 * A word as the word store's filler entries hold it: lower case, letters, their marks and digits only ("[UH]," → "uh",
 * "Um." → "um"). Marks stay (\p{M}): Thai vowels and tones are marks. The lists above each have their own rule.
 */
export function fillerBare(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
}
