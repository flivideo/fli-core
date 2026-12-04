import { z } from 'zod';

/** The one per-person selection setting every Fli app reads. Browser-safe; the file is `selection-setting.ts`. */
export const SelectionSetting = z.object({ copyOnSelect: z.boolean() });
export type SelectionSetting = z.infer<typeof SelectionSetting>;

export const SELECTION_SETTING_DEFAULT: Readonly<SelectionSetting> = Object.freeze({
  copyOnSelect: true,
});
