import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * The files of a skill folder as they are served and checked, and the front of `SKILL.md`. Both the drift check and
 * the MCP server read through here, so what is checked is what is served.
 */

/** Build metadata that lives in the skill folder and is not part of the skill: never served, never counted. */
export const SKILL_CONFIG_FILE = 'skill.config.json';
export const SKILL_LOCK_FILE = 'skill.lock.json';
const NOT_SERVED = new Set([SKILL_CONFIG_FILE, SKILL_LOCK_FILE]);

export type SkillFileBytes = {
  /** Path inside the skill folder, with `/`. */
  path: string;
  bytes: Buffer;
};

/** Every served file, sorted by path with `SKILL.md` first. Hidden files, the config and the lock are not served. */
export function skillFiles(dir: string): SkillFileBytes[] {
  const found: SkillFileBytes[] = [];
  const walk = (relative: string): void => {
    for (const entry of readdirSync(path.join(dir, relative), { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const rel = relative === '' ? entry.name : `${relative}/${entry.name}`;
      if (entry.isDirectory()) walk(rel);
      else if (entry.isFile() && !(relative === '' && NOT_SERVED.has(entry.name))) {
        found.push({ path: rel, bytes: readFileSync(path.join(dir, rel)) });
      }
    }
  };
  walk('');
  const key = (p: string) => (p === 'SKILL.md' ? '' : p);
  return found.sort((a, b) => (key(a.path) < key(b.path) ? -1 : 1));
}

export const sha256 = (bytes: Buffer | string): string =>
  `sha256:${createHash('sha256').update(bytes).digest('hex')}`;

export type Frontmatter = Record<string, unknown>;

function scalar(raw: string, line: number): unknown {
  const text = raw.trim();
  const fail = (why: string): never => {
    throw new Error(`line ${line}: ${why}`);
  };
  if (text.startsWith('"')) {
    try {
      return JSON.parse(text) as string;
    } catch {
      return fail('a double-quoted value must be one line with JSON escapes');
    }
  }
  if (text.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(text)) return fail('unclosed single-quoted value');
    return text.slice(1, -1).replaceAll("''", "'");
  }
  if (text === '[]') return [];
  if (text === '{}') return {};
  if (/^[[{&*!%@`|>?#,]|^- /.test(text) || /:(\s|$)|\s#/.test(text)) {
    return fail('quote this value (or use a ">" block)');
  }
  if (/^(true|True|TRUE)$/.test(text)) return true;
  if (/^(false|False|FALSE)$/.test(text)) return false;
  if (text === '' || /^(null|Null|NULL|~)$/.test(text)) return null;
  if (/^[-+]?(\d+|(\d+\.\d*|\.\d+)([eE][-+]?\d+)?|\d+[eE][-+]?\d+)$/.test(text))
    return Number(text);
  return text;
}

/** A `>` (folded) or `|` (literal) block: its indented lines, joined and chomped as YAML does. */
function blockScalar(style: string, lines: string[]): string {
  const indent = Math.min(
    ...lines.filter((l) => l.trim() !== '').map((l) => l.length - l.trimStart().length),
  );
  const body = lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0));
  while (body.length > 0 && body[body.length - 1]?.trim() === '') body.pop();
  let text = '';
  if (style.startsWith('|')) text = body.join('\n');
  else {
    // Folded: a line break between two plain lines is a space; a blank line is one break; indented lines keep theirs.
    let previous: string | null = null;
    let blanks = 0;
    for (const l of body) {
      if (l === '') {
        blanks++;
        continue;
      }
      if (previous !== null) {
        const kept = /^\s/.test(l) || /^\s/.test(previous);
        if (blanks === 0) text += kept ? '\n' : ' ';
        else text += '\n'.repeat(blanks + (kept ? 1 : 0));
      } else text += '\n'.repeat(blanks);
      text += l;
      previous = l;
      blanks = 0;
    }
  }
  return style.endsWith('-') || text === '' ? text : `${text}\n`;
}

/**
 * The YAML at the top of a `SKILL.md`, read strictly: `key: value`, quoted values, `>` and `|` blocks, and one level
 * of list or map. Anything else throws, because a host compares what is served with its own reading of the file.
 */
export function parseFrontmatter(markdown: string): Frontmatter {
  const unmarked = markdown.charCodeAt(0) === 0xfeff ? markdown.slice(1) : markdown;
  const lines = unmarked.split(/\r?\n/);
  if (lines[0] !== '---') throw new Error('line 1: the file does not start with "---"');
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error('line 1: the front matter is not closed with "---"');
  const out: Frontmatter = {};
  let i = 1;
  while (i < end) {
    const line = lines[i] as string;
    if (line.trim() === '' || line.startsWith('#')) {
      i++;
      continue;
    }
    const match = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/.exec(line);
    if (!match) throw new Error(`line ${i + 1}: expected "key: value"`);
    const key = match[1] as string;
    if (Object.hasOwn(out, key)) throw new Error(`line ${i + 1}: "${key}" is there twice`);
    const value = (match[2] ?? '').trim();
    const at = i + 1;
    const nested: string[] = [];
    i++;
    while (i < end && (/^\s/.test(lines[i] as string) || lines[i] === '')) {
      nested.push(lines[i] as string);
      i++;
    }
    const content = nested.filter((l) => l.trim() !== '');
    if (/^[>|]-?$/.test(value)) out[key] = blockScalar(value, nested);
    else if (value !== '') {
      if (content.length > 0) throw new Error(`line ${at}: use a ">" block for a long value`);
      out[key] = scalar(value, at);
    } else if (content.length === 0) out[key] = null;
    else out[key] = collection(content, at);
  }
  return out;
}

function collection(lines: string[], at: number): unknown {
  const first = lines[0] as string;
  const indent = first.length - first.trimStart().length;
  const flat = lines.map((l) => {
    if (l.length - l.trimStart().length !== indent) {
      throw new Error(`line ${at}: only one level of nesting is read`);
    }
    return l.trim();
  });
  if (flat.every((l) => l.startsWith('- '))) return flat.map((l) => scalar(l.slice(2), at));
  return Object.fromEntries(
    flat.map((l) => {
      const m = /^([A-Za-z_][\w-]*):\s+(.*)$/.exec(l);
      if (!m) throw new Error(`line ${at}: expected "key: value" or "- item"`);
      return [m[1] as string, scalar(m[2] as string, at)];
    }),
  );
}
