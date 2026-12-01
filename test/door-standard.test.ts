// The door standard (v0.51.0): each item, then a toy app built the new way under the test kit.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import * as contracts from '../src/contracts.js';
import {
  DISCOVER_CAPABILITIES,
  LONG_JOB_ENDED,
  LongJob,
  LongJobStatusInput,
  OpenRpcDocument,
  aliasesOf,
  answerJsonRpc,
  createObserver,
  decidePrincipal,
  principalKind,
  defineCapabilities,
  defineCapability,
  describeCapabilities,
  discoverHandlers,
  doorRefusal,
  kebabFailureMode,
  nonKebabNames,
  resultValueSchema,
  toOpenRpc,
  verbResolver,
  defineFailureCodes,
  type PrincipalProof,
  type ToolEvent,
} from '../src/index.js';
import { contractOf, verbFingerprint } from '../src/skill-source.js';
import { resultShapeOf, toMcpTools } from '../src/mcp-tools.js';
import {
  assertAliasesResolve,
  assertDoorEmits,
  assertEveryVerbEmits,
  assertKebabNames,
  assertUnsafeInputsNeverAppear,
  createRecorder,
} from '../src/testing.js';

const base = {
  idempotent: true,
  confirmationRequired: false,
  failureModes: [],
  kind: 'query' as const,
  sideEffects: 'read-only' as const,
  input: z.object({}),
  output: z.object({ ok: z.boolean() }),
};
const verb = (more: Partial<Parameters<typeof defineCapability>[0]> = {}) =>
  defineCapability({ ...base, description: 'A verb.', ...more });

const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
afterEach(() => warn.mockClear());

const SET = defineCapabilities(
  {
    'clip.add-media': verb({
      kind: 'command',
      sideEffects: 'reversible-write',
      input: z.object({ id: z.string() }),
      logSafe: ['id'],
      aliases: ['clip.addMedia', 'clip_add_media'],
      options: ['dryRun', 'because', 'idempotencyKey', 'expectVersion'],
    }),
    'clip.list': verb(),
    ...DISCOVER_CAPABILITIES,
  },
  { grandfathered: [] },
);
const CODES = defineFailureCodes({ 'invalid-input': -32602 });
const document = (result?: 'value' | 'envelope') =>
  toOpenRpc({
    title: 'Toy',
    version: '2.0.0',
    servers: [{ name: 'local', url: 'http://127.0.0.1:7999/api/rpc' }],
    capabilities: SET,
    codes: CODES,
    ...(result ? { result } : {}),
  });
const DOC = document('value');
type Method = Record<string, unknown> & { result: Record<string, unknown> };
const method = (name: string, doc = DOC) =>
  doc.methods.find((m) => m.name === name) as unknown as Method;

