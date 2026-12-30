import type { z } from 'zod';
import { MAX_REFS, RECORD_ID, RECORD_KIND, type EventRef } from './event-schema.js';
import { inputFields, looksSecret } from './log-safe.js';

/**
 * Which ids of a result name the records a call made or changed. A contract marks them (`logRef`: result field → kind
 * of record), and only those are ever copied into an event's `refs`; nothing else of a result is kept.
 *
 * A field is a name, or a dotted path into the result (`clips.clipId`); a list on the way is read item by item.
 */

/** The OpenRPC key on a method's `result` that lists its marked fields, each with its kind of record. */
export const X_LOG_REF = 'x-log-ref';

/** The most values looked at in one result, so that a huge answer costs no time. */
const MAX_LOOKED = 1000;

/** Why one mark is not acceptable, or null. */
function markProblem(path: string, kind: unknown): string | null {
  if (path.split('.').some(looksSecret)) {
    return `logRef "${path}" looks like a secret and may never be recorded`;
  }
  if (typeof kind !== 'string' || !RECORD_KIND.test(kind)) {
    return `logRef "${path}" needs a kind of record in kebab (a-z, 0-9, -)`;
  }
  return null;
}

/** An object schema that keeps fields it does not name. */
function isLoose(schema: unknown): boolean {
  let node = schema as { def?: { catchall?: unknown; innerType?: unknown; out?: unknown } };
  for (let depth = 0; depth < 8 && node?.def; depth++) {
    const rest = node.def.catchall as { def?: { type?: string } } | undefined;
    // A strict object's catchall is `never`: it keeps nothing.
    if (rest !== undefined) return rest.def?.type !== 'never';
    node = (node.def.innerType ?? node.def.out) as typeof node;
  }
  return false;
}

/** Why a contract's `logRef` marks are not acceptable, or null. A result that is not an object is not looked into. */
export function logRefProblem(
  output: unknown,
  marks: Readonly<Record<string, string>>,
): string | null {
  const fields: ReadonlyMap<string, z.ZodType> = inputFields(output);
  for (const [path, kind] of Object.entries(marks)) {
    const problem = markProblem(path, kind);
    if (problem) return problem;
    const first = path.split('.')[0] as string;
    if (fields.size > 0 && !isLoose(output) && !fields.has(first)) {
      return `logRef "${path}" is not a field of the output`;
    }
  }
  return null;
}

/** The marks that may be used: a bad one in a document or an unchecked contract is left out. */
export function logRefMarks(marks: unknown): ReadonlyArray<readonly [string, string]> {
  if (typeof marks !== 'object' || marks === null) return [];
  return Object.entries(marks as Record<string, unknown>).flatMap(([path, kind]) =>
    markProblem(path, kind) === null ? [[path, kind as string] as const] : [],
  );
}

/** The value of a call envelope (`{ ok: true, value }`), or the answer itself. */
export function resultOfAnswer(answer: unknown): unknown {
  const envelope = answer as { ok?: unknown; value?: unknown } | null | undefined;
  return typeof envelope === 'object' && envelope?.ok === true && 'value' in envelope
    ? envelope.value
    : answer;
}

/** The records the marked fields of a result name: id-shaped text or whole numbers, each once, at most `MAX_REFS`. */
export function refsOf(
  result: unknown,
  marks: ReadonlyArray<readonly [string, string]>,
): EventRef[] {
  const found = new Map<string, EventRef>();
  let looked = 0;
  const walk = (node: unknown, path: readonly string[], kind: string): void => {
    if (found.size >= MAX_REFS || looked++ >= MAX_LOOKED) return;
    if (Array.isArray(node)) {
      for (const item of node) {
        if (found.size >= MAX_REFS || looked >= MAX_LOOKED) return;
        walk(item, path, kind);
      }
      return;
    }
    const [head, ...rest] = path;
    if (head !== undefined) {
      if (typeof node !== 'object' || node === null) return;
      if (!Object.prototype.hasOwnProperty.call(node, head)) return;
      walk((node as Record<string, unknown>)[head], rest, kind);
      return;
    }
    const id = Number.isSafeInteger(node) ? String(node) : node;
    if (typeof id === 'string' && RECORD_ID.test(id)) found.set(`${kind} ${id}`, { kind, id });
  };
  for (const [path, kind] of marks) {
    try {
      walk(result, path.split('.'), kind);
    } catch {
      /* a field that cannot be read names no record */
    }
  }
  return [...found.values()];
}
