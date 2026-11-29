import { z } from 'zod';
import type { CapabilityContract } from './capability.js';

/**
 * Which inputs may be recorded (David, 29 Nov 2026: ids only). An event history is kept forever, so a parameter is
 * unsafe unless it is marked, and a name that looks like a secret can never be marked.
 */

/** The OpenRPC key on a parameter whose value may be recorded. Tool Trail reads the same key. */
export const X_LOG_SAFE = 'x-log-safe';

const SECRET_NAME =
  /token|secret|passw(or)?d|passwd|key|cookie|credential|authori[sz]ation|bearer|^auth$|^pat$/i;

/** Whether a parameter name looks like it holds a secret. */
export const looksSecret = (name: string): boolean => SECRET_NAME.test(name);

/** The id parameters the suite shares, marked by `withUsualIds` when they hold a plain string or number. */
export const USUAL_ID_PARAMS: readonly string[] = [
  'brand',
  'project',
  'code',
  'video',
  'edit',
  'job',
  'run',
  'runId',
  'id',
];

type Def = { innerType?: unknown; out?: unknown };

/**
 * The top-level fields of an object input, through `optional`, `default` and `preprocess` wrappers. Read by shape,
 * not `instanceof`, so a schema from another copy of zod 4 works too. A union input has none: nothing in it can be
 * marked.
 */
export function inputFields(schema: unknown): Map<string, z.ZodType> {
  let node = schema;
  for (let depth = 0; depth < 8 && typeof node === 'object' && node !== null; depth++) {
    const shape = (node as { shape?: unknown }).shape;
    if (typeof shape === 'object' && shape !== null) {
      return new Map(Object.entries(shape as Record<string, z.ZodType>));
    }
    const def = (node as { def?: Def }).def;
    node = def?.innerType ?? def?.out;
  }
  return new Map();
}

/** Why a contract's `logSafe` list is not acceptable, or null. */
export function logSafeProblem(input: unknown, names: readonly string[]): string | null {
  const fields = inputFields(input);
  for (const name of names) {
    if (looksSecret(name)) return `logSafe "${name}" looks like a secret and may never be recorded`;
    if (!fields.has(name)) return `logSafe "${name}" is not a field of the input`;
  }
  return null;
}

function isPlainId(field: z.ZodType): boolean {
  const scalar = (node: unknown, depth: number): boolean => {
    if (typeof node !== 'object' || node === null || depth > 8) return false;
    const { type, anyOf, enum: values, const: only } = node as Record<string, unknown>;
    if (values !== undefined || only !== undefined) return true;
    if (Array.isArray(anyOf)) {
      const real = anyOf.filter((a) => (a as { type?: unknown }).type !== 'null');
      return real.length > 0 && real.every((a) => scalar(a, depth + 1));
    }
    // zod writes a nullable scalar as a list of types.
    const kinds = (Array.isArray(type) ? type : [type]).filter((t) => t !== 'null');
    return (
      kinds.length > 0 && kinds.every((t) => t === 'string' || t === 'integer' || t === 'number')
    );
  };
  try {
    return scalar(z.toJSONSchema(field, { unrepresentable: 'any', io: 'input' }), 0);
  } catch {
    return false;
  }
}

/**
 * The contract with its usual ids (`USUAL_ID_PARAMS`) marked safe, beside any it already marks. Only a string, number
 * or enum field is marked. Check the result: a `code` that holds source text must not be recorded, so leave that verb
 * out of this helper.
 */
export function withUsualIds<C extends CapabilityContract>(contract: C): C {
  const fields = inputFields(contract.input);
  const ids = USUAL_ID_PARAMS.filter((name) => {
    const field = fields.get(name);
    return field !== undefined && isPlainId(field);
  });
  if (ids.length === 0) return contract;
  return { ...contract, logSafe: [...new Set([...(contract.logSafe ?? []), ...ids])] };
}

/** `withUsualIds` over a whole set. `except` names verbs to leave as they are. */
export function markUsualIds<S extends Record<string, CapabilityContract>>(
  set: S,
  except: readonly string[] = [],
): S {
  return Object.fromEntries(
    Object.entries(set).map(([name, c]) => [name, except.includes(name) ? c : withUsualIds(c)]),
  ) as S;
}