describe('D7: decidePrincipal', () => {
  const claim = (value: string | undefined, proof?: PrincipalProof) =>
    decidePrincipal({
      headers: value === undefined ? {} : { 'x-fli-principal': value },
      ...(proof ? { proof } : {}),
    });

  it('names an unnamed caller agent:anonymous, and takes agents, rig seats, apps and cli', () => {
    expect(claim(undefined)).toMatchObject({ ok: true, principal: 'agent:anonymous' });
    expect(claim('  ')).toMatchObject({ principal: 'agent:anonymous' });
    expect(decidePrincipal()).toMatchObject({ principal: 'agent:anonymous', proof: 'none' });
    for (const name of ['agent:flicut', 'agent:builder@fli-rig', 'app:flihub-ui', 'cli']) {
      expect(claim(name)).toMatchObject({ ok: true, principal: name });
    }
  });

  it('refuses a person without proof, never downgrading', () => {
    for (const name of ['human', 'human:ui', 'human:david']) {
      expect(claim(name)).toMatchObject({ ok: false, refusal: { failureMode: 'forbidden' } });
    }
    expect(claim('human:ui', { kind: 'none' })).toMatchObject({ ok: false });
  });

  it('takes a person with a screen token or the own window; no name then means human:ui', () => {
    for (const kind of ['screen-token', 'own-window'] as const) {
      expect(claim('human:map', { kind })).toMatchObject({ principal: 'human:map', proof: kind });
      expect(claim(undefined, { kind })).toMatchObject({ principal: 'human:ui' });
      expect(claim('agent:console', { kind })).toMatchObject({ principal: 'agent:console' });
    }
    expect(decidePrincipal({ proof: { kind: 'own-window' } })).toMatchObject({
      principal: 'human:ui',
    });
  });

  it('counts only the listed proofs: a malformed one is none', () => {
    const odd = (proof: unknown, value?: string) => claim(value, proof as PrincipalProof);
    const anonymous = { ok: true, principal: 'agent:anonymous', proof: 'none' };
    expect(odd({})).toMatchObject(anonymous);
    expect(odd({ kind: undefined }, 'human:admin')).toMatchObject({
      ok: false,
      refusal: { failureMode: 'forbidden' },
    });
    expect(odd({ kind: 'None' })).toMatchObject(anonymous);
    for (const proof of [
      null,
      { kind: 'screen' },
      { kind: 'tailscale' },
      { kind: 'tailscale', login: ' ', name: 'Jan' },
      { kind: 'tailscale', login: 'jan@example.com' },
    ]) {
      expect(odd(proof)).toMatchObject(anonymous);
      expect(odd(proof, 'human:ui')).toMatchObject({ ok: false });
    }
  });

  it('names a Tailscale caller from the login, whatever the header says', () => {
    const proof = { kind: 'tailscale' as const, login: 'jan@example.com', name: 'Jan Smith' };
    expect(claim('human:david', proof)).toMatchObject({ principal: 'human:jan' });
    expect(claim('not a name', proof)).toMatchObject({ principal: 'human:jan' });
  });

  it('refuses a bad, doubled or oversized name, proof or not', () => {
    for (const bad of ['robot', 'agent:', 'agent:a, agent:b', `agent:${'a'.repeat(300)}`]) {
      for (const proof of [undefined, { kind: 'screen-token' as const }]) {
        expect(claim(bad, proof)).toMatchObject({
          ok: false,
          refusal: { failureMode: 'invalid-input' },
        });
      }
    }
  });

  it('refuses an over-long person: forbidden without proof, malformed with it, never a person', () => {
    const long = `human:${'a'.repeat(200)}`;
    expect(long).toHaveLength(206);
    for (const name of [long, 'human:a b', 'human@x']) {
      expect(claim(name)).toMatchObject({ ok: false, refusal: { failureMode: 'forbidden' } });
      for (const kind of ['screen-token', 'own-window'] as const) {
        expect(claim(name, { kind })).toMatchObject({
          ok: false,
          refusal: { failureMode: 'invalid-input' },
        });
      }
      expect(principalKind(name)).toBeNull();
    }
    const refused = claim(long);
    expect(!refused.ok && refused.refusal.details).toEqual({ principal: long.slice(0, 200) });
    expect(principalKind(`human:${'a'.repeat(194)}`)).toBe('human');
    expect(principalKind(`agent:${'a'.repeat(200)}`)).toBeNull();
  });

  it('reads the header from a fetch Headers or any casing', () => {
    expect(
      decidePrincipal({ headers: new Headers({ 'X-Fli-Principal': 'agent:a' }) }),
    ).toMatchObject({ principal: 'agent:a' });
    expect(decidePrincipal({ headers: { 'X-Fli-Principal': 'agent:b' } })).toMatchObject({
      principal: 'agent:b',
    });
  });
});

