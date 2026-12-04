import { promises as fs, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readSelectionSetting, selectionSettingPath, writeSelectionSetting } from '../src/index.js';

let home: string;
beforeEach(() => {
  home = mkdtempSync(path.join(os.tmpdir(), 'fli-selection-'));
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

describe('the selection setting', () => {
  it('is on with no file', async () => {
    expect(await readSelectionSetting(home)).toEqual({
      setting: { copyOnSelect: true },
      saved: false,
    });
  });

  it('is kept in one file under the home, and keys a newer version added survive', async () => {
    const file = selectionSettingPath(home);
    expect(file).toBe(path.join(home, '.config', 'flivideo', 'selection.json'));
    await writeSelectionSetting({ copyOnSelect: false }, home);
    await fs.writeFile(file, JSON.stringify({ copyOnSelect: false, later: 1 }));
    await writeSelectionSetting({ copyOnSelect: true }, home);
    expect(JSON.parse(await fs.readFile(file, 'utf8'))).toEqual({ copyOnSelect: true, later: 1 });
    expect(await readSelectionSetting(home)).toEqual({
      setting: { copyOnSelect: true },
      saved: true,
    });
  });

  it('an unusable file answers the default, says why, and is not written over', async () => {
    const file = selectionSettingPath(home);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, 'not json');
    const read = await readSelectionSetting(home);
    expect(read.setting).toEqual({ copyOnSelect: true });
    expect(read.problem).toBeTruthy();
    await expect(writeSelectionSetting({ copyOnSelect: false }, home)).rejects.toThrow(
      /left as it is/,
    );
    expect(await fs.readFile(file, 'utf8')).toBe('not json');
  });
});
