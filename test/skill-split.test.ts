import { describe, expect, it } from 'vitest';
import type { OpenRpcDocument } from '../src/index.js';
import { renderVerbReference } from '../src/skill-source.js';

const method = (name: string, size: number) => ({
  name,
  summary: 'x'.repeat(size),
  params: [],
  result: { name: 'result', schema: {} },
  errors: [],
  'x-principals': ['agent'],
});

const doc = (methods: ReturnType<typeof method>[]) =>
  ({ openrpc: '1.3.2', info: { title: 't', version: '1' }, methods }) as unknown as OpenRpcDocument;

describe('verb reference for a big family', () => {
  it('keeps a small family in one file', () => {
    const out = renderVerbReference(doc([method('a.one', 100), method('a.two', 100)]));
    expect(Object.keys(out)).toEqual(['reference/a.md']);
  });

  it('splits a family over 80 KB into parts under the limit, with an index', () => {
    const methods = Array.from({ length: 12 }, (_, i) => method(`big.verb${i}`, 20_000));
    const out = renderVerbReference(doc(methods));
    const names = Object.keys(out).sort();
    expect(names[0]).toBe('reference/big-part-1.md');
    expect(names).toContain('reference/big.md');
    for (const text of Object.values(out)) expect(Buffer.byteLength(text)).toBeLessThan(100 * 1024);
    const all = Object.entries(out)
      .filter(([k]) => k.includes('-part-'))
      .map(([, v]) => v)
      .join('');
    for (let i = 0; i < 12; i++) expect(all).toContain(`big.verb${i}`);
    expect(out['reference/big.md']).toContain('big-part-1.md');
  });
});
