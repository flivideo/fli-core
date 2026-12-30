import { z } from 'zod';
import { aliasesOf, authorize, principalKind, type CapabilityContract } from './capability.js';
import { X_LOG_REF, logRefMarks } from './log-ref.js';
import { X_LOG_SAFE, inputFields, looksSecret } from './log-safe.js';

/**
 * The one reading of "what an app's manifest says may be recorded", from either form an app holds: its capability
 * contracts, or its OpenRPC document (`api/openrpc.json`, for an app with its own generator).
 */

/** The app's capability set, or its OpenRPC document. */
export type ObserverManifest =
  Readonly<Record<string, CapabilityContract>> | { methods: readonly unknown[] };

/** A safe parameter's check against its own schema. */
export type SafeCheck = (value: unknown) => boolean;

/** Every verb in the manifest, each with its safe parameters. */
export type ManifestIndex = ReadonlyMap<string, ReadonlyMap<string, SafeCheck>>;

const Method = z.looseObject({
  name: z.string(),
  params: z.array(z.looseObject({ name: z.string(), schema: z.unknown() })).default([]),
});

const isDocument = (m: ObserverManifest): m is { methods: readonly unknown[] } =>
  Array.isArray((m as { methods?: unknown }).methods);

/** A check from a JSON Schema; one that cannot be read accepts nothing. */
function jsonCheck(schema: unknown): SafeCheck {
  let built: z.ZodType | null | undefined;
  return (value) => {
    if (built === undefined) {
      try {
        built = z.fromJSONSchema(schema as Parameters<typeof z.fromJSONSchema>[0]);
      } catch {
        built = null;
      }
    }
    return built?.safeParse(value).success === true;
  };
}

export function indexManifest(manifest: ObserverManifest): ManifestIndex {
  const index = new Map<string, Map<string, SafeCheck>>();
  if (isDocument(manifest)) {
    for (const raw of manifest.methods) {
      const method = Method.parse(raw);
      const safe = new Map<string, SafeCheck>();
      for (const param of method.params) {
        if (param[X_LOG_SAFE] === true && !looksSecret(param.name)) {
          safe.set(param.name, jsonCheck(param.schema));
        }
      }
      index.set(method.name, safe);
    }
  } else {
    for (const [name, contract] of Object.entries(manifest)) {
      const safe = new Map<string, SafeCheck>();
      const fields = inputFields(contract.input);
      for (const param of contract.logSafe ?? []) {
        const field = fields.get(param);
        if (!field || looksSecret(param)) continue;
        safe.set(param, (value) => field.safeParse(value).success);
      }
      index.set(name, safe);
    }
  }
  return index;
}

const Aliased = z.looseObject({
  name: z.string(),
  'x-aliases': z.array(z.string()).optional().catch(undefined),
});

/**
 * Old name → verb, as the manifest says (a contract's `aliases`, a document's `x-aliases`). An old name two verbs claim
 * throws, either way. An old name that is also a verb is ignored in a document: the verb of that name is the one called.
 */
export function indexAliases(manifest: ObserverManifest): Record<string, string> {
  if (!isDocument(manifest)) return aliasesOf(manifest);
  const methods = manifest.methods.map((raw) => Aliased.parse(raw));
  const names = new Set(methods.map((m) => m.name));
  return aliasesOf(
    Object.fromEntries(
      methods.map((m) => [
        m.name,
        { aliases: (m['x-aliases'] ?? []).filter((old) => !names.has(old)) },
      ]),
    ),
  );
}

/** What the manifest says about a verb, beyond what may be recorded of it. */
export type VerbTraits = {
  /** Declared `read-only` and not a task. A verb that does not say is not a read. */
  read: boolean;
  /**
   * Whether identical calls may become one event: a read, or a `query` declared idempotent that writes no worse than a
   * cache (`reversible-write`, `external-side-effect`) and that is not fenced to a person in any way.
   */
  rollsUp: boolean;
  /** The result fields marked as record ids, each with its kind (`log-ref.ts`). */
  refs: ReadonlyArray<readonly [string, string]>;
  /** Whether the manifest's own fence refuses this caller before any input is read. */
  refuses(principal: string): boolean;
};

const Traits = z.looseObject({
  name: z.string(),
  'x-kind': z.unknown().optional(),
  'x-side-effects': z.unknown().optional(),
  'x-idempotent': z.unknown().optional(),
  'x-principals': z.array(z.string()).optional().catch(undefined),
  'x-human-only': z.unknown().optional(),
  'x-permission': z.unknown().optional(),
  result: z
    .looseObject({ [X_LOG_REF]: z.unknown().optional() })
    .optional()
    .catch(undefined),
});

const isRead = (sideEffects: unknown, kind: unknown): boolean =>
  sideEffects === 'read-only' && kind !== 'task';

/** Besides reads, what may roll up. Never `destructive`, and never a class this list does not name. */
const REPEATABLE: readonly unknown[] = ['reversible-write', 'external-side-effect'];

function rollsUp(verb: {
  sideEffects: unknown;
  kind: unknown;
  idempotent: unknown;
  humanOnly: unknown;
  principals: readonly string[] | undefined;
}): boolean {
  if (isRead(verb.sideEffects, verb.kind)) return true;
  return (
    verb.kind === 'query' &&
    verb.idempotent === true &&
    REPEATABLE.includes(verb.sideEffects) &&
    // Person-only always, by input, or without a person's word.
    (verb.humanOnly === undefined || verb.humanOnly === false) &&
    !verb.principals?.every((kind) => kind === 'human')
  );
}

export function indexTraits(manifest: ObserverManifest): ReadonlyMap<string, VerbTraits> {
  const index = new Map<string, VerbTraits>();
  if (isDocument(manifest)) {
    for (const raw of manifest.methods) {
      const method = Traits.parse(raw);
      const allowed = method['x-principals'];
      index.set(method.name, {
        read: isRead(method['x-side-effects'], method['x-kind']),
        refs: logRefMarks(method.result?.[X_LOG_REF]),
        rollsUp: rollsUp({
          sideEffects: method['x-side-effects'],
          kind: method['x-kind'],
          idempotent: method['x-idempotent'],
          // A document says `agent-on-word` in `x-permission`; either saying "not open" is enough.
          humanOnly:
            (method['x-permission'] ?? 'agent') === 'agent' ? method['x-human-only'] : true,
          principals: allowed,
        }),
        refuses(principal) {
          const kind = principalKind(principal);
          if (kind === null) return true;
          if (method['x-human-only'] === true && kind !== 'human') return true;
          return allowed !== undefined && !allowed.includes(kind);
        },
      });
    }
  } else {
    for (const [name, contract] of Object.entries(manifest)) {
      index.set(name, {
        read: isRead(contract.sideEffects, contract.kind),
        refs: logRefMarks(contract.logRef),
        rollsUp: rollsUp(contract),
        refuses(principal) {
          if (principalKind(principal) === null) return true;
          try {
            return !authorize(name, contract, principal).ok;
          } catch {
            // A contract the fence cannot read: the call is not known to be refused.
            return false;
          }
        },
      });
    }
  }
  return index;
}
