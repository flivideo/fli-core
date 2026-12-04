import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { atomicWrite, readJsonFile } from './fs-utils.js';
import { FliCoreError } from './results.js';
import { SELECTION_SETTING_DEFAULT, SelectionSetting } from './selection-shape.js';

/**
 * Where the selection setting is kept (v0.54.0): one file per person, `~/.config/flivideo/selection.json`, so any app on
 * the Mac can read it with no server running. No file means the default (copy on select is on). An app looking at
 * another Mac's FliStudio asks that FliStudio instead.
 */

/** The file, which keeps keys a newer version added. */
const SettingFile = z.looseObject({ copyOnSelect: z.boolean().optional() });

export const selectionSettingPath = (home: string = os.homedir()): string =>
  path.join(home, '.config', 'flivideo', 'selection.json');

export type SelectionSettingRead = {
  setting: SelectionSetting;
  /** A file says so; false means the default is answering. */
  saved: boolean;
  /** The file is there but unusable, so the default is answering. */
  problem?: string;
};

/** Never throws. */
export async function readSelectionSetting(home?: string): Promise<SelectionSettingRead> {
  const read = await readJsonFile(selectionSettingPath(home), SettingFile);
  const fallback = { ...SELECTION_SETTING_DEFAULT };
  if (read === null) return { setting: fallback, saved: false };
  if (read.kind === 'invalid') return { setting: fallback, saved: false, problem: read.message };
  const { copyOnSelect } = read.value;
  return copyOnSelect === undefined
    ? { setting: fallback, saved: false }
    : { setting: { copyOnSelect }, saved: true };
}

/** Writes the whole setting. Refuses (throws `FliCoreError`) to write over a file it cannot read. */
export async function writeSelectionSetting(
  setting: SelectionSetting,
  home?: string,
): Promise<void> {
  const file = selectionSettingPath(home);
  const next = SelectionSetting.parse(setting);
  const read = await readJsonFile(file, SettingFile);
  if (read?.kind === 'invalid')
    throw new FliCoreError(`${file} cannot be read (${read.message}); it was left as it is.`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await atomicWrite(file, `${JSON.stringify({ ...read?.value, ...next }, null, 2)}\n`);
}
