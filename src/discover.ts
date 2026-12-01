import { z } from 'zod';
import { defineCapability } from './capability.js';

/**
 * `rpc.discover` (OpenRPC's own discovery method, door standard D10): a verb that answers the app's manifest. An app
 * registers it in two short lines, so it goes through the seam like any verb:
 *
 *     const CAPABILITIES = defineCapabilities({ ...MY_VERBS, ...DISCOVER_CAPABILITIES });
 *     const handlers = { ...myHandlers, ...discoverHandlers(() => DOCUMENT) };
 *
 * Browser-safe.
 */

export const DISCOVER_VERB = 'rpc.discover';

/** Loose on purpose: the manifest must not have to describe itself field by field. */
export const DiscoverOutput = z.looseObject({ openrpc: z.string() });
export type DiscoverOutput = z.infer<typeof DiscoverOutput>;

export const DISCOVER_CAPABILITIES = Object.freeze({
  [DISCOVER_VERB]: defineCapability({
    kind: 'query',
    description:
      "This app's manifest: its OpenRPC document, every verb with its inputs and who may call it.",
    input: z.object({}),
    output: DiscoverOutput,
    sideEffects: 'read-only',
    idempotent: true,
    confirmationRequired: false,
    failureModes: [],
  }),
});

/** The handler. `document` is read at each call, so it may be built after the set it is part of. */
export function discoverHandlers<D>(document: () => D): { 'rpc.discover': () => D } {
  return { [DISCOVER_VERB]: () => document() };
}
