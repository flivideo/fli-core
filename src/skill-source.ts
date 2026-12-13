import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { MCP_STOP_PERSON_ONLY } from './mcp-server.js';
import {
  failureNames,
  isAlias,
  isPersonOnly,
  mcpToolName,
  mcpToolsText,
  permissionLines,
  toMcpTools,
  wholeInput,
  type ManifestMethod,
} from './mcp-tools.js';
import { OpenRpcDocument, resultValueSchema } from './openrpc.js';
import {
  SKILL_CONFIG_FILE,
  SKILL_LOCK_FILE,
  parseFrontmatter,
  sha256,
  skillFiles,
  type SkillFileBytes,
} from './skill-files.js';

/**
 * One source for a served skill: the manifest. The verb reference, the tool list and one block of `SKILL.md` are
 * generated from it; the recipes are written by hand and CHECKED against it. A hand-written line that names a verb
 * that changed, vanished or became an old name fails the check.
 *
 * What the check cannot see: prose that describes a verb wrongly while its name and parameters still match, a wrong
 * order of steps, and wrong value types in an example (keys only). Facts about one verb belong in its contract
 * description; the prose holds recipes.
 */

export const SkillRule = z.enum([
  'generated-stale',
  'manifest-stale',
  'unknown-verb',
  'alias-used',
  'bad-example',
  'raw-route',
  'stamp-stale',
  'frontmatter',
  'too-big',
  'hand-skill',
]);
export type SkillRule = z.infer<typeof SkillRule>;

export const SkillProblem = z.object({
  file: z.string(),
  line: z.number().int().positive(),
  rule: SkillRule,
  message: z.string(),
});
export type SkillProblem = z.infer<typeof SkillProblem>;

/** What a person or agent last re-read the prose against: each mentioned verb's contract, and its fingerprint. */
export const SkillLock = z.object({
  schema: z.literal('skill-lock/1'),
  verbs: z.record(z.string(), z.object({ fingerprint: z.string(), contract: z.unknown() })),
});
export type SkillLock = z.infer<typeof SkillLock>;

/** `skill/skill.config.json`. Paths are relative to the app's repository root. */
export const SkillConfig = z.strictObject({
  app: z.string().regex(/^[a-z][a-z0-9-]*$/),
  manifest: z.string(),
  /**
   * The command (program, then arguments; no shell) that prints the manifest from the app's own verb source. With it,
   * `fli-skill build` writes the manifest and `check` fails when the committed file differs from what it prints: one
   * command for the whole chain, verb source → manifest → tools → skill.
   */
  manifestCommand: z.array(z.string().min(1)).min(1).optional(),
  /**
   * The app files gap records (`createMcpServer({ gaps })`): the served skill's first rule gains the gap sentence.
   * Off by default, so an app that only moves its pin builds the same skill.
   */
  gaps: z.boolean().optional(),
  /**
   * Only these verb families get a reference file and a row in the first skill's verb table (default: all). Use it
   * with `skills` to share a big app out over several served skills, each inside the size limits.
   */
  families: z.array(z.string().min(1)).min(1).optional(),
  /**
   * More served skills from the same app (one adapter, `createMcpServer({ extraSkills })`). Each is a folder of its own
   * (relative to the app's root) holding a `SKILL.md` named for it, with the same generated stop rule and a verb
   * reference for the `families` it covers (all families when absent). Built, checked and stamped with the first.
   */
  skills: z
    .array(
      z.strictObject({
        name: z.string().regex(/^[a-z][a-z0-9-]*$/),
        dir: z.string().min(1),
        families: z.array(z.string().min(1)).min(1).optional(),
      }),
    )
    .default([]),
  /**
   * Hand-written skills outside the served ones (a plugin's `SKILL.md`, a folder relative to the app's root): checked
   * for verb names that do not exist or are old names. A folder that is not there is a failure, not a pass: a check
   * that cannot read what it checks must not look like success.
   */
  handSkills: z.array(z.string().min(1)).default([]),
  toolsOut: z.string(),
  /** A JSON list of verbs whose result shape a test proved. */
  provenShapes: z.string().optional(),
  /** Backticked `family.name` words that are not verbs, such as `settings.json`. */
  notVerbs: z.array(z.string()).default([]),
  /** Other apps' verbs written without their app prefix. Prefer `flitools:audio.clean` in the prose. */
  foreignVerbs: z.record(z.string(), z.array(z.string())).default({}),
  /** Web routes the prose may name although the manifest cannot vouch for them. */
  allowRoutes: z.array(z.string()).default([]),
});
export type SkillConfig = z.infer<typeof SkillConfig>;

