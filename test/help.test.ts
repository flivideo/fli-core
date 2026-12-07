import { describe, expect, it } from 'vitest';
import { HELP_SCREENS, HelpScreen, HelpScreenId, searchHelp, speedTip, tip } from '../src/index.js';

describe('help', () => {
  it('every sheet has groups and the ? row (a strip needs none; FliCast binds no ? key)', () => {
    for (const id of HelpScreenId.options) {
      const s = HELP_SCREENS[id];
      expect(HelpScreen.parse(s)).toEqual(s);
      expect(s.groups.length).toBeGreaterThan(0);
      if (!s.strip && id !== 'flicast-editor')
        expect(s.groups.flatMap((g) => g.rows.map((r) => r.keys))).toContain('?');
    }
  });
  it('a row with keyList has keys = those keys joined by spaces', () => {
    const rows = HelpScreenId.options.flatMap((id) =>
      HELP_SCREENS[id].groups.flatMap((g) => g.rows),
    );
    for (const r of rows) if (r.keyList) expect(r.keys).toBe(r.keyList.join(' '));
  });
  it("holds FliCut's and FliCast's screens (shared-drift move 4)", () => {
    expect(HELP_SCREENS.flicut.groups.map((g) => g.group)).toContain('🔍 Fine-tune cut');
    expect(HELP_SCREENS['flicut-strip-loupe'].strip).toBe(true);
    const playback = HELP_SCREENS['flicast-editor'].groups.find((g) => g.group === 'Playback');
    if (!playback) throw new Error('no Playback group');
    expect(playback.rows.find((r) => r.what === 'Go to Start')?.keyList).toEqual([
      'Home',
      'or',
      '⌘',
      '←',
    ]);
    expect(playback.rows.some((r) => r.keys === '')).toBe(true); // the hold-K note
    expect(searchHelp(HELP_SCREENS['flicast-editor'].groups, 'undo')[0]?.rows[0]?.keyList).toEqual([
      '⌘',
      'Z',
    ]);
  });
  it('searchHelp filters rows and drops empty groups', () => {
    const g = HELP_SCREENS.viewer.groups;
    expect(searchHelp(g, '').length).toBe(g.length);
    const hit = searchHelp(g, 'faster');
    expect(hit.map((x) => x.group)).toEqual(['Play']);
    expect(searchHelp(g, 'zzz')).toEqual([]);
  });
  it('tip names its key; speedTip leaves K to keep in triage', () => {
    expect(tip('Play / pause', 'Space')).toBe('Play / pause (Space)');
    expect(tip('Close')).toBe('Close');
    expect(speedTip()).toContain('K 1x');
    expect(speedTip(true)).not.toContain('K');
  });
});
