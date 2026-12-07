// The suite's default filler words, per language: the sounds a speaker makes while thinking ("um", "uh"), never real
// words. Browser-safe (no imports), so a renderer can use it through `@flivideo/core/contracts`; `words.ts` re-exports
// it beside the word store, whose per-project `fillers` add to or turn off these defaults.
//
// Built 6 Dec 2026 (shared-drift move 5) as the UNION of the five lists the apps kept themselves:
//   FliCut   src/shared/transcript.ts (FILLER_WORDS, all five languages) and src/shared/retakes.ts (CONNECTORS)
//   FliTools src/listen/service.ts (FILLER) and src/transcribe/captions.ts (FILLER_WORD)
//   FliStudio Overlay Pilot modules/overlay-pilot/server/plan.ts (FILLERS: spoken openers, of which um/uh are fillers)
// Conservative on purpose: a false filler is a wrong cut. Openers such as "so" or "like" are real words and stay in the
// apps that need them; they are not fillers.

import { z } from 'zod';

/** The languages with a default filler list. Thai is in because FliCut already kept one. */
export const FillerLang = z.enum(['en', 'de', 'fr', 'es', 'th']);
export type FillerLang = z.infer<typeof FillerLang>;

/** Default filler words by language code (two letters). English first. */
export const DEFAULT_FILLERS: Readonly<Record<FillerLang, readonly string[]>> = {
  en: ['um', 'uh', 'er', 'erm', 'ah', 'hmm', 'mm', 'umm', 'uhh', 'ahh', 'uhm', 'eh', 'hm', 'mhm'],
  de: ['äh', 'ähm', 'hm', 'öhm'],
  fr: ['euh', 'hum', 'ben'],
  es: ['eh', 'em', 'este', 'mmm'],
  th: ['เอ่อ', 'อืม'],
};

/** The default fillers for a language (`en-AU` reads `en`). An unknown language gets English. */
export function defaultFillers(lang = 'en'): readonly string[] {
  const code = FillerLang.safeParse(lang.slice(0, 2).toLowerCase());
  return DEFAULT_FILLERS[code.success ? code.data : 'en'];
}

/**
 * A word as the filler lists hold it: lower case, letters, their marks and digits only ("[UH]," → "uh", "Um." → "um").
 * Marks stay (\p{M}): Thai vowels and tones are marks, so dropping them (as FliCut's own copy did) turned "อืม" into
 * "อม" and the Thai list never matched.
 */
export function fillerBare(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
}

export interface DefaultFillerOptions {
  /**
   * Also count a stretched sound: a trailing run of one letter squeezed to one or two ("ummm" → "um" / "umm",
   * "mmmm" → "mm"). Off by default: FliCut cuts on these, so it matches only the words as listed.
   */
  stretched?: boolean;
}

/** True when the word is one of the language's default fillers. */
export function isDefaultFiller(
  word: string,
  lang = 'en',
  options: DefaultFillerOptions = {},
): boolean {
  const list = defaultFillers(lang);
  const bare = fillerBare(word);
  if (!bare) return false;
  if (list.includes(bare)) return true;
  if (!options.stretched) return false;
  const run = /(\p{L})\1+$/u.exec(bare);
  if (!run) return false;
  const stem = bare.slice(0, run.index);
  return list.includes(stem + run[1]) || list.includes(stem + run[1] + run[1]);
}
