import { z } from 'zod';
import type { CapabilityContract } from './capability.js';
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
