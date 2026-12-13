import { promises as fs } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs script, no types
import { build, familyOf, toMarkdown } from '../scripts/suite-rollup.mjs';
import { tempDir } from './helpers/fixtures.js';

describe('suite roll-up script', () => {
  it('takes the family from the prefix before the first dot', () => {
    expect(familyOf('story.guide.get')).toBe('story');
    expect(familyOf('list_sets')).toBe('list_sets');
  });

  it('totals match a hand count; no usage file means unknown, not never-seen', async () => {
    const root = await tempDir();
    await fs.mkdir(path.join(root, 'flichat/api'), { recursive: true });
    const names = ['context.set', 'system.health', 'system.status', 'window.show']; // hand count: 4, 3 families
    await fs.writeFile(path.join(root, 'flichat/api/openrpc.json'), JSON.stringify({ methods: names.map((name) => ({ name })) }));
    const r = build({ root, usageRoot: path.join(root, 'none'), bridge: null, live: false });
    const app = r.apps.find((a: { app: string }) => a.app === 'flichat');
    expect(app.methods).toBe(4);
    expect(app.families).toHaveLength(3);
    expect(r.total).toBe(4);
    expect(r.neverSeenCandidates).toEqual([]);
    expect(app.methodList[0].lastUsed).toBe('unknown');
    expect(toMarkdown(r)).toContain('do not edit');
  });
});