export type SkillOptions = {
  app: string;
  /** The app's repository root, where `manifestCommand` runs. */
  root?: string;
  /** The committed manifest file; with `manifestCommand`, checked against what the command prints. */
  manifestFile?: string;
  manifestCommand?: string[];
  /** The first rule also says a refusal or a missing tool is a gap (`skill.config.json` `gaps`). */
  gaps?: boolean;
  /** The skill's own name, in its front matter and its URI: default the app's. */
  name?: string;
  /** Only these verb families get a reference file and a row in the verb table. Default: all. */
  families?: string[];
  manifest: OpenRpcDocument;
  /** The skill folder. */
  dir: string;
  notVerbs?: string[];
  foreignVerbs?: Record<string, string[]>;
  allowRoutes?: string[];
  /** Where the generated tool list goes; absent = no tool list is built or checked. */
  toolsFile?: string;
  /** The app's other served skills (`skill.config.json` `skills`), each built and checked as this one is. */
  more?: SkillOptions[];
  /** Hand-written skill folders checked for old or unknown verb names. */
  handSkills?: string[];
  provenShapes?: string[];
};

export const GENERATED_MARK = '<!-- generated by fli-skill build: do not edit -->';
export const BLOCK_BEGIN = '<!-- verbs:begin -->';
export const BLOCK_END = '<!-- verbs:end -->';
export const STOP_BEGIN = '<!-- stop:begin -->';
export const STOP_END = '<!-- stop:end -->';

/** The first rule of every served skill, written by `build` above any hand-written text. */
const STOP_BLOCK = [
  STOP_BEGIN,
  '## First rule: a refusal ends the job',
  '',
  `If any call is refused \`forbidden\`: ${MCP_STOP_PERSON_ONLY}.`,
  '',
  'That ends the whole job, not only that call. Another way means any of these: the same verb without the refused',
  'input, a sibling verb, a command line, a file edit, another app. Say what was refused and why, then wait.',
  '',
  'Asked to force (force, overwrite, or any person-only input): say so and stop; never drop the input and do it anyway.',
  STOP_END,
];

/** Added above the end mark for an app that files gap records (`"gaps": true`), so an old pin builds the same bytes. */
const GAP_LINES = [
  '',
  'A refusal, or a tool this app does not have, is a gap, not a puzzle. The answer says whether a gap record was filed;',
  'either way tell the user what was refused or missing, why, and what would fix it, then wait.',
  'If the job needs something no tool here covers, call `gap_record` (what, why, fix: short plain sentences, nothing',
  'copied from an input or a result), then stop. Never do the job another way.',
];

const SKILL_FILE_LIMIT = 100 * 1024;
const SKILL_TOTAL_LIMIT = 400 * 1024;
const SKILL_COUNT_LIMIT = 512;

const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};
const field = (m: ManifestMethod, key: string): unknown => record(m)[key];
const byName = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const familyOfMethod = (m: ManifestMethod): string => m.name.split('.')[0] as string;

// ── generating ───────────────────────────────────────────────────────────────────────────────────────────────────────

function typeOf(schema: unknown): string {
  const s = record(schema);
  if (Array.isArray(s['enum'])) return s['enum'].map((v) => JSON.stringify(v)).join(' or ');
  if ('const' in s) return JSON.stringify(s['const']);
  const any = s['anyOf'] ?? s['oneOf'];
  if (Array.isArray(any)) return [...new Set(any.map(typeOf))].join(' or ');
  if (s['type'] === 'array') return `list of ${typeOf(s['items'])}`;
  if (Array.isArray(s['type'])) return s['type'].join(' or ');
  return typeof s['type'] === 'string' ? s['type'] : 'any';
}

const cell = (text: string): string => text.replace(/\r?\n/g, ' ').replaceAll('|', '\\|');

function verbSection(m: ManifestMethod): string {
  const how = isAlias(m)
    ? 'No tool: an old name, kept for older callers.'
    : isPersonOnly(m)
      ? 'No tool: person only.'
      : `Tool: \`${mcpToolName(m.name)}\``;
  const traits = [
    field(m, 'x-side-effects'),
    field(m, 'x-expected-duration') === 'slow' ? 'slow' : undefined,
    field(m, 'x-confirmation-required') === true ? 'asks a person first' : undefined,
  ].filter((t) => typeof t === 'string');
  const parameters =
    m.params.length === 0
      ? ['No parameters.']
      : [
          '| Parameter | Required | Type | What it is |',
          '|---|---|---|---|',
          ...m.params.map((p) => {
            const summary = record(p)['summary'] ?? record(p.schema)['description'] ?? '';
            return `| \`${p.name}\` | ${p.required ? 'yes' : 'no'} | ${cell(typeOf(p.schema))} | ${cell(String(summary))} |`;
          }),
        ];
  const refusals = failureNames(m);
  return [
    `## ${m.name}`,
    '',
    how,
    '',
    m.summary,
    '',
    ...(traits.length > 0 ? [`Effects: ${traits.join(', ')}.`, ''] : []),
    ...permissionLines(m).flatMap((l) => [l, '']),
    ...parameters,
    ...(refusals.length > 0 ? ['', `Refusals: ${refusals.join(', ')}`] : []),
  ].join('\n');
}

