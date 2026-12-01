import type * as core from '../../src/index.js';

export function oldApp(api: typeof core): {
  capabilities: Record<string, core.CapabilityContract>;
  codes: Readonly<Record<string, number>>;
  manifest: () => core.OpenRpcDocument;
};