describe('D3: aliases and kebab', () => {
  it('writes x-aliases on the verb and nowhere else', () => {
    expect(method('clip.add-media')['x-aliases']).toEqual(['clip.addMedia', 'clip_add_media']);
    expect(method('clip.list')).not.toHaveProperty('x-aliases');
    expect(describeCapabilities(SET)[0]?.aliases).toHaveLength(2);
  });

  it('resolves an old name; leaves the rest', () => {
    const resolve = verbResolver(SET);
    expect(resolve('clip.addMedia')).toBe('clip.add-media');
    expect(resolve('clip.list')).toBe('clip.list');
    expect(resolve('constructor')).toBe('constructor');
  });

  it('refuses an alias that is a verb, claimed twice or empty', () => {
    expect(() => aliasesOf({ 'a.b': { aliases: ['a.c'] }, 'a.c': {} })).toThrow('also the name');
    expect(() => aliasesOf({ 'a.b': { aliases: ['a.x'] }, 'a.c': { aliases: ['a.x'] } })).toThrow(
      'claimed by both',
    );
    expect(() => aliasesOf({ 'a.b': { aliases: [''] } })).toThrow('empty');
    expect(() => defineCapabilities({ 'a.b': verb({ aliases: ['a.b'] }) })).toThrow();
  });

  it('records the new name for an old one, from contracts or a document, with an entry winning', () => {
    for (const manifest of [SET, DOC]) {
      const events: ToolEvent[] = [];
      const observer = createObserver({ owner: 'toy', manifest, publish: (e) => events.push(e) });
      observer.called('clip.addMedia', { id: 'c1' }, 'agent:a');
      expect(events[0]).toMatchObject({ tool: 'clip.add-media', params: { id: 'c1' } });
    }
    const events: ToolEvent[] = [];
    createObserver({
      owner: 'toy',
      manifest: SET,
      aliases: { 'clip.addMedia': 'clip.list' },
      publish: (e) => events.push(e),
      rollUpMs: 0,
    }).called('clip.addMedia', {}, 'agent:a');
    expect(events[0]?.tool).toBe('clip.list');
  });

  it('in a document, ignores an alias that is also a verb', () => {
    const events: ToolEvent[] = [];
    createObserver({
      owner: 'toy',
      manifest: { methods: [{ name: 'a.b', 'x-aliases': ['a.c'] }, { name: 'a.c' }] },
      publish: (e) => events.push(e),
    }).called('a.c', {}, 'agent:a');
    expect(events[0]?.tool).toBe('a.c');
  });

  it('refuses a document in which two verbs claim one alias', () => {
    const manifest = {
      methods: [
        { name: 'a.b', 'x-aliases': ['a.x'] },
        { name: 'a.c', 'x-aliases': ['a.x'] },
      ],
    };
    expect(() => createObserver({ owner: 'toy', manifest, publish: () => {} })).toThrow(
      'claimed by both',
    );
  });

  it('is strict for new names once an app gives its grandfathered list', () => {
    const set = { 'a.oldName': verb(), 'a.newName': verb() };
    expect(() => defineCapabilities(set, { grandfathered: ['a.oldName'] })).toThrow('a.newName');
    expect(() => defineCapabilities(set, { grandfathered: [] })).toThrow('a.oldName');
    expect(() =>
      defineCapabilities(set, { grandfathered: ['a.oldName', 'a.newName'] }),
    ).not.toThrow();
    expect(warn).not.toHaveBeenCalled();
    expect(defineCapabilities(set)).toBe(set);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(nonKebabNames(['a.b-c', 'a.b.c2', 'a.b--c', 'a.b-', 'a_b.c'])).toEqual([
      'a.b--c',
      'a.b-',
      'a_b.c',
    ]);
  });

  it('assertKebabNames fails on a new camelCase name and on a stale list entry', () => {
    expect(() => assertKebabNames({ manifest: SET })).not.toThrow();
    const old = { 'a.oldName': verb() };
    expect(() => assertKebabNames({ manifest: old })).toThrow('not kebab');
    expect(() => assertKebabNames({ manifest: old, grandfathered: ['a.oldName'] })).not.toThrow();
    expect(() => assertKebabNames({ manifest: SET, grandfathered: ['a.gone'] })).toThrow(
      'take off',
    );
  });
});

describe('D2: the result shape', () => {
  it('is the bare value when asked, and the envelope as before when not', () => {
    const value = describeCapabilities(SET).find((m) => m.name === 'clip.list')?.output;
    expect(method('clip.list').result.schema).toEqual(value);
    expect(method('clip.list').result['x-shape']).toBe('value');
    const old = method('clip.list', document());
    expect(old.result).toEqual(method('clip.list', document('envelope')).result);
    expect(old.result.schema).toHaveProperty('oneOf');
    expect(old.result).not.toHaveProperty('x-shape');
    expect(resultValueSchema(old)).toEqual(value);
    expect(resultValueSchema(method('clip.list'))).toEqual(value);
    expect(resultValueSchema({})).toBeUndefined();
    expect(resultValueSchema({ result: { schema: { type: 'object' } } })).toBeUndefined();
  });

  it("core's readers answer the same for both shapes, so no skill stamp goes stale", () => {
    const [bare, wrapped] = [DOC, document('envelope')];
    for (const m of bare.methods) {
      const other = wrapped.methods.find((o) => o.name === m.name) as typeof m;
      expect(resultShapeOf(m)).toEqual(resultShapeOf(other));
      expect(contractOf(m)).toEqual(contractOf(other));
      expect(verbFingerprint(m)).toBe(verbFingerprint(other));
    }
    expect(toMcpTools(bare, { app: 'toy', provenShapes: ['clip.list'] })).toEqual(
      toMcpTools(wrapped, { app: 'toy', provenShapes: ['clip.list'] }),
    );
  });

  it('describes what the door really sends', async () => {
    const answer = (await answerJsonRpc(
      { jsonrpc: '2.0', id: 1, method: 'clip.list' },
      async () => ({ ok: true, value: { ok: true } }),
      { codes: CODES },
    )) as { result: unknown };
    const schema = z.fromJSONSchema(method('clip.list').result.schema as never);
    expect(schema.safeParse(answer.result).success).toBe(true);
  });
});

