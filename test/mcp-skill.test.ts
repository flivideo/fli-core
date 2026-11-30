import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { defineCapability } from '../src/capability.js';
import { mcpToolName, mcpToolsText, toMcpTools } from '../src/mcp-tools.js';
import { openRpcText, toOpenRpc, type OpenRpcDocument } from '../src/openrpc.js';
import { runSkillCli } from '../src/skill-cli.js';
import { parseFrontmatter } from '../src/skill-files.js';
import { MCP_STOP_PERSON_ONLY } from '../src/mcp-server.js';
import {
  BLOCK_BEGIN,
  GENERATED_MARK,
  STOP_BEGIN,
  STOP_END,
  buildSkill,
  checkSkill,
  loadSkillProject,
  problemText,
  renderVerbReference,
  stampSkill,
  staleStamps,
  verbFingerprint,
  writeSkill,
  type SkillOptions,
  type SkillProblem,
} from '../src/skill-source.js';
import { assertOneSource } from '../src/testing.js';
import { CAPS, CODES, SKILL, makeProject, manifest, type Project } from './helpers/mcp-fixture.js';

const made: Project[] = [];
const project = (...args: Parameters<typeof makeProject>): Project => {
  const p = makeProject(...args);
  made.push(p);
  return p;
};
afterEach(() => {
  for (const p of made.splice(0)) rmSync(p.root, { recursive: true, force: true });
});

const skillPath = (p: Project, file = 'SKILL.md') => path.join(p.options.dir, file);
/** Add a line at the end of the hand-written text; returns its line number. */
function append(p: Project, text: string): number {
  const now = readFileSync(skillPath(p), 'utf8');
  writeFileSync(skillPath(p), `${now}${text}\n`);
  return now.split('\n').length;
}
const found = (p: Project): SkillProblem[] => checkSkill(p.options);
const at = (line: number, rule: string, file = 'skill/SKILL.md') =>
  expect.objectContaining({ file, line, rule });

