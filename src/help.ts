// Key help for the Fli apps, framework-free (no React, no DOM): the keys per screen, grouped by job, plus the
// wording of a tooltip that names its key. One rule behind it: keyboard shortcuts live in tooltips and the ?
// cheat sheet, never as inline text beside a control. FliCut's Help.tsx is the model (flicut, 2026-09-24).
// FliStudio renders these in its `?` sheet; FliCut (its sheet and its key strips) and FliCast (its shortcuts panel)
// read their own screens from here since 8 Dec 2026 (shared-drift move 4).

import { z } from 'zod';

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
  }, // FliCut's cheat sheet (src/renderer/src/Help.tsx, the model this file started from). Moved here 8 Dec 2026.
  flicut: {
    title: 'FliCut',
    groups: [
      {
        group: 'Watch and move',
        rows: [
          row('Space', 'Play / pause'),
          row('J K L', 'Slower · back to 1× · faster — all forwards (0.25× … 4×, half steps)'),
          row('⇧J', 'Play backwards'),
          row('K + J / L', 'One frame'),
          row('P', 'Play around the selected cut (2 s before, 1 s after)'),
          row('← →', 'Playhead one frame'),
          row('⇧← ⇧→', 'Playhead one second'),
          row('⌥← ⌥→', 'Previous / next cut'),
          row(
            '⌘G',
            'Go to a time — 5:45, 5:45.2, 345, 1:02:03 (the cut’s timecode) — or a word from the script, 1 s before it',
          ),
          row('0', 'Normal speed'),
        ],
      },
      {
        group: 'Cut any stretch',
        rows: [
          row('[ ]', 'Mark where a range starts / ends at the playhead (outside Fine-tune)'),
          row('⇧-drag the timeline', 'Mark a range'),
          row('Delete · X', 'Cut the range exactly (one undo; ⏎ to fine-tune)'),
          row('P', 'Hear the range first'),
          row('N ⇧N', 'Next / previous 🔇 sound the words don’t show'),
          row('Esc', 'Drop the range'),
        ],
      },
      {
        group: 'Modes',
        rows: [
          row('1', 'Watch finished — the cut as the viewer sees it'),
          row('2', 'Review cuts — removed material as chips'),
          row('3', 'Hear removed — only what was cut'),
        ],
      },
      {
        group: 'Review cuts',
        rows: [
          row('click a cut', 'Select it (and go there)'),
          row('click a cut · ⏎', '🔍 Fine-tune it (frames, sound, edges)'),
          row('⌥⇧← ⌥⇧→', 'Previous / next cut that may chop a word, or missed its word'),
          row('click a word', '✂ Cut / Uncut it, or ✎ Edit it'),
          row('U', 'Cut / uncut the clicked word (or selection)'),
          row('select words', '✂ Cut / Uncut'),
          row('double-click a pause', 'Type how much of it to keep'),
        ],
      },
      {
        group: '🔍 Fine-tune cut',
        rows: [
          row('[ ] \\', 'Pick the out · in · both edges'),
          row(', .', 'Move the edge one frame'),
          row('⇧, ⇧.', 'Move it five frames'),
          row('drag the waveform', '12 px per frame; hold ⌥ for 40'),
          row('W', 'Snap to the nearest word'),
          row('E', 'Snap to the silence (fixes a chopped word)'),
          row('S', 'Snap to the sound (a cut that missed its word)'),
          row('Space', 'Play 2 s before and 1 s after (again: stop)'),
          row('timecode ⏎', 'Put the edge at a typed frame'),
          row('Esc', 'Close fine-tune'),
        ],
      },
      {
        group: 'Timeline',
        rows: [
          row('⌘-scroll · pinch', 'Zoom around the pointer'),
          row('scroll', 'Pan'),
          row('click the top lane', 'Go anywhere in the cut'),
          row('drag a cut’s tab', 'Move that edge (12 px per frame)'),
          row('I', 'Set where this recording starts (exactly here)'),
          row('O', 'Set where this recording ends (exactly here)'),
          row('Z', 'Zoom to frames'),
          row('F', 'Fit the whole edit again'),
        ],
      },
      {
        group: 'Takes and words',
        rows: [
          row('↺ takes 1 2 3', 'Keep that take; the others go'),
          row('double-click a word', 'Fix a misheard word (this cut only)'),
          row('apply all', 'Use the word store’s fixes'),
        ],
      },
      {
        group: 'Undo',
        rows: [
          row('⌘Z', 'Undo'),
          row('⇧⌘Z', 'Redo'),
          row('history', 'Go back to any point (also undoable)'),
        ],
      },
      {
        group: 'Tell Claude',
        rows: [
          row(
            'M',
            'Tell Claude about this moment — one key, even while it plays. The time is when you pressed it. Type what’s wrong, pick the conversation, Enter sends',
          ),
          row(
            '⌘⇧D',
            'DEBUG spot — mark the playhead ±2 s (works while playing; the marked range if there is one). Copied to the clipboard and kept for Claude Code; say what’s wrong in chat',
          ),
          row(
            'select words · ⚑ Debug',
            'Mark exactly those words (⌘⇧D with the bubble up does the same)',
          ),
          row(
            'hold ⌘⇧ · click',
            'Leave a note on anything that outlines (a word, a cut, a recording, the preview) — the click does nothing else. Switch on “This is an ask” for something to do. Let go and the window is as it was. ✎ in the header does the same without holding',
          ),
        ],
      },
      {
        group: 'Help',
        rows: [
          row('?', 'This sheet — pin it beside the editor'),
          row('hover', 'Any control says what it does and its key'),
        ],
      },
    ],
  },
  'flicut-strip-review': {
    title: 'Review cuts',
    strip: true,
    groups: [
      {
        group: 'Review cuts',
        rows: [
          keyRow(['M'], 'tell Claude'),
          keyRow(['Space'], 'play / pause'),
          keyRow(['click a cut'], '🔍 fine-tune it'),
          keyRow(['click a word', 'U'], 'cut / uncut it'),
          keyRow(['P'], 'play around it'),
          keyRow([',', '.'], 'move its OUT edge'),
          keyRow(['⌥←', '⌥→'], 'cuts'),
          keyRow(['⌥⇧←', '⌥⇧→'], 'next cut that may chop a word'),
          keyRow(['←', '→'], '1 frame'),
          keyRow(['I', 'O'], 'set where this recording starts / ends'),
          keyRow(['[', ']'], 'mark a range'),
          keyRow(['Delete'], 'cut it'),
          keyRow(['⇧-drag'], 'range on the timeline'),
          keyRow(['N'], 'next unheard speech'),
          keyRow(['F'], 'fit timeline'),
          keyRow(['⌘G'], 'go to a time'),
          keyRow(['⌘⇧D'], 'DEBUG spot'),
          keyRow(['Esc'], 'back / deselect'),
          keyRow(['?'], 'all keys'),
        ],
      },
    ],
  },
  'flicut-strip-watch': {
    title: 'Watch finished',
    strip: true,
    groups: [
      {
        group: 'Watch finished',
        rows: [
          keyRow(['M'], 'tell Claude'),
          keyRow(['Space'], 'play / pause'),
          keyRow(['J', 'K', 'L'], 'slower · 1× · faster'),
          keyRow(['←', '→'], '1 frame'),
          keyRow(['⌘G'], 'go to a time'),
          keyRow(['⌘⇧D'], 'DEBUG spot'),
          keyRow(['2'], 'back to Review cuts'),
          keyRow(['?'], 'all keys'),
        ],
      },
    ],
  },
  'flicut-strip-removed': {
    title: 'Hear removed',
    strip: true,
    groups: [
      {
        group: 'Hear removed',
        rows: [
          keyRow(['M'], 'tell Claude'),
          keyRow(['Space'], 'play what was cut'),
          keyRow(['click'], 'a highlight, then keep it'),
          keyRow(['2'], 'back to Review cuts'),
          keyRow(['?'], 'all keys'),
        ],
      },
    ],
  },
  'flicut-strip-loupe': {
    title: '🔍 Fine-tune cut',
    strip: true,
    groups: [
      {
        group: '🔍 Fine-tune cut',
        rows: [
          keyRow(['[', ']', '\\'], 'out · in · both edges'),
          keyRow([',', '.'], '±1 frame'),
          keyRow(['⇧'], '±5'),
          keyRow(['drag'], '12 px/frame, ⌥ 40'),
          keyRow(['W'], 'snap to word'),
          keyRow(['E'], 'snap to silence'),
          keyRow(['S'], 'snap to the sound'),
          keyRow(['Space'], 'play around (again: stop)'),
          keyRow(['Esc'], 'close'),
        ],
      },
    ],
  },
  'flicut-strip-word': {
    title: 'Fixing a word',
    strip: true,
    groups: [
      {
        group: 'Fixing a word',
        rows: [
          keyRow(['⏎'], 'save the fix'),
          keyRow(['Esc'], 'cancel'),
          keyRow([], 'empty hides the word · this cut only'),
        ],
      },
    ],
  },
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