function families(doc: OpenRpcDocument, only?: readonly string[]): [string, ManifestMethod[]][] {
  const found = new Map<string, ManifestMethod[]>();
  for (const m of [...doc.methods].sort((a, b) => byName(a.name, b.name))) {
    const family = familyOfMethod(m);
    if (only && !only.includes(family)) continue;
    found.set(family, [...(found.get(family) ?? []), m]);
  }
  return [...found].sort(([a], [b]) => byName(a, b));
}

/** A family's reference file stays under this; a bigger family is split into parts (the limit is 100 KB a file). */
const PART_LIMIT = 80 * 1024;

const referenceText = (title: string, sections: string[]): string =>
  `${[GENERATED_MARK, title, '', sections.join('\n\n')].join('\n')}\n`;

/**
 * The verb reference, one file per family: path inside the skill folder → text. A family too big for one file becomes an
 * index (`reference/<family>.md`, listing its verbs by part) and `reference/<family>-part-N.md` files, each under 80 KB.
 */
export function renderVerbReference(
  doc: OpenRpcDocument,
  only?: readonly string[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [family, methods] of families(doc, only)) {
    const title = `# The ${family} verbs`;
    const sections = methods.map(verbSection);
    if (Buffer.byteLength(referenceText(title, sections)) <= PART_LIMIT) {
      out[`reference/${family}.md`] = referenceText(title, sections);
      continue;
    }
    const parts: { from: number; to: number; sections: string[] }[] = [];
    let size = 0;
    sections.forEach((section, i) => {
      const bytes = Buffer.byteLength(section) + 2;
      const last = parts[parts.length - 1];
      if (!last || size + bytes > PART_LIMIT) {
        parts.push({ from: i, to: i, sections: [section] });
        size = bytes;
      } else {
        last.to = i;
        last.sections.push(section);
        size += bytes;
      }
    });
    parts.forEach((part, n) => {
      out[`reference/${family}-part-${n + 1}.md`] = referenceText(
        `# The ${family} verbs, part ${n + 1} of ${parts.length}`,
        part.sections,
      );
    });
    out[`reference/${family}.md`] = referenceText(title, [
      `${methods.length} verbs, split over ${parts.length} files to keep each one small. Read only the part that holds the verb.`,
      [
        '| Part | Verbs |',
        '|---|---|',
        ...parts.map(
          (p, n) =>
            `| [reference/${family}-part-${n + 1}.md](${family}-part-${n + 1}.md) | \`${methods[p.from]?.name}\` to \`${methods[p.to]?.name}\` (${p.sections.length}) |`,
        ),
      ].join('\n'),
      ['Verbs:', ...methods.map((m) => `- \`${m.name}\``)].join('\n'),
    ]);
  }
  return out;
}

function verbsBlock(doc: OpenRpcDocument, only?: readonly string[]): string {
  const all = families(doc, only);
  return [
    BLOCK_BEGIN,
    `${all.reduce((n, [, m]) => n + m.length, 0)} verbs. The verb \`family.name\` is the tool \`family_name\`.`,
    '',
    '| Family | Verbs | Reference |',
    '|---|--:|---|',
    ...all.map(([f, m]) => `| ${f} | ${m.length} | [reference/${f}.md](reference/${f}.md) |`),
    BLOCK_END,
  ].join('\n');
}

/** Where a generated block sits, as line indexes, or null. */
function blockRange(
  lines: readonly string[],
  begin: string = BLOCK_BEGIN,
  end: string = BLOCK_END,
): { from: number; to: number } | null {
  const from = lines.findIndex((l) => l.trim() === begin);
  const to = lines.findIndex((l, i) => i > from && l.trim() === end);
  return from >= 0 && to > from ? { from, to } : null;
}

const blank = (line: string | undefined): boolean => line !== undefined && line.trim() === '';

