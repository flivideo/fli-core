// Key help for the Fli apps, framework-free (no React, no DOM): the keys per screen, grouped by job, plus the
// wording of a tooltip that names its key. One rule behind it: keyboard shortcuts live in tooltips and the ?
// cheat sheet, never as inline text beside a control. FliCut's Help.tsx is the model (flicut, 2026-09-24).
// FliStudio renders these in its `?` sheet; FliCut (its sheet and its key strips) and FliCast (its shortcuts panel)
// read their own screens from here since 8 Dec 2026 (shared-drift move 4).

import { z } from 'zod';
import { FLICUT_CHEAT, FLICUT_STRIPS } from './help-flicut.js';

/** A screen that has a help sheet. Add one here, then give it groups in HELP_SCREENS. */
export const HelpScreenId = z.enum([
  'viewer',
  'viewer-triage',
  'storypilot-listen',
  'storypilot-prep',
  'upload-wizard',
  'overlay-pilot',
  'broll-pilot',
  'flicut',
  'flicut-strip-review',
  'flicut-strip-watch',
  'flicut-strip-removed',
  'flicut-strip-loupe',
  'flicut-strip-word',
  'flicast-editor',
]);
export type HelpScreenId = z.infer<typeof HelpScreenId>;

/**
 * One row of the sheet: the key(s) and what they do. `keyList` is the same keys one by one, for an app that draws each
 * as its own key cap (`['⇧', '←', 'or', 'Home']`); `keys` is then those joined by spaces. A row whose `keys` is empty
 * is a note, not a key.
 */
export const HelpRow = z.object({
  keys: z.string(),
  what: z.string(),
  keyList: z.array(z.string()).optional(),
});
export type HelpRow = z.infer<typeof HelpRow>;

export const HelpGroup = z.object({ group: z.string(), rows: z.array(HelpRow) });
export type HelpGroup = z.infer<typeof HelpGroup>;

/** `strip`: a one-line key strip for one moment (FliCut's KEY STRIP), not a whole sheet: it needs no `?` row. */
export const HelpScreen = z.object({
  title: z.string(),
  strip: z.boolean().optional(),
  groups: z.array(HelpGroup),
});
export type HelpScreen = z.infer<typeof HelpScreen>;

const row = (keys: string, what: string): HelpRow => ({ keys, what });
const keyRow = (keyList: string[], what: string): HelpRow => ({
  keys: keyList.join(' '),
  what,
  keyList,
});

const SPEED = row('J K L', 'Slower · back to 1x · faster (0.25x … 4x, half steps)');
const HELP_KEY = row('?', 'This sheet (again, or Esc, to close)');

/** FliCut's sheet and key strips, from the table `scripts/gen-flicut-help.mjs` writes out of FliCut's Help.tsx. */
function flicutScreens() {
  const strip = ({ title, rows }: (typeof FLICUT_STRIPS)['review']): HelpScreen => ({
    title,
    strip: true,
    groups: [{ group: title, rows: rows.map(([keys, what]) => keyRow(keys, what)) }],
  });
  return {
    flicut: {
      title: 'FliCut',
      groups: FLICUT_CHEAT.map(([group, rows]) => ({
        group,
        rows: rows.map(([keys, what]) => row(keys, what)),
      })),
    },
    'flicut-strip-review': strip(FLICUT_STRIPS.review),
    'flicut-strip-watch': strip(FLICUT_STRIPS.watch),
    'flicut-strip-removed': strip(FLICUT_STRIPS.removed),
    'flicut-strip-loupe': strip(FLICUT_STRIPS.loupe),
    'flicut-strip-word': strip(FLICUT_STRIPS.word),
  };
}

/**
 * The keys, by screen and job. The `?` row is on every screen but a strip and FliCast's: FliCast opens its sheet from
 * a Shortcuts button and binds no `?` key (yet), so its screen does not claim one.
 */