describe('D10: rpc.discover', () => {
  it('is a read in the manifest, and answers the manifest', () => {
    expect(method('rpc.discover')['x-side-effects']).toBe('read-only');
    const answer = discoverHandlers(() => DOC)['rpc.discover']();
    expect(answer).toBe(DOC);
    expect(SET['rpc.discover'].output.safeParse(answer).success).toBe(true);
    expect(OpenRpcDocument.safeParse(answer).success).toBe(true);
  });
});

describe('D5: doorRefusal', () => {
  it('is a JSON-RPC error with a kebab name, the right status and the suite number', () => {
    expect(doorRefusal({ failureMode: 'unauthorized', message: 'Wrong token.' })).toEqual({
      status: 401,
      body: {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32042,
          message: 'Wrong token.',
          data: { failureMode: 'unauthorized', code: -32042 },
        },
      },
    });
    const status = (failureMode: string) => doorRefusal({ failureMode, message: 'm' }).status;
    expect(['forbidden', 'invalid-input', 'internal', 'odd'].map(status)).toEqual([
      403, 400, 500, 400,
    ]);
    expect(doorRefusal({ failureMode: 'invalid-input', message: 'm' }).body.error.code).toBe(
      -32602,
    );
    expect(doorRefusal({ failureMode: 'odd', message: 'm' }).body.error.code).toBe(-32603);
    expect(doorRefusal({ failureMode: 'odd', message: 'm' }, { status: 421, id: 7 })).toMatchObject(
      {
        status: 421,
        body: { id: 7 },
      },
    );
  });

  it('turns an old name into kebab and keeps it in data.was, with the app number', () => {
    expect(kebabFailureMode('permission_denied')).toBe('permission-denied');
    expect(kebabFailureMode('badHTTPHost')).toBe('bad-http-host');
    const { body } = doorRefusal(
      { failureMode: 'invalidInput', message: 'm', details: { field: 'x' } },
      { codes: { invalidInput: -32007 } },
    );
    expect(body.error.data).toEqual({
      failureMode: 'invalid-input',
      was: 'invalidInput',
      code: -32007,
      details: { field: 'x' },
    });
  });

  it("keeps an app's old fields beside the new", () => {
    const { body } = doorRefusal(
      { failureMode: 'unauthorized', message: 'New words.' },
      {
        keep: {
          body: { ok: false, jsonrpc: 'no' },
          error: {
            code: 'permission_denied',
            failureMode: 'unauthorized',
            data: { failureMode: 'other', extra: 1 },
          },
        },
      },
    );
    expect(body).toMatchObject({ ok: false, jsonrpc: '2.0' });
    expect(body.error).toMatchObject({
      code: 'permission_denied',
      failureMode: 'unauthorized',
      message: 'New words.',
      data: { failureMode: 'unauthorized', code: -32042, extra: 1 },
    });
  });

  it('records nothing unless asked; when asked, anonymous with no inputs', () => {
    const events: ToolEvent[] = [];
    const observer = createObserver({
      owner: 'toy',
      manifest: SET,
      publish: (e) => events.push(e),
    });
    const refusal = { failureMode: 'unauthorized', message: 'm' };
    doorRefusal(refusal);
    expect(events).toEqual([]);
    doorRefusal(refusal, { record: { observer, verb: 'clip.addMedia' } });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      tool: 'clip.add-media',
      principal: 'agent:anonymous',
      kind: 'change',
    });
    expect(events[0]).not.toHaveProperty('params');
    doorRefusal(refusal, { record: { observer, verb: 'no.such' } });
    doorRefusal(refusal, { record: { observer, verb: undefined } });
    expect(events).toHaveLength(1);
    const broken = {
      refused: () => {
        throw new Error('x');
      },
    };
    expect(doorRefusal(refusal, { record: { observer: broken, verb: 'a.b' } }).status).toBe(401);
  });
});