/** `SKILL.md` with the stop rule where it belongs: after the front matter and the title, before everything else. */
function withStopRule(lines: readonly string[], gaps: boolean): string[] {
  const out = [...lines];
  const old = blockRange(out, STOP_BEGIN, STOP_END);
  if (old) out.splice(old.from, old.to - old.from + (blank(out[old.to + 1]) ? 2 : 1));
  const closing =
    out[0]?.trim() === '---' ? out.findIndex((l, i) => i > 0 && l.trim() === '---') : -1;
  let at = closing + 1;
  while (blank(out[at])) at += 1;
  if (out[at]?.startsWith('# ')) {
    at += 1;
    while (blank(out[at])) at += 1;
  }
  const before = at > 0 && !blank(out[at - 1]) ? [''] : [];
  const block = gaps ? [...STOP_BLOCK.slice(0, -1), ...GAP_LINES, STOP_END] : STOP_BLOCK;
  out.splice(at, 0, ...before, ...block, '');
  return out;
}

const readText = (file: string): string | null =>
  existsSync(file) ? readFileSync(file, 'utf8') : null;

/**
 * Everything `build` writes, as path (relative to the skill folder) → text: the reference files, `SKILL.md` with the
 * stop rule first and its verb block refreshed (left out when it is missing) and the tool list.
 */
export function buildSkill(o: SkillOptions): Record<string, string> {
  const out: Record<string, string> = renderVerbReference(o.manifest, o.families);
  const skill = readText(path.join(o.dir, 'SKILL.md'));
  if (skill !== null) {
    const lines = skill.split('\n');
    const range = blockRange(lines);
    if (range) {
      lines.splice(
        range.from,
        range.to - range.from + 1,
        ...verbsBlock(o.manifest, o.families).split('\n'),
      );
    }
    out['SKILL.md'] = withStopRule(lines, o.gaps === true).join('\n');
  }
  if (o.toolsFile) {
    // The tool list is the whole app's, built once with the first skill: a later skill adds none.
    out[path.relative(o.dir, o.toolsFile)] = mcpToolsText(
      toMcpTools(o.manifest, {
        app: o.app,
        ...(o.provenShapes ? { provenShapes: o.provenShapes } : {}),
      }),
    );
  }
  return out;
}

/** Generated reference files on disk that no build makes any more. */
function orphans(files: SkillFileBytes[], built: Record<string, string>): string[] {
  return files
    .filter((f) => !Object.hasOwn(built, f.path))
    .filter((f) => f.bytes.toString('utf8').startsWith(GENERATED_MARK))
    .map((f) => f.path);
}

/** The app's served skills: the first, then each of `more`. */
export const skillsOf = (o: SkillOptions): SkillOptions[] => [o, ...(o.more ?? [])];

/**
 * Write what `buildSkill` makes, for this skill and the app's other served skills, and remove generated files that are
 * no longer made. Returns the paths changed (a later skill's are prefixed with its folder's name).
 */
export function writeSkill(o: SkillOptions): string[] {
  return skillsOf(o).flatMap((skill, i) =>
    writeOne(skill).map((file) => (i === 0 ? file : `${path.basename(skill.dir)}/${file}`)),
  );
}

function writeOne(o: SkillOptions): string[] {
  const built = buildSkill(o);
  const changed: string[] = [];
  for (const [relative, text] of Object.entries(built)) {
    const file = path.resolve(o.dir, relative);
    const now = readText(file);
    if (now === text) continue;
    if (now !== null && relative.startsWith('reference/') && !now.startsWith(GENERATED_MARK)) {
      throw new Error(`${relative} was written by hand: rename it, build writes that file`);
    }
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
    changed.push(relative);
  }
  for (const relative of orphans(skillFiles(o.dir), built)) {
    rmSync(path.join(o.dir, relative));
    changed.push(relative);
  }
  return changed;
}

// ── reading the hand-written text ────────────────────────────────────────────────────────────────────────────────────

type Line = { file: string; line: number; text: string };
type Example = { file: string; line: number; lines: string[] };
type Prose = { lines: Line[]; spans: Line[]; examples: Example[] };