describe('toMcpTools', () => {
  const set = () => toMcpTools(manifest(), { app: 'demo', provenShapes: ['cut.list', 'cut.set'] });
  const tool = (name: string) => set().tools.find((t) => t.name === name);

  it('gives stable bytes, one tool per verb an agent may call', () => {
    expect(mcpToolsText(set())).toBe(mcpToolsText(set()));
    expect(mcpToolsText(set()).endsWith('}\n')).toBe(true);
    expect(set().tools.map((t) => t.name)).toEqual([
      'cut_list',
      'cut_set',
      'export_start',
      'note_change',
      'note_either',
      'note_mixed',
      'settings_get',
    ]);
    expect(set().verbOf['cut_list']).toBe('cut.list');
    expect(mcpToolName('cut.wipeAll')).toBe('cut_wipeAll');
  });

  it('leaves out whole person-only verbs and old names', () => {
    expect(tool('cut_wipeAll')).toBeUndefined();
    expect(tool('edit_clean')).toBeUndefined();
  });

  it('writes the permission rules and refusals into the description', () => {
    expect(tool('export_start')?.description).toBe(
      'Render the edit.\nPerson only when: overwrite: true\nRefusals: export-exists',
    );
    expect(tool('note_change')?.description).toContain("Needs onWord: quote the person's words");
    expect(tool('note_mixed')?.description).toContain('Needs onWord when: hard: true');
    expect(tool('cut_set')?.description).toBe('Move one edge.');
  });

  it('takes hints and the forced prompt from the manifest', () => {
    expect(tool('cut_list')?.annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    });
    expect(tool('cut_set')?.annotations?.idempotentHint).toBe(false);
    expect(set().readOnly).toEqual(['cut_list', 'settings_get']);
    expect(tool('export_start')?._meta).toEqual({ 'anthropic/requiresUserInteraction': true });
    expect(tool('cut_list')?._meta).toBeUndefined();
    const quiet = toMcpTools(manifest(), { app: 'demo', interaction: 'none' });
    expect(quiet.tools.some((t) => t._meta)).toBe(false);
  });

  it('declares result shapes only for proven object results', () => {
    expect(tool('cut_list')?.outputSchema).toMatchObject({ type: 'object' });
    expect(tool('cut_set')?.outputSchema).toBeUndefined();
    expect(tool('settings_get')?.outputSchema).toBeUndefined();
  });

  it('builds the input schema from the params, whole when the input is not a set of fields', () => {
    expect(tool('cut_list')?.inputSchema).toEqual({
      type: 'object',
      properties: { edit: { type: 'string', description: 'The edit | by name' } },
      required: ['edit'],
      additionalProperties: false,
    });
    expect(tool('note_either')?.inputSchema).toMatchObject({ type: 'object' });
    expect(tool('note_either')?.inputSchema['anyOf']).toHaveLength(2);
    expect(tool('settings_get')?.inputSchema['properties']).toEqual({});
  });

  it('turns a $ref that points nowhere into "any"', () => {
    const doc = manifest();
    const list = doc.methods.find((m) => m.name === 'cut.list') as OpenRpcDocument['methods'][0];
    list.params = [
      { name: 'edit', required: true, schema: { $ref: '#/$defs/gone' } },
      { name: 'self', required: false, schema: { $ref: '#' } },
    ];
    const built = toMcpTools(doc, { app: 'demo' }).tools[0];
    expect(built?.inputSchema['properties']).toEqual({ edit: {}, self: { $ref: '#' } });
  });

  it('throws on a name clash, a clash with the status tool, and a name that is too long', () => {
    const one = (name: string) => defineCapability({ ...CAPS['settings.get'], description: name });
    const doc = (...names: string[]) =>
      toOpenRpc({
        title: 'x',
        version: '1',
        servers: [],
        codes: CODES,
        capabilities: Object.fromEntries(names.map((n) => [n, one(n)])),
      });
    expect(() => toMcpTools(doc('a.b.c', 'a.b_c'), { app: 'demo' })).toThrow(/clash/);
    expect(() => toMcpTools(doc('demo.status'), { app: 'demo' })).toThrow(/status tool/);
    expect(() => toMcpTools(doc(`a.${'b'.repeat(120)}`), { app: 'demo' })).toThrow(/longer/);
  });

  it('copes with a thinner manifest (no x- traits)', () => {
    const thin = toMcpTools(
      {
        openrpc: '1.3.2',
        info: { title: 't', version: '1' },
        servers: [],
        methods: [
          {
            name: 'a.b',
            summary: 'B.',
            params: [],
            errors: [{ code: 1, message: 'forbidden' }],
            'x-principals': [],
            'x-human-only': false,
          },
          {
            name: 'a.c',
            summary: 'C.',
            params: [],
            errors: [],
            'x-principals': ['human'],
            'x-human-only': false,
          },
        ],
      },
      { app: 'demo' },
    );
    expect(thin.tools).toEqual([
      expect.objectContaining({ name: 'a_b', description: 'B.\nRefusals: forbidden' }),
    ]);
    expect(thin.tools[0]?.annotations).toBeUndefined();
  });
});

describe('front matter', () => {
  const front = (body: string) => parseFrontmatter(`---\n${body}\n---\n# x\n`);

  it('reads scalars, blocks, lists and one-level maps as YAML does', () => {
    expect(
      front(
        [
          '# a comment',
          'name: demo',
          'quoted: "a: b \\"c\\""',
          "single: 'it''s'",
          'yes: true',
          'no: False',
          'nothing: ~',
          'empty:',
          'count: 3',
          'folded: >',
          '  one',
          '  two',
          '',
          '  three',
          '    indented',
          'strip: >-',
          '  one',
          '  two',
          'literal: |',
          '  a',
          '  b',
          'list:',
          '  - a',
          '  - "b"',
          'map:',
          '  k: v',
          'emptylist: []',
          'emptymap: {}',
        ].join('\n'),
      ),
    ).toEqual({
      name: 'demo',
      quoted: 'a: b "c"',
      single: "it's",
      yes: true,
      no: false,
      nothing: null,
      empty: null,
      count: 3,
      folded: 'one two\nthree\n  indented\n',
      strip: 'one two',
      literal: 'a\nb\n',
      list: ['a', 'b'],
      map: { k: 'v' },
      emptylist: [],
      emptymap: {},
    });
  });

  it('refuses what it cannot read the way a host would', () => {
    for (const bad of [
      'a: b: c',
      'a: [1, 2]',
      'a: "open',
      "a: 'open",
      'a: b\n  more',
      'a: 1\na: 2',
      'not a pair',
      'a:\n  b:\n    c: 1',
      'a:\n  - x\n  y',
    ]) {
      expect(() => front(bad), bad).toThrow(/line \d/);
    }
    expect(() => parseFrontmatter('# no front matter')).toThrow(/line 1/);
    expect(() => parseFrontmatter('---\nname: x\n')).toThrow(/not closed/);
    expect(parseFrontmatter('\uFEFF---\r\nname: x\r\n---\r\n')).toEqual({ name: 'x' });
  });
});