describe('D4: declared call options', () => {
  it('are written into the manifest for the verbs that declare them', () => {
    const options = method('clip.add-media')['x-call-options'] as { name: string }[];
    expect(options.map((o) => o.name)).toEqual([
      'dryRun',
      'because',
      'idempotencyKey',
      'expectVersion',
    ]);
    expect(options[0]).toMatchObject({ schema: { type: 'boolean' } });
    expect(method('clip.list')).not.toHaveProperty('x-call-options');
  });

  it('refuses an unknown option', () => {
    expect(() => verb({ options: ['force' as 'dryRun'] })).toThrow();
  });
});

describe('D9: the long-job shape', () => {
  it('reads a job and bounds the wait', () => {
    expect(
      LongJob.parse({ runId: 'r1', state: 'failed', error: { failureMode: 'x', message: 'm' } }),
    ).toMatchObject({ state: 'failed' });
    expect(LongJobStatusInput.safeParse({ runId: 'r1', waitMs: 60_000 }).success).toBe(false);
    expect(LongJobStatusInput.safeParse({ runId: 'has space' }).success).toBe(false);
    expect(LONG_JOB_ENDED).toEqual(['done', 'failed', 'cancelled']);
  });
});

describe('the browser-safe entry carries the door standard', () => {
  it('exports it', () => {
    for (const name of [
      'decidePrincipal',
      'doorRefusal',
      'verbResolver',
      'resultValueSchema',
      'DISCOVER_CAPABILITIES',
      'LongJob',
    ]) {
      expect(contracts, name).toHaveProperty(name);
    }
  });
});

describe('a toy app built the new way, under the test kit', () => {
  const recorder = createRecorder();
  const observer = createObserver({ owner: 'toy', manifest: SET, publish: recorder.publish });
  const resolve = verbResolver(SET);
  const handlers: Record<string, () => unknown> = {
    'clip.add-media': () => ({ ok: true }),
    'clip.list': () => ({ ok: true }),
    ...discoverHandlers(() => DOC),
  };
  const call = async (name: string, input: Record<string, unknown>, principal: string) => {
    const verbName = resolve(name);
    observer.called(verbName, input, principal);
    const handler = handlers[verbName];
    return handler
      ? { ok: true as const, value: handler() }
      : { ok: false as const, error: { failureMode: 'unknown-capability', message: name } };
  };
  /** The HTTP door: caller decided, refusal shaped, then the seam. */
  const door = async (name: string, headers: Record<string, string> = {}) => {
    const who = decidePrincipal({ headers });
    if (!who.ok) return doorRefusal(who.refusal, { record: { observer, verb: name } });
    return answerJsonRpc(
      { jsonrpc: '2.0', id: 1, method: name, params: {} },
      (m, p) => call(m, p, who.principal),
      { codes: CODES },
    );
  };

  it('passes every check', async () => {
    const kit = { manifest: SET, recorder, callThroughSeam: call };
    await assertEveryVerbEmits(kit);
    await assertUnsafeInputsNeverAppear(kit);
    expect((await assertAliasesResolve(kit)).verbs).toBe(2);
    await assertDoorEmits({
      recorder,
      verb: 'clip.list',
      doors: {
        rpc: (v) => door(v),
        refused: (v) => door(v, { 'x-fli-principal': 'human:ui' }),
      },
    });
    assertKebabNames({ manifest: SET });
  });

  it('answers rpc.discover through its door', async () => {
    expect(await door('rpc.discover')).toMatchObject({ result: { openrpc: '1.3.2' } });
  });

  it('assertAliasesResolve fails on no aliases and on a seam that skips the resolver', async () => {
    await expect(
      assertAliasesResolve({ manifest: { 'a.b': verb() }, recorder, callThroughSeam: call }),
    ).rejects.toThrow('no aliases');
    await expect(
      assertAliasesResolve({ manifest: SET, recorder, callThroughSeam: () => {} }),
    ).rejects.toThrow('published 0 events');
  });
});
