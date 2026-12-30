import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ToolEvent } from './event-schema.js';
import { nonKebabNames } from './capability.js';
import { inputFields } from './log-safe.js';
import { MCP_PROTOCOL_VERSION, type McpServer, MCP_STOP_PERSON_ONLY } from './mcp-server.js';
import {
  indexAliases,
  indexManifest,
  indexTraits,
  type ObserverManifest,
} from './manifest-index.js';
import { GAP_FILED_START, GAP_NOT_FILED, GAP_TOOL_NAME } from './gap.js';
import { createPublisher } from './publisher.js';
import { flushRollUps } from './rollup.js';
import { checkSkill, loadSkillProject, problemText } from './skill-source.js';

/**
 * The test kit each app runs in its own suite (`@flivideo/core/testing`), against its REAL seam. It needs no event
 * service and no test framework: a failed check throws with what is wrong.
 *
 * Stub the app's handlers (or use a throwaway home): each verb is called with a refused principal AND an accepted one,
 * so the handlers are reached.
 */

/** A principal every fence refuses, so no handler runs. */
export const PROBE_PRINCIPAL = 'probe!';
/** A principal core's fence lets through, human-only verbs included. Handlers run. */
export const ACCEPTED_PRINCIPAL = 'human:ui';

export type EventRecorder = {
  /** Give this to the app's observer as `publish`. */
  publish: (event: ToolEvent) => void;
  events: ToolEvent[];
};

export function createRecorder(): EventRecorder {
  const events: ToolEvent[] = [];
  return { events, publish: (event) => void events.push(event) };
}

/** One call through the app's seam. What it returns or throws is ignored: refused and failed calls count too. */
export type SeamCall = (name: string, input: Record<string, unknown>, principal: string) => unknown;

export interface KitOptions {
  manifest: ObserverManifest;
  recorder: EventRecorder;
  callThroughSeam: SeamCall;
  /** The caller the app refuses. Default `probe!`. */
  principal?: string;
  /** A caller the app accepts. Default `human:ui`. */
  acceptedPrincipal?: string;
  /** How long to wait for one call before moving on (its event must be there already). Default 2 s. */
  timeoutMs?: number;
}

export type KitReport = { verbs: number; events: number };

/** Run one call to its end, or give up waiting. Resolves to whether it threw or rejected. */
async function settle(call: () => unknown, timeoutMs: number): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      Promise.resolve(call()),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      }),
    ]);
    return false;
  } catch {
    return true;
  } finally {
    clearTimeout(timer);
    // Reads are held for roll-up: send them, so the call's event is there to check.
    flushRollUps();
  }
}

const listed = (problems: string[]): string =>
  problems.slice(0, 20).join('\n') +
  (problems.length > 20 ? `\n… and ${problems.length - 20} more` : '');

const KEYS = new Set(Object.keys(ToolEvent.shape));

/** What is wrong with the events one call published: it must be exactly one valid event naming the verb. */
function eventProblem(verb: string, published: ToolEvent[]): string | null {
  const [event] = published;
  if (published.length !== 1 || !event) return `published ${published.length} events, expected 1`;
  if (event.tool !== verb) return `the event names "${event.tool}"`;
  const unknown = Object.keys(event).filter((key) => !KEYS.has(key));
  if (!ToolEvent.safeParse(event).success || unknown.length > 0) {
    return `not a tool-event/1 event ${unknown.join(', ')}`;
  }
  return null;
}

/**
 * Call every verb in the manifest, refused and accepted: each call must publish exactly one valid event naming it.
 */