describe('build', () => {
  it('writes one reference file a family, the verb block and the tool list', () => {
    const p = project();
    const cut = readFileSync(skillPath(p, 'reference/cut.md'), 'utf8');
    expect(cut.startsWith(GENERATED_MARK)).toBe(true);
    expect(cut).toContain('## cut.list');
    expect(cut).toContain('| `edit` | yes | string | The edit \\| by name |');
    expect(cut).toContain('| `edge` | yes | "in" or "out" |');
    expect(cut).toContain('No tool: person only.');
    expect(readFileSync(skillPath(p, 'reference/edit.md'), 'utf8')).toContain('old name');
    const exported = renderVerbReference(p.options.manifest)['reference/export.md'];
    expect(exported).toContain('Effects: external-side-effect, slow, asks a person first.');
    expect(exported).toContain('Person only when: overwrite: true');
    expect(readFileSync(skillPath(p), 'utf8')).toContain(
      '| cut | 3 | [reference/cut.md](reference/cut.md) |',
    );
    expect(existsSync(path.join(p.root, 'api', 'mcp-tools.json'))).toBe(true);
    expect(writeSkill(p.options)).toEqual([]);
  });

  it('removes a generated file no family makes, and never overwrites a hand-written one', () => {
    const p = project();
    writeFileSync(skillPath(p, 'reference/gone.md'), `${GENERATED_MARK}\n# gone\n`);
    expect(found(p)).toEqual([at(1, 'generated-stale', 'skill/reference/gone.md')]);
    expect(writeSkill(p.options)).toEqual(['reference/gone.md']);
    expect(found(p)).toEqual([]);
    writeFileSync(skillPath(p, 'reference/cut.md'), '# mine\n');
    expect(() => writeSkill(p.options)).toThrow(/by hand/);
  });

  it('leaves the tool list alone when none is asked for', () => {
    const p = project();
    const without = { ...p.options };
    delete without.toolsFile;
    expect(Object.keys(buildSkill(without)).some((k) => k.endsWith('.json'))).toBe(false);
  });
});

describe('the first rule of a served skill', () => {
  const read = (p: Project) => readFileSync(skillPath(p), 'utf8');

  it('is written by build above every hand-written line, once', () => {
    const p = project();
    const text = read(p);
    expect(text).toContain(`# Demo\n\n${STOP_BEGIN}\n## First rule: a refusal ends the job\n`);
    expect(text).toContain(MCP_STOP_PERSON_ONLY);
    expect(text.indexOf(STOP_END)).toBeLessThan(text.indexOf(BLOCK_BEGIN));
    expect(text.split(STOP_BEGIN)).toHaveLength(2);
    expect(writeSkill(p.options)).toEqual([]);
  });

  it('is put back when removed, edited or moved, and the check says so until then', () => {
    const p = project();
    const good = read(p);
    const block = good.slice(good.indexOf(STOP_BEGIN), good.indexOf(STOP_END) + STOP_END.length);
    for (const bad of [
      good.replace(`${block}\n\n`, ''),
      good.replace('stop this job', 'carry on'),
      `${good.replace(`${block}\n\n`, '')}\n${block}\n`,
    ]) {
      writeFileSync(skillPath(p), bad);
      expect(found(p).map((x) => x.rule)).toContain('generated-stale');
      writeSkill(p.options);
      expect(read(p).indexOf(STOP_BEGIN)).toBe(good.indexOf(STOP_BEGIN));
      expect(read(p).split(STOP_BEGIN)).toHaveLength(2);
      expect(found(p)).toEqual([]);
    }
  });

  it('sits after the front matter when there is no title', () => {
    const p = project(SKILL.replace('# Demo\n\n', ''));
    expect(read(p)).toContain(`---\n\n${STOP_BEGIN}\n`);
    expect(found(p)).toEqual([]);
  });
});

