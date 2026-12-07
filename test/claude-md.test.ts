/**
 * The agent note must say what is true: every port CLAUDE.md names is a default in the source, and every back-ticked
 * repo path exists.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TOOLTRAIL_URL } from '../src/announce.js';
import { DEFAULT_EVENTS_PORT } from '../src/publisher.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const note = readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8');

describe('CLAUDE.md says what is true', () => {
  it('every port it names is a default in the source', () => {
    const truePorts = new Set([DEFAULT_EVENTS_PORT, Number(new URL(TOOLTRAIL_URL).port)]);
    const named = [...note.matchAll(/(?<![\d.])(?:localhost|127\.0\.0\.1)?:(\d{4,5})\b/g)].map(
      (m) => Number(m[1]),
    );
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((p) => !truePorts.has(p))).toEqual([]);
  });

  it('every back-ticked repo path exists', () => {
    const prose = note.replace(/^```[\s\S]*?^```/gm, '');
    const paths = [...prose.matchAll(/`([^`\n]+)`/g)]
      .map((m) => m[1] as string)
      .filter((s) => /^[\w.-]+(?:\/[\w.-]+)*\/?$/.test(s) && (s.includes('/') || /\.\w+$/.test(s)));
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.filter((p) => !existsSync(path.join(ROOT, p)))).toEqual([]);
  });
});
