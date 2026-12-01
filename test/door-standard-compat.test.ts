// An app built the v0.50.0 way bumps its pin and changes nothing else. The `*.v050.json` fixtures were written by
// the v0.50.0 build (16d6e79) from `fixtures-old-app/app.mjs`, before any door-standard code existed.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as core from '../src/index.js';
import { mcpToolsText, toMcpTools } from '../src/mcp-tools.js';
import { renderVerbReference, verbFingerprint } from '../src/skill-source.js';
import {
  assertDoorEmits,
  assertEveryVerbEmits,
  assertFailureIsChange,
  assertTroubleNeverSlowsCalls,
  assertUnsafeInputsNeverAppear,
  createRecorder,
} from '../src/testing.js';
import { oldApp } from './fixtures-old-app/app.mjs';

const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures-old-app/${name}`, import.meta.url), 'utf8');
const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
afterEach(() => warn.mockClear());

const app = oldApp(core);
const OLD = JSON.parse(fixture('openrpc.v050.json')) as core.OpenRpcDocument;

/** The old app's seam and door, wired as the apps wire them today. */
function seam(publish: (event: core.ToolEvent) => void, broken = false) {
  const observer = core.createObserver({ owner: 'toy', manifest: app.capabilities, publish });
  const call = async (name: string, input: Record<string, unknown>, principal: string) => {
    const ids = observer.called(name, input, principal);
    const contract = app.capabilities[name];
    if (!contract) {
      return { ok: false as const, error: { failureMode: 'unknown-capability', message: name } };
    }
    const may = core.authorize(name, contract, principal);
    if (!may.ok) return { ok: false as const, error: may.refusal };
    if (broken) {
      observer.failed(ids);
      return { ok: false as const, error: { failureMode: 'internal', message: 'broke' } };
    }
    return { ok: true as const, value: { clips: ['a'] } };
  };
  const door = (method: string, principal = 'agent:x') =>
    core.answerJsonRpc(
      { jsonrpc: '2.0', id: 1, method, params: {} },
      (m, p) => call(m, p, principal),
      { codes: app.codes },
    );
  return { call, door };
}

describe('an app built the old way, on the new core', () => {
  it('generates the same manifest, byte for byte', () => {
    expect(core.openRpcText(app.manifest())).toBe(fixture('openrpc.v050.json'));
  });

  it('keeps its camelCase name: a warning, not a failure', () => {
    expect(() => oldApp(core)).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('clip.addMedia');
  });

  it('gets the same MCP tools, skill reference and skill stamps from its committed manifest', () => {
    const tools = toMcpTools(OLD, { app: 'toy', provenShapes: ['clip.list'] });
    expect(mcpToolsText(tools)).toBe(fixture('mcp-tools.v050.json'));
    expect(`${JSON.stringify(renderVerbReference(OLD), null, 2)}\n`).toBe(
      fixture('reference.v050.json'),
    );
    expect(Object.fromEntries(OLD.methods.map((m) => [m.name, verbFingerprint(m)]))).toEqual(
      JSON.parse(fixture('fingerprints.v050.json')),
    );
  });

  it('still has its own `x-value` readers answered', () => {
    const method = app.manifest().methods.find((m) => m.name === 'clip.list') as unknown as {
      result: { schema: { 'x-value': unknown } };
    };
    expect(method.result.schema['x-value']).toMatchObject({ type: 'object' });
  });

  it('answers its door as before', async () => {
    const { door } = seam(() => {});
    expect(await door('clip.list')).toEqual({ jsonrpc: '2.0', id: 1, result: { clips: ['a'] } });
    expect(await door('clip.delete')).toMatchObject({
      error: { code: -32001, data: { failureMode: 'forbidden' } },
    });
  });

  it('passes the test kit unchanged', async () => {
    const recorder = createRecorder();
    const { call, door } = seam(recorder.publish);
    const kit = { manifest: app.capabilities, recorder, callThroughSeam: call };
    expect((await assertEveryVerbEmits(kit)).verbs).toBe(3);
    await assertUnsafeInputsNeverAppear(kit);
    await assertDoorEmits({ recorder, verb: 'clip.list', doors: { rpc: (v) => door(v) } });
    await assertFailureIsChange({
      manifest: app.capabilities,
      recorder,
      verb: 'clip.list',
      callThroughSeam: seam(recorder.publish, true).call,
    });
    await assertTroubleNeverSlowsCalls({ verb: 'clip.list', build: (p) => seam(p).call });
  });
});