describe('checkSkill: each rule fails with its file and line', () => {
  it('a built and stamped skill is clean', async () => {
    const p = project();
    expect(found(p)).toEqual([]);
    await expect(assertOneSource({ root: p.root })).resolves.toBeUndefined();
  });

  it('generated-stale: the tool list, a reference file, the block, a missing block', () => {
    const p = project();
    const reference = skillPath(p, 'reference/cut.md');
    writeFileSync(reference, readFileSync(reference, 'utf8').replace('# The cut', '# Old cut'));
    rmSync(path.join(p.root, 'api', 'mcp-tools.json'));
    const skill = readFileSync(skillPath(p), 'utf8');
    writeFileSync(skillPath(p), skill.replace('| cut | 3 |', '| cut | 9 |'));
    const line = skill.split('\n').findIndex((l) => l.startsWith('| cut |')) + 1;
    expect(found(p)).toEqual(
      expect.arrayContaining([
        at(2, 'generated-stale', 'skill/reference/cut.md'),
        at(1, 'generated-stale', 'api/mcp-tools.json'),
        at(line, 'generated-stale'),
      ]),
    );
    writeFileSync(skillPath(p), skill.replace('<!-- verbs:end -->', ''));
    expect(found(p)).toEqual(expect.arrayContaining([at(1, 'generated-stale')]));
  });

  it('unknown-verb: in SKILL.md and in a hand-written file; notVerbs, foreign and app: are excused', () => {
    const p = project();
    const line = append(p, 'Then `cut.remove {edit}` and `flitools:cut.heal`, `fli.cut.<name>`.');
    writeFileSync(skillPath(p, 'reference/mine.md'), 'one\nuse `note.drop`\n');
    expect(found(p)).toEqual([
      at(line, 'unknown-verb'),
      at(2, 'unknown-verb', 'skill/reference/mine.md'),
    ]);
    expect(
      checkSkill({ ...p.options, foreignVerbs: { other: ['cut.remove', 'note.drop'] } }),
    ).toEqual([]);
  });

  it('alias-used', () => {
    const p = project();
    const line = append(p, 'Run `edit.clean`.');
    expect(found(p)).toEqual([at(line, 'alias-used')]);
  });

  it('bad-example: unknown key, missing key, bad JSON, no verb, unknown verb, not an object', () => {
    const p = project();
    const block = (body: string) => append(p, `\`\`\`call\n${body}\n\`\`\``) + 1;
    const keys = block('cut.set\n{\n  "edit": "x",\n  "edges": 1\n}');
    const json = block('cut.list\n{edit}');
    const empty = block('');
    const unknown = block('cut.nope\n{}');
    const array = block('cut.list\n[1]');
    block('note.either\n{"anything": 1}');
    block('settings.get');
    const got = found(p).map((x) => [x.line, x.rule]);
    expect(got).toEqual(
      expect.arrayContaining([
        [keys + 3, 'bad-example'],
        [keys, 'bad-example'],
        [json, 'bad-example'],
        [empty, 'bad-example'],
        [unknown, 'bad-example'],
        [array, 'bad-example'],
      ]),
    );
    // cut.set twice (unknown key, missing edge); note.either and settings.get are fine apart from their stamps.
    expect(got.filter(([, rule]) => rule === 'bad-example')).toHaveLength(6);
    const old = block('edit.clean');
    expect(found(p)).toEqual(expect.arrayContaining([at(old, 'alias-used')]));
  });

  it('raw-route: a route or curl, in text or in a fence, unless allowed; generated files are not read', () => {
    const p = project();
    const route = append(p, 'POST $BASE/api/rpc with it');
    const curl = append(p, '```bash\ncurl -s $BASE/health\n```') + 1;
    expect(found(p)).toEqual([at(route, 'raw-route'), at(curl, 'raw-route')]);
    expect(checkSkill({ ...p.options, allowRoutes: ['/api/rpc', '/health'] })).toEqual([]);
  });

  it('stamp-stale: a changed contract fails at the first mention; stamping the named verbs clears it', () => {
    const p = project();
    const doc = structuredClone(p.options.manifest);
    const list = doc.methods.find((m) => m.name === 'cut.list') as OpenRpcDocument['methods'][0];
    const before = verbFingerprint(list);
    list.summary = 'Every cut, newest first.';
    expect(verbFingerprint(list)).not.toBe(before);
    const changed: SkillOptions = { ...p.options, manifest: doc };
    writeSkill(changed);
    const line = SKILL.split('\n').findIndex((l) => l.includes('`cut.list')) + 1;
    const lines = readFileSync(skillPath(p), 'utf8').split('\n');
    const now = lines.findIndex((l) => l.includes('`cut.list')) + 1;
    expect(line).toBeGreaterThan(0);
    expect(checkSkill(changed)).toEqual([at(now, 'stamp-stale')]);
    expect(staleStamps(changed)[0]).toMatchObject({ verb: 'cut.list' });
    expect(staleStamps(changed)[0]?.old).toContain('Every cut (GET /api/cuts).');
    expect(() => stampSkill(changed, [])).toThrow(/--verbs cut.list/);
    expect(() => stampSkill(changed, ['cut.list', 'cut.set'])).toThrow(/exactly/);
    expect(Object.keys(stampSkill(changed, ['cut.list']).verbs)).toEqual([
      'cut.list',
      'cut.set',
      'export.start',
    ]);
    expect(checkSkill(changed)).toEqual([]);
    expect(() => stampSkill(changed, [])).toThrow(/nothing to stamp/);
  });

  it('stamp-stale: a verb never stamped', () => {
    const p = project();
    const line = append(p, '`settings.get`');
    expect(found(p)).toEqual([
      expect.objectContaining({
        line,
        rule: 'stamp-stale',
        message: expect.stringContaining('never stamped') as string,
      }),
    ]);
  });

  it('a renamed verb names the SKILL.md line', () => {
    const p = project();
    const doc = structuredClone(p.options.manifest);
    (doc.methods.find((m) => m.name === 'cut.list') as { name: string }).name = 'cut.all';
    const line =
      readFileSync(skillPath(p), 'utf8')
        .split('\n')
        .findIndex((l) => l.includes('`cut.list')) + 1;
    expect(checkSkill({ ...p.options, manifest: doc })).toEqual(
      expect.arrayContaining([
        at(line, 'unknown-verb'),
        expect.objectContaining({ rule: 'generated-stale' }),
      ]),
    );
  });

  it('frontmatter: wrong or missing name and description, forbidden keys, unreadable, no file', () => {
    const p = project();
    const skill = readFileSync(skillPath(p), 'utf8');
    const front = (text: string) => {
      writeFileSync(skillPath(p), skill.replace(/^---\n[\s\S]*?\n---\n/, `---\n${text}\n---\n`));
      return found(p).filter((x) => x.rule === 'frontmatter');
    };
    expect(front('name: other\ndescription: d')).toEqual([at(2, 'frontmatter')]);
    expect(front('name: demo')).toEqual([at(1, 'frontmatter')]);
    expect(
      front('name: demo\ndescription: d\nallowed-tools: Bash\nhooks:\n  - x').map((x) => x.line),
    ).toEqual([4, 5]);
    expect(front('name: demo\ndescription: a: b')).toEqual([at(3, 'frontmatter')]);
    rmSync(skillPath(p));
    expect(found(p)).toEqual(expect.arrayContaining([at(1, 'frontmatter')]));
  });

  it('too-big: one file, the whole skill, too many files', () => {
    const p = project();
    writeFileSync(skillPath(p, 'big.md'), 'x'.repeat(101 * 1024));
    expect(found(p)).toEqual([at(1, 'too-big', 'skill/big.md')]);
    for (let i = 0; i < 4; i++) {
      writeFileSync(skillPath(p, `more${i}.md`), 'x'.repeat(99 * 1024));
    }
    expect(found(p).map((x) => x.file)).toContain('skill/SKILL.md');
    for (let i = 0; i < 520; i++) writeFileSync(skillPath(p, `n${i}.md`), 'x');
    expect(found(p).some((x) => x.message.includes('files; a skill may hold'))).toBe(true);
  });

  it('prints file:line rule message, and the test kit throws with the same', async () => {
    const p = project();
    const line = append(p, '`edit.clean`');
    expect(problemText(found(p)[0] as SkillProblem)).toMatch(
      new RegExp(`^skill/SKILL.md:${line} alias-used `),
    );
    await expect(assertOneSource({ root: p.root })).rejects.toThrow(/alias-used/);
  });
});

