import { appendFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GapRecord, type GapSink } from './gap.js';

/** `<home>/.fli/gaps/<app>.jsonl`: one file per app, one record per line. Tests pass a temp home. */
export function gapFilePath(app: string, options: { home?: string } = {}): string {
  if (!/^[a-z][a-z0-9-]*$/.test(app)) throw new Error(`Invalid app name "${app}"`);
  return path.join(options.home ?? os.homedir(), '.fli', 'gaps', `${app}.jsonl`);
}

/**
 * Append one record to a JSONL file as one line. The record is checked again here, so a hand-built object cannot put
 * a free-text or oversized line in the file. Throws on a bad record or an unwritable file.
 */
export function appendGap(file: string, record: GapRecord): void {
  const line = JSON.stringify(GapRecord.parse(record));
  mkdirSync(path.dirname(file), { recursive: true });
  // One short line in append mode: concurrent writers do not interleave.
  appendFileSync(file, `${line}\n`, { mode: 0o600 });
}

/** A sink that appends to `file`. */
export const gapFileSink =
  (file: string): GapSink =>
  (record) =>
    appendGap(file, record);