/** The files a person wrote: `SKILL.md` outside the generated block, and any text file `build` did not write. */
function proseOf(files: SkillFileBytes[], built: Record<string, string>): Prose {
  const prose: Prose = { lines: [], spans: [], examples: [] };
  const lost = new Set(orphans(files, built));
  for (const file of files) {
    if (file.path !== 'SKILL.md' && (Object.hasOwn(built, file.path) || lost.has(file.path))) {
      continue;
    }
    const lines = file.bytes.toString('utf8').split(/\r?\n/);
    const blocks =
      file.path === 'SKILL.md' ? [blockRange(lines), blockRange(lines, STOP_BEGIN, STOP_END)] : [];
    let fence: string | null = null;
    let example: Example | null = null;
    lines.forEach((text, index) => {
      if (blocks.some((b) => b && index >= b.from && index <= b.to)) return;
      const at = { file: file.path, line: index + 1, text };
      prose.lines.push(at);
      const mark = /^\s*(`{3,}|~{3,})\s*([\w-]*)/.exec(text);
      if (fence !== null) {
        if (mark && (mark[1] as string).startsWith(fence) && text.trim() === (mark[1] as string)) {
          fence = null;
          example = null;
        } else example?.lines.push(text);
      } else if (mark) {
        fence = mark[1] as string;
        if (mark[2] === 'call') {
          example = { file: file.path, line: index + 2, lines: [] };
          prose.examples.push(example);
        }
      } else {
        for (const span of text.matchAll(/`([^`]+)`/g)) {
          prose.spans.push({ ...at, text: span[1] as string });
        }
      }
    });
  }
  return prose;
}