export const HELP_SCREENS: Record<HelpScreenId, HelpScreen> = {
  viewer: {
    title: 'Viewer',
    groups: [
      { group: 'Play', rows: [row('Space', 'Play / pause (video and audio)'), SPEED] },
      { group: 'Move', rows: [row('← →', 'Previous / next file'), row('Esc', 'Close the viewer')] },
      { group: 'Help', rows: [HELP_KEY] },
    ],
  },
  // The Footage triage viewer: K is "keep" there, so it is not "back to 1x".
  'viewer-triage': {
    title: 'Viewer (triage)',
    groups: [
      {
        group: 'Play',
        rows: [
          row('Space', 'Play / pause (video and audio)'),
          row('J L', 'Slower · faster (0.25x … 4x, half steps)'),
        ],
      },
      { group: 'Mark', rows: [row('K', 'Keep (again: clear)'), row('X', 'Reject (again: clear)')] },
      { group: 'Move', rows: [row('← →', 'Previous / next file'), row('Esc', 'Close the viewer')] },
      { group: 'Help', rows: [HELP_KEY] },
    ],
  },
  'storypilot-listen': {
    title: 'Story Pilot · Listen',
    groups: [
      { group: 'Play', rows: [row('Space', 'Play / pause'), SPEED] },
      { group: 'Help', rows: [HELP_KEY] },
    ],
  },
  'upload-wizard': {
    title: 'Upload wizard',
    groups: [
      { group: 'Steps', rows: [row('← →', 'Back / next step')] },
      {
        group: 'Copy',
        rows: [
          row('C', 'Copy this step’s text or path'),
          row('S', 'Copy the subtitle file’s path (Subtitles step)'),
        ],
      },
      { group: 'Help', rows: [HELP_KEY] },
    ],
  },
  'storypilot-prep': {
    title: 'Story Pilot · Prep',
    groups: [
      {
        group: 'Angle',
        rows: [
          row('J K L', 'While an angle plays: slower · 1x · faster'),
          row('Enter', 'Save the angle you are editing'),
          row('Esc', 'Cancel the edit'),
        ],
      },
      { group: 'Help', rows: [HELP_KEY] },
    ],
  },
  // Overlay Pilot: the plan board's text edits (PlanBoard.tsx). Broll Pilot: its note and label edits (BrollPilot.tsx).
  'overlay-pilot': {
    title: 'Overlay Pilot',
    groups: [
      {
        group: 'Edit',
        rows: [row('Enter', 'Save the text you are editing'), row('Esc', 'Cancel the edit')],
      },
      { group: 'Help', rows: [HELP_KEY] },
    ],
  },
  'broll-pilot': {
    title: 'B-Roll Pilot',
    groups: [
      {
        group: 'Edit',
        rows: [
          row('Enter', 'Save a label (in a note: ⌘/Ctrl Enter)'),
          row('Esc', 'Cancel the edit'),
        ],
      },
      { group: 'Help', rows: [HELP_KEY] },
    ],
  },
  ...flicutScreens(),
  // FliCast's editor sheet (ShortcutsPanel.tsx). Playback is TRANSPORT_MENU's rows in menu order (FliCast's own test
  // keeps the two equal); a row with no keys is a note. No `?` row: FliCast binds no `?` key. Moved here 8 Dec 2026.
  'flicast-editor': {
    title: 'Keyboard shortcuts',
    groups: [
      {
        group: 'Playback',
        rows: [
          keyRow(['Space'], 'Play / Pause'),
          keyRow(['L'], 'Play Forward (again: 2×, 4×, 8×)'),
          keyRow(['J'], 'Play Backward (again: 2×, 4×, 8×)'),
          keyRow(['K'], 'Stop'),
          row('', 'Hold K and tap J or L: one frame back or forward'),
          keyRow(['←'], 'Previous Frame'),
          keyRow(['→'], 'Next Frame'),
          keyRow(['⇧', '←'], 'Back One Second'),
          keyRow(['⇧', '→'], 'Forward One Second'),
          keyRow(['↑'], 'Previous Edit'),
          keyRow(['↓'], 'Next Edit'),
          keyRow(['⇧', '↑'], 'Previous Marker'),
          keyRow(['⇧', '↓'], 'Next Marker'),
          keyRow(['Home', 'or', '⌘', '←'], 'Go to Start'),
          keyRow(['End', 'or', '⌘', '→'], 'Go to End'),
          keyRow(['M'], 'Mute Playback (preview only)'),
        ],
      },
      {
        group: 'Editor',
        rows: [keyRow(['⌘', 'B'], 'Wider timeline — fold the side column away (+360 px of strip)')],
      },
      {
        group: 'Menu',
        rows: [
          keyRow(['⌘', 'Z'], 'Undo'),
          keyRow(['⇧', '⌘', 'Z'], 'Redo'),
          keyRow(['⌘', ','], 'Settings…'),
        ],
      },
    ],
  },
};

/** The groups for a screen, narrowed by a search word (case-insensitive, over group, keys and text). */
export function searchHelp(groups: readonly HelpGroup[], query: string): HelpGroup[] {
  const needle = query.trim().toLowerCase();
  return groups
    .map((g) => ({
      group: g.group,
      rows: g.rows.filter(
        (r) => !needle || `${g.group} ${r.keys} ${r.what}`.toLowerCase().includes(needle),
      ),
    }))
    .filter((g) => g.rows.length > 0);
}

/** A tooltip that names its key: `tip('Play / pause', 'Space')` → "Play / pause (Space)". No key → the text. */
export function tip(what: string, key?: string): string {
  return key ? `${what} (${key})` : what;
}

/** The speed control's tooltip. `triage` leaves K alone (it keeps/rejects there). */
export function speedTip(triage = false): string {
  return triage
    ? 'Playback speed (J slower · L faster)'
    : 'Playback speed (J slower · K 1x · L faster)';
}
