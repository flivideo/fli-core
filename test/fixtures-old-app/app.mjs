// A toy app written the v0.50.0 way: no aliases, no call options, a camelCase name, an old-style skill.
// Takes core as an argument, so the same app is built with the old core (fixtures) and the new one (the test).
export function oldApp(core) {
  const { z, defineCapability, defineCapabilities, defineFailureCodes } = core;
  const base = { idempotent: true, confirmationRequired: false, failureModes: [] };
  const capabilities = defineCapabilities({
    'clip.list': defineCapability({
      ...base,
      kind: 'query',
      description: 'List the clips.',
      input: z.object({ project: z.string().optional() }),
      output: z.object({ clips: z.array(z.string()) }),
      sideEffects: 'read-only',
      logSafe: ['project'],
    }),
    'clip.addMedia': defineCapability({
      ...base,
      kind: 'command',
      description: 'Add a media file to a clip.',
      input: z.object({ id: z.string(), file: z.string() }),
      output: z.object({ added: z.boolean() }),
      sideEffects: 'reversible-write',
      failureModes: ['clip-locked'],
    }),
    'clip.delete': defineCapability({
      ...base,
      kind: 'command',
      description: 'Delete a clip for good.',
      input: z.object({ id: z.string() }),
      output: z.object({ deleted: z.boolean() }),
      sideEffects: 'destructive',
      humanOnly: true,
    }),
  });
  const codes = defineFailureCodes({ 'clip-locked': -32002, 'invalid-input': -32602 });
  const manifest = () =>
    core.toOpenRpc({
      title: 'Toy',
      version: '1.0.0',
      servers: [{ name: 'local', url: 'http://127.0.0.1:7999/api/rpc' }],
      capabilities,
      codes,
    });
  return { capabilities, codes, manifest };
}