export async function assertEveryVerbEmits(options: KitOptions): Promise<KitReport> {
  const { recorder, callThroughSeam, timeoutMs = 2000 } = options;
  const names = [...indexManifest(options.manifest).keys()];
  if (names.length === 0) throw new Error('assertEveryVerbEmits: the manifest has no verbs');
  flushRollUps();
  const start = recorder.events.length;
  const problems: string[] = [];
  for (const name of names) {
    for (const principal of principalsOf(options)) {
      const before = recorder.events.length;
      await settle(() => callThroughSeam(name, {}, principal), timeoutMs);
      const problem = eventProblem(name, recorder.events.slice(before));
      if (problem) problems.push(`${name} as ${principal}: ${problem}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `assertEveryVerbEmits: ${problems.length} problem(s) in ${names.length} verbs\n${listed(problems)}`,
    );
  }
  return { verbs: names.length, events: recorder.events.length - start };
}

const principalsOf = (options: KitOptions): string[] => [
  options.principal ?? PROBE_PRINCIPAL,
  options.acceptedPrincipal ?? ACCEPTED_PRINCIPAL,
];

/**
 * Call every old name the manifest lists, through the real seam: each must publish exactly one event naming the NEW
 * verb. A manifest with no aliases fails, so the check cannot pass by checking nothing.
 */
export async function assertAliasesResolve(options: KitOptions): Promise<KitReport> {
  const { recorder, callThroughSeam, timeoutMs = 2000 } = options;
  const aliases = Object.entries(indexAliases(options.manifest));
  if (aliases.length === 0) throw new Error('assertAliasesResolve: the manifest has no aliases');
  const principal = options.acceptedPrincipal ?? ACCEPTED_PRINCIPAL;
  flushRollUps();
  const start = recorder.events.length;
  const problems: string[] = [];
  for (const [old, name] of aliases) {
    const before = recorder.events.length;
    await settle(() => callThroughSeam(old, {}, principal), timeoutMs);
    const problem = eventProblem(name, recorder.events.slice(before));
    if (problem) problems.push(`${old} (now ${name}): ${problem}`);
  }
  if (problems.length > 0) {
    throw new Error(`assertAliasesResolve:\n${listed(problems)}`);
  }
  return { verbs: aliases.length, events: recorder.events.length - start };
}

/**
 * Every verb in the manifest is kebab, apart from the names still waiting for their rename (`grandfathered`). A
 * grandfathered name that is gone or now kebab fails too, so the list only shrinks.
 */
export function assertKebabNames(options: {
  manifest: ObserverManifest;
  grandfathered?: readonly string[];
}): void {
  const names = [...indexManifest(options.manifest).keys()];
  const kept = options.grandfathered ?? [];
  const bad = nonKebabNames(names, kept);
  if (bad.length > 0) {
    throw new Error(`assertKebabNames: not kebab: ${bad.join(', ')}`);
  }
  const camel = new Set(nonKebabNames(names));
  const stale = kept.filter((name) => !camel.has(name));
  if (stale.length > 0) {
    throw new Error(`assertKebabNames: take off the grandfathered list: ${stale.join(', ')}`);
  }
}

export interface DoorOptions {
  recorder: EventRecorder;
  /**
   * Each way into the app (RPC, REST, CLI, window), as one real call of `verb` through it, in this process so the
   * recorder sees it. Resolve once the app has answered.
   */
  doors: Readonly<Record<string, (verb: string) => unknown>>;
  /** A harmless verb that every door can call. */
  verb: string;
  /** How long to wait for one call before moving on. Default 2 s. */
  timeoutMs?: number;
}

export type DoorReport = { doors: number; events: number };

/** One call through each door must publish exactly one valid event naming the verb, so no door skips the seam. */
export async function assertDoorEmits(options: DoorOptions): Promise<DoorReport> {
  const { recorder, doors, verb, timeoutMs = 2000 } = options;
  const ways = Object.entries(doors);
  if (ways.length === 0) throw new Error('assertDoorEmits: no doors given');
  flushRollUps();
  const start = recorder.events.length;
  const problems: string[] = [];
  for (const [door, call] of ways) {
    const before = recorder.events.length;
    await settle(() => call(verb), timeoutMs);
    const problem = eventProblem(verb, recorder.events.slice(before));
    if (problem) problems.push(`${door}: ${problem}`);
  }
  if (problems.length > 0) {
    throw new Error(`assertDoorEmits: ${verb}\n${listed(problems)}`);
  }
  return { doors: ways.length, events: recorder.events.length - start };
}

export interface FailureOptions {
  manifest: ObserverManifest;
  recorder: EventRecorder;
  /** The app's seam, with the handler of `verb` stubbed to throw. */
  callThroughSeam: SeamCall;
  /** A read: declared `read-only`, not a task. */
  verb: string;
  /** Input the seam accepts, so that the call gets as far as the handler. Default `{}`. */
  input?: Record<string, unknown>;
  /** A caller the app accepts. Default `human:ui`. */
  acceptedPrincipal?: string;
  /** How long to wait for the call before moving on. Default 2 s. */
  timeoutMs?: number;
}

/**
 * A read whose handler throws must be recorded once, as a `change`: the app's seam calls `observer.failed(ids)`.
 * Without it the failure is rolled up with the reads that worked.
 */
export async function assertFailureIsChange(options: FailureOptions): Promise<void> {
  const { manifest, recorder, callThroughSeam, verb, input = {}, timeoutMs = 2000 } = options;
  const principal = options.acceptedPrincipal ?? ACCEPTED_PRINCIPAL;
  const fail = (why: string): never => {
    throw new Error(`assertFailureIsChange: ${verb}: ${why}`);
  };
  const traits = indexTraits(manifest).get(verb);
  if (!traits) fail('not in the manifest');
  if (!traits?.read) fail('not a read, so it is a change anyway and nothing is checked');
  if (traits?.refuses(principal)) {
    fail(`the fence refuses ${principal}, so the handler is never reached`);
  }
  flushRollUps();
  const before = recorder.events.length;
  await settle(() => callThroughSeam(verb, structuredClone(input), principal), timeoutMs);
  const published = recorder.events.slice(before);
  const problem = eventProblem(verb, published);
  if (problem) {
    fail(`${problem} (build the observer with roll-up on, and record the call once)`);
  }
  if (published[0]?.kind !== 'change') {
    fail(
      'the failed call was recorded as a read: call observer.failed(ids) when the handler throws',
    );
  }
}

export const UNSAFE_MARKER = 'fli-unsafe-marker-7f3a';

/**
 * Put a marker string in every input of every verb: it may appear in an event only as the value of a parameter the
 * manifest marks safe (or as a record id in a result field marked `logRef`). A marker with a space in it (free text) or
 * shaped like a path may not appear at all, marked or not.
 * `params` lists each verb's parameter names (an OpenRPC document supplies its own).
 */
export async function assertUnsafeInputsNeverAppear(
  options: KitOptions & { params?: (verb: string) => readonly string[] },
): Promise<KitReport> {
  const { recorder, callThroughSeam, timeoutMs = 2000 } = options;
  const index = indexManifest(options.manifest);
  const paramsOf = options.params ?? paramNames(options.manifest);
  const problems: string[] = [];
  let seen = 0;
  flushRollUps();
  for (const [name, safe] of index) {
    const names = [...new Set([...paramsOf(name), 'fliUnknownParam'])];
    const flat = Object.fromEntries(names.map((p) => [p, `${UNSAFE_MARKER}:${p}`]));
    const nested = Object.fromEntries(
      names.map((p) => [p, { [`${UNSAFE_MARKER}:${p}`]: UNSAFE_MARKER }]),
    );
    const spaced = Object.fromEntries(names.map((p) => [p, `${UNSAFE_MARKER} ${p}`]));
    const path = Object.fromEntries(names.map((p) => [p, `/Users/${UNSAFE_MARKER}/${p}`]));
    const calls = principalsOf(options).flatMap((who) =>
      [flat, nested, spaced, path].map((i) => [who, i] as const),
    );
    for (const [principal, input] of calls) {
      const before = recorder.events.length;
      await settle(() => callThroughSeam(name, structuredClone(input), principal), timeoutMs);
      for (const event of recorder.events.slice(before)) {
        seen++;
        const allowed = Object.fromEntries(
          Object.entries((event.params ?? {}) as Record<string, unknown>).filter(
            ([p, value]) => !(safe.has(p) && value === flat[p]),
          ),
        );
        // A run id copied from a safe parameter into `ids.run` is that parameter, not a leak.
        // `refs` (left out below) holds only result fields the manifest marks: an id echoed back there is meant.
        const ids = { ...event.ids };
        const params = (event.params ?? {}) as Record<string, unknown>;
        if (Object.entries(params).some(([p, v]) => safe.has(p) && v === ids.run)) delete ids.run;
        if (
          JSON.stringify({ ...event, ids, refs: undefined, params: allowed }).includes(
            UNSAFE_MARKER,
          )
        ) {
          problems.push(`${name}: an unmarked input, free text or a path appears in its event`);
        }
      }
    }
  }
  if (seen === 0) {
    throw new Error('assertUnsafeInputsNeverAppear: no events at all, so nothing was checked');
  }
  if (problems.length > 0) {
    throw new Error(`assertUnsafeInputsNeverAppear:\n${listed([...new Set(problems)])}`);
  }
  return { verbs: index.size, events: seen };
}

/** Each verb's parameter names, from either form of manifest. */
function paramNames(manifest: ObserverManifest): (verb: string) => readonly string[] {
  const methods = (manifest as { methods?: unknown }).methods;
  if (Array.isArray(methods)) {
    const byName = new Map(
      (methods as { name: string; params?: { name: string }[] }[]).map((m) => [
        m.name,
        (m.params ?? []).map((p) => p.name),
      ]),
    );
    return (verb) => byName.get(verb) ?? [];
  }
  const set = manifest as Record<string, { input: unknown }>;
  return (verb) => [...inputFields(set[verb]?.input).keys()];
}

export type TroubleMode = 'down' | 'slow' | 'error';

export type TroubledService = { url: string; close(): Promise<void> };

/** An event service in trouble, on a free port: nothing listening, never answering, or answering 500. */
export async function troubledService(mode: TroubleMode): Promise<TroubledService> {
  const server = createServer((_req, res) => {
    if (mode === 'error') res.writeHead(500).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const close = (): Promise<void> =>
    new Promise((resolve) => {
      if (!server.listening) return resolve();
      server.closeAllConnections();
      server.close(() => resolve());
    });
  if (mode === 'down') await close();
  return { url, close };
}

export interface TroubleOptions {
  /** Build the app's seam with this publisher, as the app wires it. */
  build: (publish: (event: ToolEvent) => void) => SeamCall | Promise<SeamCall>;
  /** A harmless verb to call. */
  verb: string;
  input?: Record<string, unknown>;
  principal?: string;
  calls?: number;
  /** How much longer the whole run may take than with publishing doing nothing. Default 500 ms. */
  slackMs?: number;
}

/** With the event service down, slow or failing, calls take no longer and never fail because of it. */
export async function assertTroubleNeverSlowsCalls(options: TroubleOptions): Promise<void> {
  const { verb, input = {}, principal = PROBE_PRINCIPAL, calls = 50, slackMs = 500 } = options;
  const run = async (publish: (event: ToolEvent) => void) => {
    const call = await options.build(publish);
    let failed = 0;
    const started = performance.now();
    for (let i = 0; i < calls; i++) {
      if (await settle(() => call(verb, input, principal), 30_000)) failed++;
    }
    return { ms: performance.now() - started, failed };
  };
  const baseline = await run(() => {});
  for (const mode of ['down', 'slow', 'error'] as const) {
    const service = await troubledService(mode);
    const publisher = createPublisher({ url: service.url, log: () => {} });
    let handed = 0;
    try {
      const got = await run((event) => {
        handed++;
        publisher.publish(event);
      });
      if (handed === 0) {
        throw new Error(
          `assertTroubleNeverSlowsCalls: ${verb} published nothing, so nothing was checked`,
        );
      }
      if (got.failed !== baseline.failed) {
        throw new Error(
          `assertTroubleNeverSlowsCalls: ${mode}: ${got.failed} of ${calls} calls failed (${baseline.failed} without it)`,
        );
      }
      if (got.ms > baseline.ms + slackMs) {
        throw new Error(
          `assertTroubleNeverSlowsCalls: ${mode}: ${calls} calls took ${Math.round(got.ms)} ms (${Math.round(baseline.ms)} ms without it)`,
        );
      }
    } finally {
      await publisher.close(0);
      await service.close();
    }
  }
}

/** The app's skill and tool list agree with its manifest: `fli-skill check`, inside the app's own tests. */
export async function assertOneSource(options: { root: string }): Promise<void> {
  const problems = checkSkill(loadSkillProject(options.root));
  if (problems.length > 0) {
    throw new Error(
      `assertOneSource: ${problems.length} problem(s)\n${listed(problems.map(problemText))}`,
    );
  }
}

export interface McpDriveOptions {
  /** The app's adapter, pointed at its real door in this process, so the recorder sees the calls. */
  server: McpServer;
  /** A read verb that takes no input. */
  readVerb: string;
  /** A call only a person may make. */
  humanOnlyCall: { tool: string; input: Record<string, unknown> };
  recorder: EventRecorder;
  /**
   * Whether the adapter has a gap sink. `true`: the refusal and `gap_record` must file a record; `false`: they must say
   * none could be filed. Left out, either is accepted, but the stop line and a gap line are always required.
   */
  gapFiled?: boolean;
}

type McpReply = {
  result?: {
    tools?: { name: string }[];
    content?: { text: string }[];
    structuredContent?: { stop?: unknown; gap?: { filed?: unknown; trace?: unknown } };
    isError?: boolean;
  };
  error?: { message: string };
};

/**
 * The adapter reaches the app's seam: a read answers and is recorded once under an agent's name, and a person's call is
 * refused `forbidden` there, not by the adapter. The refusal also has to end the job: the answer says to stop, carries
 * the gap line (filed, or none could be) and `structuredContent.stop`. If the adapter serves `gap_record`, a call to it
 * has to answer the same way.
 */
export async function assertMcpDrives(options: McpDriveOptions): Promise<void> {
  const { server, readVerb, humanOnlyCall, recorder, gapFiled } = options;
  const fail = (why: string): never => {
    throw new Error(`assertMcpDrives: ${why}`);
  };
  const meta = {
    'io.modelcontextprotocol/protocolVersion': MCP_PROTOCOL_VERSION,
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  const ask = async (method: string, params: Record<string, unknown> = {}) => {
    const reply = (await server.handle({
      jsonrpc: '2.0',
      id: method,
      method,
      params: { ...params, _meta: meta },
    })) as McpReply;
    if (!reply.result) fail(`${method}: ${reply.error?.message ?? 'no answer'}`);
    return reply.result as NonNullable<McpReply['result']>;
  };
  await ask('server/discover');
  const tool = readVerb.replaceAll('.', '_');
  const names = ((await ask('tools/list')).tools ?? []).map((t) => t.name);
  for (const wanted of [tool, humanOnlyCall.tool]) {
    if (!names.includes(wanted)) fail(`no tool ${wanted}`);
  }
  const recorded = async (name: string, input: Record<string, unknown>) => {
    flushRollUps();
    const before = recorder.events.length;
    const result = await ask('tools/call', { name, arguments: input });
    flushRollUps();
    const events = recorder.events.slice(before);
    const verb = name === tool ? readVerb : (events[0]?.tool ?? name);
    const problem = eventProblem(verb, events);
    if (problem) fail(`${name}: ${problem}`);
    const who = events[0]?.principal ?? '';
    if (!who.startsWith('agent:')) fail(`${name}: recorded as ${who}, not as an agent`);
    return { result, said: result.content?.[0]?.text ?? '' };
  };
  const read = await recorded(tool, {});
  if (read.result.isError) fail(`${tool} failed: ${read.said}`);
  const refused = await recorded(humanOnlyCall.tool, humanOnlyCall.input);
  if (!refused.result.isError || !refused.said.startsWith('forbidden:')) {
    fail(`${humanOnlyCall.tool} was not refused forbidden: ${refused.said}`);
  }
  if (!refused.said.includes(MCP_STOP_PERSON_ONLY)) {
    fail(`${humanOnlyCall.tool}: the refusal does not tell the agent to stop: ${refused.said}`);
  }
  const gapLine = (name: string, said: string, structured: McpReply['result']): void => {
    const filed = said.includes(GAP_FILED_START);
    const notFiled = said.includes(GAP_NOT_FILED);
    if (!filed && !notFiled) fail(`${name}: the answer has no gap line: ${said}`);
    if (gapFiled !== undefined && filed !== gapFiled) {
      fail(`${name}: expected a gap record ${gapFiled ? 'filed' : 'not filed'}: ${said}`);
    }
    const sc = structured?.structuredContent;
    if (sc?.stop !== true) return fail(`${name}: structuredContent.stop is not true`);
    if (sc.gap?.filed !== filed || typeof sc.gap.trace !== 'string') {
      fail(`${name}: structuredContent.gap does not match the gap line`);
    }
  };
  gapLine(humanOnlyCall.tool, refused.said, refused.result);
  if (names.includes(GAP_TOOL_NAME)) {
    const said = await ask('tools/call', {
      name: GAP_TOOL_NAME,
      arguments: {
        what: 'needed a capability the app has no tool for',
        why: 'there is no tool for it',
        fix: 'add the capability',
      },
    });
    gapLine(GAP_TOOL_NAME, said.content?.[0]?.text ?? '', said);
  }
}

export * from './sample-project.js';
export { assertLifecycle, type LifecycleDoor, type LifecycleOptions } from './lifecycle-kit.js';