/** A span that starts with `family.verb`: the whole span, or followed by its input. */
const VERB_AT_START = /^([a-z][a-z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+)(?=$|[\s({])/;
const RAW_ROUTE = /\b(?:GET|POST|PUT|PATCH|DELETE)\s+(\S*\/api\/\S*)/;
const CURL = /\bcurl\s/;

type Mention = { file: string; line: number };
type Reading = { problems: SkillProblem[]; mentions: Map<string, Mention> };

function readProse(o: SkillOptions, files: SkillFileBytes[], built: Record<string, string>) {
  const prefix = path.basename(o.dir);
  const reading: Reading = { problems: [], mentions: new Map() };
  const methods = new Map(o.manifest.methods.map((m) => [m.name, m]));
  const known = new Set(o.manifest.methods.map(familyOfMethod));
  const excused = new Set([...(o.notVerbs ?? []), ...Object.values(o.foreignVerbs ?? {}).flat()]);
  const add = (at: Mention, rule: SkillRule, message: string) =>
    reading.problems.push({ file: `${prefix}/${at.file}`, line: at.line, rule, message });
  const mention = (name: string, at: Mention, m: ManifestMethod) => {
    if (isAlias(m)) add(at, 'alias-used', `${name} is an old name, kept only for older callers`);
    else if (!reading.mentions.has(name)) {
      reading.mentions.set(name, { file: at.file, line: at.line });
    }
  };
  const prose = proseOf(files, built);
  for (const span of prose.spans) {
    const name = VERB_AT_START.exec(span.text)?.[1];
    if (name === undefined || excused.has(name)) continue;
    const method = methods.get(name);
    if (method) mention(name, span, method);
    else if (known.has(name.split('.')[0] as string)) {
      add(
        span,
        'unknown-verb',
        `${name} is not a verb of ${o.app} (another app's verb is written app:${name})`,
      );
    }
  }
  for (const example of prose.examples) {
    const first = example.lines.findIndex((l) => l.trim() !== '');
    const at = { file: example.file, line: example.line + Math.max(first, 0) };
    const name = first < 0 ? '' : (example.lines[first] as string).trim();
    const method = methods.get(name);
    if (!method) {
      add(
        at,
        'bad-example',
        name === '' ? 'an empty call block' : `${name} is not a verb of ${o.app}`,
      );
      continue;
    }
    mention(name, at, method);
    const body = example.lines.slice(first + 1).join('\n');
    let input: unknown = {};
    try {
      if (body.trim() !== '') input = JSON.parse(body);
    } catch {
      add(at, 'bad-example', `${name}: the input is not JSON`);
      continue;
    }
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      add(at, 'bad-example', `${name}: the input is not a JSON object`);
      continue;
    }
    if (wholeInput(method)) continue;
    const names = new Set(method.params.map((p) => p.name));
    for (const key of Object.keys(input).filter((k) => !names.has(k))) {
      const found = example.lines.findIndex((l, i) => i > first && l.includes(`"${key}"`));
      add(
        found < 0 ? at : { file: at.file, line: example.line + found },
        'bad-example',
        `${name} has no parameter "${key}"`,
      );
    }
    for (const p of method.params.filter((q) => q.required && !Object.hasOwn(input, q.name))) {
      add(at, 'bad-example', `${name} needs "${p.name}"`);
    }
  }
  for (const line of prose.lines) {
    const route = RAW_ROUTE.exec(line.text)?.[1];
    const allowed = (text: string) => (o.allowRoutes ?? []).some((r) => text.includes(r));
    if ((route !== undefined && !allowed(route)) || (CURL.test(line.text) && !allowed(line.text))) {
      add(line, 'raw-route', 'prose names a web route or curl: name the verb instead');
    }
  }
  return reading;
}

// ── stamps ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The part of a verb a recipe depends on: what it says, takes, answers, and who may call it. */
export function contractOf(method: ManifestMethod): Record<string, unknown> {
  return {
    description: method.summary,
    params: method.params.map((p) => ({
      name: p.name,
      required: p.required,
      description: record(p)['summary'],
      schema: p.schema,
    })),
    result: resultValueSchema(method),
    humanOnly: method['x-human-only'],
    permission: field(method, 'x-permission'),
  };
}

/** JSON with every object's keys sorted, so key order never changes a fingerprint. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value !== 'object' || value === null) return JSON.stringify(value) ?? 'null';
  return `{${Object.entries(value)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => byName(a, b))
    .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
    .join(',')}}`;
}

export const verbFingerprint = (method: ManifestMethod): string =>
  sha256(canonical(contractOf(method)));

function readLock(dir: string): SkillLock {
  const text = readText(path.join(dir, SKILL_LOCK_FILE));
  if (text === null) return { schema: 'skill-lock/1', verbs: {} };
  return SkillLock.parse(JSON.parse(text));
}

/** A verb the prose mentions whose contract is not the one the prose was last read against. */
export const StaleStamp = z.object({
  verb: z.string(),
  file: z.string(),
  line: z.number().int(),
  /** The contract as last stamped; null when the verb was never stamped. */
  old: z.string().nullable(),
  new: z.string(),
});
export type StaleStamp = z.infer<typeof StaleStamp>;

const contractText = (contract: unknown): string => JSON.stringify(contract, null, 2);

function staleOf(o: SkillOptions, mentions: Map<string, Mention>, lock: SkillLock): StaleStamp[] {
  const methods = new Map(o.manifest.methods.map((m) => [m.name, m]));
  return [...mentions]
    .sort(([a], [b]) => byName(a, b))
    .flatMap(([verb, at]) => {
      const method = methods.get(verb) as ManifestMethod;
      const held = Object.hasOwn(lock.verbs, verb) ? lock.verbs[verb] : undefined;
      if (held?.fingerprint === verbFingerprint(method)) return [];
      return [
        {
          verb,
          ...at,
          old: held ? contractText(held.contract) : null,
          new: contractText(contractOf(method)),
        },
      ];
    });
}

export function staleStamps(o: SkillOptions): StaleStamp[] {
  const { mentions } = readProse(o, skillFiles(o.dir), buildSkill(o));
  return staleOf(o, mentions, readLock(o.dir));
}

/**
 * Record that the prose has been re-read against these verbs. `verbs` must name exactly the stale ones, so nobody
 * stamps a change without having seen which verbs changed. Writes `skill.lock.json` and returns it.
 */
export function stampSkill(o: SkillOptions, verbs: string[]): SkillLock {
  const { mentions } = readProse(o, skillFiles(o.dir), buildSkill(o));
  const stale = staleOf(o, mentions, readLock(o.dir)).map((s) => s.verb);
  const named = [...new Set(verbs)].sort(byName);
  if (stale.length === 0 || named.join(',') !== stale.join(',')) {
    throw new Error(
      stale.length === 0
        ? 'Nothing is stale, so there is nothing to stamp.'
        : `Name exactly the stale verbs: --verbs ${stale.join(',')}`,
    );
  }
  const methods = new Map(o.manifest.methods.map((m) => [m.name, m]));
  const lock: SkillLock = {
    schema: 'skill-lock/1',
    verbs: Object.fromEntries(
      [...mentions.keys()].sort(byName).map((verb) => {
        const method = methods.get(verb) as ManifestMethod;
        return [verb, { fingerprint: verbFingerprint(method), contract: contractOf(method) }];
      }),
    ),
  };
  writeFileSync(path.join(o.dir, SKILL_LOCK_FILE), `${JSON.stringify(lock, null, 2)}\n`);
  return lock;
}

// ── the check ────────────────────────────────────────────────────────────────────────────────────────────────────────

function firstDifference(a: string, b: string): number {
  const left = a.split('\n');
  const right = b.split('\n');
  const at = left.findIndex((l, i) => l !== right[i]);
  return (at < 0 ? left.length : at) + 1;
}

function frontmatterProblems(o: SkillOptions, add: (line: number, message: string) => void): void {
  const text = readText(path.join(o.dir, 'SKILL.md'));
  if (text === null) return add(1, 'SKILL.md is missing');
  let front: Record<string, unknown>;
  try {
    front = parseFrontmatter(text);
  } catch (error) {
    const message = (error as Error).message;
    return add(Number(/^line (\d+)/.exec(message)?.[1] ?? 1), message);
  }
  const lineOf = (key: string) =>
    Math.max(text.split('\n').findIndex((l) => l.startsWith(`${key}:`)) + 1, 1);
  const named = o.name ?? o.app;
  if (front['name'] !== named) add(lineOf('name'), `"name" must be "${named}"`);
  const description = front['description'];
  if (typeof description !== 'string' || description.trim() === '') {
    add(lineOf('description'), '"description" is missing');
  }
  for (const key of ['allowed-tools', 'hooks']) {
    if (Object.hasOwn(front, key)) add(lineOf(key), `a served skill may not carry "${key}"`);
  }
}

/** What the app's own generator prints for its manifest (the text to commit). Throws with the command's own words. */
export function generatedManifest(o: SkillOptions): string {
  const [program, ...args] = o.manifestCommand ?? [];
  if (!program) throw new Error('no manifestCommand in skill.config.json');
  try {
    const text = execFileSync(program, args, {
      cwd: o.root ?? process.cwd(),
      encoding: 'utf8',
      timeout: 120_000,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return text.endsWith('\n') ? text : `${text}\n`;
  } catch (error) {
    const said = String((error as { stderr?: unknown }).stderr ?? '').trim();
    throw new Error(`manifestCommand (${program}) failed: ${said || (error as Error).message}`, {
      cause: error,
    });
  }
}

/** Write the manifest the generator prints, if it differs. Returns true when the file changed. */
export function writeManifest(o: SkillOptions): boolean {
  if (!o.manifestFile) return false;
  const text = generatedManifest(o);
  if (readText(o.manifestFile) === text) return false;
  mkdirSync(path.dirname(o.manifestFile), { recursive: true });
  writeFileSync(o.manifestFile, text);
  return true;
}

/**
 * Every way the app's skills have drifted from the manifest. An empty list means they have not. Covers every served
 * skill, and the hand-written ones the app lists (`handSkills`), which are held to fewer rules: a verb name must
 * exist and must not be an old name (their recipes, routes and stamps are their own).
 */
export function checkSkill(o: SkillOptions): SkillProblem[] {
  return [
    ...skillsOf(o).flatMap(checkOne),
    ...(o.handSkills ?? []).flatMap((folder) => checkHandSkill(o, folder)),
  ];
}

const HAND_RULES: ReadonlySet<SkillRule> = new Set(['unknown-verb', 'alias-used', 'bad-example']);

function checkHandSkill(o: SkillOptions, folder: string): SkillProblem[] {
  const dir = path.resolve(o.root ?? process.cwd(), folder);
  const shown = path.basename(dir);
  if (!existsSync(dir)) {
    return [
      {
        file: folder,
        line: 1,
        rule: 'hand-skill',
        message: 'not found here, so it was not checked',
      },
    ];
  }
  const files = skillFiles(dir).filter((f) => f.path.endsWith('.md'));
  if (!files.some((f) => f.path === 'SKILL.md')) {
    return [
      { file: `${shown}/SKILL.md`, line: 1, rule: 'hand-skill', message: 'SKILL.md is missing' },
    ];
  }
  return readProse({ ...o, dir }, files, {}).problems.filter((p) => HAND_RULES.has(p.rule));
}

function checkOne(o: SkillOptions): SkillProblem[] {
  const prefix = path.basename(o.dir);
  const files = existsSync(o.dir) ? skillFiles(o.dir) : [];
  const problems: SkillProblem[] = [];
  const add = (file: string, line: number, rule: SkillRule, message: string) =>
    problems.push({ file, line, rule, message });

  frontmatterProblems(o, (line, message) =>
    add(`${prefix}/SKILL.md`, line, 'frontmatter', message),
  );

  if (o.manifestCommand && o.manifestFile) {
    const shownManifest = path.relative(o.root ?? process.cwd(), o.manifestFile);
    try {
      const now = readText(o.manifestFile);
      const text = generatedManifest(o);
      if (now !== text) {
        add(
          shownManifest,
          now === null ? 1 : firstDifference(now, text),
          'manifest-stale',
          now === null
            ? 'missing: run fli-skill build'
            : 'differs from what the verb source generates: run fli-skill build',
        );
      }
    } catch (error) {
      add(shownManifest, 1, 'manifest-stale', (error as Error).message);
    }
  }

  const built = buildSkill(o);
  const shown = (relative: string) => path.join(prefix, relative);
  for (const [relative, text] of Object.entries(built)) {
    const now = readText(path.resolve(o.dir, relative));
    if (now === text) continue;
    add(
      shown(relative),
      now === null ? 1 : firstDifference(now, text),
      'generated-stale',
      now === null
        ? 'missing: run fli-skill build'
        : 'differs from a fresh build: run fli-skill build',
    );
  }
  const main = files.find((f) => f.path === 'SKILL.md')?.bytes.toString('utf8');
  if (main !== undefined && !blockRange(main.split('\n'))) {
    add(
      `${prefix}/SKILL.md`,
      1,
      'generated-stale',
      `no ${BLOCK_BEGIN} … ${BLOCK_END} block for the verb list`,
    );
  }
  for (const relative of orphans(files, built)) {
    add(shown(relative), 1, 'generated-stale', 'no longer generated: run fli-skill build');
  }

  const reading = readProse(o, files, built);
  problems.push(...reading.problems);
  for (const stale of staleOf(o, reading.mentions, readLock(o.dir))) {
    add(
      `${prefix}/${stale.file}`,
      stale.line,
      'stamp-stale',
      stale.old === null
        ? `${stale.verb} is mentioned and was never stamped: re-read the prose, then fli-skill stamp`
        : `${stale.verb} changed since the prose was stamped: re-read it, then fli-skill stamp`,
    );
  }

  let total = 0;
  for (const file of files) {
    total += file.bytes.length;
    if (file.bytes.length > SKILL_FILE_LIMIT) {
      add(shown(file.path), 1, 'too-big', `${file.bytes.length} bytes; a file may be 100 KB`);
    }
  }
  if (total > SKILL_TOTAL_LIMIT) {
    add(`${prefix}/SKILL.md`, 1, 'too-big', `the skill is ${total} bytes; it may be 400 KB`);
  }
  if (files.length > SKILL_COUNT_LIMIT) {
    add(
      `${prefix}/SKILL.md`,
      1,
      'too-big',
      `${files.length} files; a skill may hold ${SKILL_COUNT_LIMIT}`,
    );
  }
  return problems;
}

/** One problem as the command line prints it: `file:line rule message`. */
export const problemText = (p: SkillProblem): string =>
  `${p.file}:${p.line} ${p.rule} ${p.message}`;

const ProvenShapes = z.array(z.string());

const readJson = (file: string): unknown => {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as unknown;
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
};

/** An app repository's skill, from its `skill/skill.config.json`. */
export function loadSkillProject(root: string): SkillOptions {
  const dir = path.resolve(root, 'skill');
  const config = SkillConfig.parse(readJson(path.join(dir, SKILL_CONFIG_FILE)));
  for (const skill of config.skills) {
    const inside = path.relative(dir, path.resolve(root, skill.dir));
    if (!inside.startsWith('..') && !path.isAbsolute(inside)) {
      throw new Error(
        `skills "${skill.name}": its folder must not be inside ${path.basename(dir)}/`,
      );
    }
  }
  const proven = config.provenShapes ? path.resolve(root, config.provenShapes) : null;
  // Checked, then used as read: parsing would drop fields the schema does not name (a fence's `state`).
  const manifest = readJson(path.resolve(root, config.manifest)) as OpenRpcDocument;
  OpenRpcDocument.parse(manifest);
  return {
    app: config.app,
    root: path.resolve(root),
    manifestFile: path.resolve(root, config.manifest),
    ...(config.manifestCommand ? { manifestCommand: config.manifestCommand } : {}),
    ...(config.gaps ? { gaps: true } : {}),
    ...(config.families ? { families: config.families } : {}),
    manifest,
    dir,
    ...(config.handSkills.length > 0 ? { handSkills: config.handSkills } : {}),
    ...(config.skills.length > 0
      ? {
          more: config.skills.map((skill) => ({
            app: config.app,
            name: skill.name,
            root: path.resolve(root),
            ...(skill.families ? { families: skill.families } : {}),
            ...(config.gaps ? { gaps: true } : {}),
            manifest,
            dir: path.resolve(root, skill.dir),
            notVerbs: config.notVerbs,
            foreignVerbs: config.foreignVerbs,
            allowRoutes: config.allowRoutes,
            provenShapes: [],
          })),
        }
      : {}),
    notVerbs: config.notVerbs,
    foreignVerbs: config.foreignVerbs,
    allowRoutes: config.allowRoutes,
    toolsFile: path.resolve(root, config.toolsOut),
    provenShapes: proven && existsSync(proven) ? ProvenShapes.parse(readJson(proven)) : [],
  };
}