describe('fli-skill', () => {
  const run = (p: Project, ...argv: string[]) => {
    const lines: string[] = [];
    const code = runSkillCli(argv, { root: p.root, out: (l) => lines.push(l) });
    return { code, text: lines.join('\n') };
  };

  it('check, build and stamp from the repository root', () => {
    const p = project();
    expect(loadSkillProject(p.root).provenShapes).toEqual(['cut.list']);
    expect(run(p, 'check')).toEqual({ code: 0, text: 'skill is current.' });
    expect(run(p, 'stamp')).toEqual({ code: 0, text: 'Nothing is stale.' });

    const doc = structuredClone(p.options.manifest);
    (doc.methods.find((m) => m.name === 'cut.set') as { summary: string }).summary = 'Move it.';
    writeFileSync(path.join(p.root, 'api', 'openrpc.json'), openRpcText(doc));
    const stale = run(p, 'check');
    expect(stale.code).toBe(1);
    expect(stale.text).toContain('stamp-stale');
    expect(stale.text).toContain('--verbs cut.set');
    expect(run(p, 'build').code).toBe(0);

    const refused = run(p, 'stamp');
    expect(refused.code).toBe(1);
    expect(refused.text).toContain('Move one edge.');
    expect(refused.text).toContain('Move it.');
    expect(run(p, 'stamp', '--verbs=cut.list').code).toBe(1);
    expect(run(p, 'stamp', '--verbs', 'cut.set').code).toBe(0);
    expect(run(p, 'check').code).toBe(0);
  });

  it('shows a never-stamped verb', () => {
    const p = project();
    append(p, '`settings.get`');
    expect(run(p, 'stamp').text).toContain('(never stamped)');
  });

  it('exits 2 on a wrong command, 1 on a broken project', () => {
    const p = project(SKILL, { surprise: true });
    expect(run(p, 'nonsense').code).toBe(2);
    expect(run(p, 'check').code).toBe(1);
    writeFileSync(path.join(p.root, 'skill', 'skill.config.json'), '{');
    expect(run(p, 'check').text).toContain('skill.config.json');
  });
});

describe('the input of a manifest verb', () => {
  it('keeps a real field called input', () => {
    const doc = toOpenRpc({
      title: 'x',
      version: '1',
      servers: [],
      codes: CODES,
      capabilities: {
        'a.b': defineCapability({
          kind: 'query',
          sideEffects: 'read-only',
          idempotent: true,
          confirmationRequired: false,
          failureModes: [],
          description: 'One field.',
          input: z.object({ input: z.string() }),
          output: z.object({}),
        }),
      },
    });
    expect(toMcpTools(doc, { app: 'demo' }).tools[0]?.inputSchema['properties']).toEqual({
      input: { type: 'string' },
    });
  });
});
