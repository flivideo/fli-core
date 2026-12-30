import { z } from 'zod';
import {
  describeCapabilities,
  type CallOption,
  type CapabilityContract,
  type CapabilityMeta,
} from './capability.js';
import type { ToolEventIds } from './event-schema.js';
import { JSONRPC_CODES, failureCode, type Refusal } from './failure-codes.js';
import { X_LOG_REF } from './log-ref.js';
import { X_LOG_SAFE } from './log-safe.js';

/**
 * One OpenRPC generator for every Fli app (agent-drivable step 2), built from FliCast's `scripts/gen-openrpc.mjs`.
 * OpenRPC, not OpenAPI: the apps are verb-shaped — one seam, many named methods — so there is no resource tree to
 * model. What no stock spec carries rides under `x-`: principals, the ★ fence, side effects, failure modes.
 *
 * Also here: `answerJsonRpc`, the JSON-RPC 2.0 door every app would otherwise hand-roll. It maps a named refusal to
 * its stable code and always puts the name in `error.data.failureMode`.
 */

export const OpenRpcServer = z.object({
  name: z.string(),
  url: z.string(),
  summary: z.string().optional(),
  variables: z
    .record(z.string(), z.object({ default: z.string(), description: z.string().optional() }))
    .optional(),
});
export type OpenRpcServer = z.infer<typeof OpenRpcServer>;

/** The generated document, loosely typed: enough for the page renderer and tests to read. */
export const OpenRpcDocument = z.looseObject({
  openrpc: z.literal('1.3.2'),
  info: z.looseObject({
    title: z.string(),
    version: z.string(),
    description: z.string().optional(),
  }),
  servers: z.array(OpenRpcServer),
  methods: z.array(
    z.looseObject({
      name: z.string(),
      summary: z.string(),
      params: z.array(
        z.looseObject({ name: z.string(), required: z.boolean(), schema: z.unknown() }),
      ),
      errors: z.array(z.looseObject({ code: z.number(), message: z.string() })),
      'x-principals': z.array(z.string()),
      'x-human-only': z.union([z.boolean(), z.object({ when: z.string() })]),
    }),
  ),
});
export type OpenRpcDocument = z.infer<typeof OpenRpcDocument>;

export interface OpenRpcOptions {
  title: string;
  /** App version, and the API version when it moves separately (`0.3.1+api1`). */
  version: string;
  description?: string;
  servers: OpenRpcServer[];
  capabilities: Record<string, CapabilityContract>;
  /** The app's frozen name → code table (`defineFailureCodes`). */
  codes: Readonly<Record<string, number>>;
  /** Typed details per refusal name (zod), e.g. `{ ...SUITE_REFUSAL_DETAILS, overlap: OverlapDetails }`. */
  refusalDetails?: Readonly<Record<string, z.ZodType>>;
  /** Refusals ANY call can make (a bad principal, bad input, an unknown name, a fault) — listed on every method. */
  alwaysPossible?: readonly string[];
  /** Where the document came from, for `x-generated-by`. */
  generatedBy?: string;
  /**
   * What each method's `result.schema` describes. `value` (the standard): the bare value the door sends as JSON-RPC
   * `result`. `envelope` (the default until v0.60.0): `{ ok, value }` with the value's schema under `x-value`.
   * Read either with `resultValueSchema`.
   */
  result?: 'value' | 'envelope';
}

/** The marker on a method's `result` that says its schema is the bare value. */
export const X_RESULT_SHAPE = 'x-shape';

/**
 * The schema of a verb's value, from a manifest method of either shape; undefined when the method says neither. A
 * generator of your own that writes the bare shape must mark it: `result['x-shape'] = 'value'`.
 */
export function resultValueSchema(method: unknown): unknown {
  const result = (method as { result?: unknown } | null | undefined)?.result;
  if (typeof result !== 'object' || result === null) return undefined;
  const { schema, [X_RESULT_SHAPE]: shape } = result as Record<string, unknown>;
  if (shape === 'value') return schema;
  return typeof schema === 'object' && schema !== null
    ? (schema as Record<string, unknown>)['x-value']
    : undefined;
}

const CALL_OPTIONS: Record<CallOption, { schema: object; description: string }> = {
  dryRun: {
    schema: { type: 'boolean' },
    description: 'Answer what would happen and change nothing.',
  },
  because: { schema: { type: 'string' }, description: 'Why the caller is doing this.' },
  idempotencyKey: {
    schema: { type: 'string' },
    description: 'A repeat with the same key is not done twice.',
  },
  expectVersion: {
    schema: { type: ['integer', 'string'] },
    description: 'Refuse if the thing being changed is no longer at this version.',
  },
};

const resultOf = (shape: 'value' | 'envelope', value: unknown) =>
  shape === 'value'
    ? {
        name: 'result',
        description: 'The value, sent as JSON-RPC `result`. A refusal is a JSON-RPC `error`.',
        schema: value,
        [X_RESULT_SHAPE]: 'value',
      }
    : { ...ENVELOPE, schema: { ...ENVELOPE.schema, 'x-value': value } };

const ENVELOPE = {
  name: 'result',
  description: 'The call envelope: `ok: true` with the value, or `ok: false` with a named refusal.',
  schema: {
    oneOf: [
      { type: 'object', required: ['ok', 'value'], properties: { ok: { const: true }, value: {} } },
      {
        type: 'object',
        required: ['ok', 'error'],
        properties: { ok: { const: false }, error: { type: 'object' } },
      },
    ],
  },
};

function paramsOf(meta: CapabilityMeta) {
  const schema = meta.input as {
    type?: string;
    properties?: Record<string, { description?: string }>;
    required?: string[];
  };
  if (schema?.type !== 'object' || !schema.properties) {
    return [{ name: 'input', required: true, schema }];
  }
  const required = new Set(schema.required ?? []);
  const safe = new Set(meta.logSafe);
  return Object.entries(schema.properties).map(([name, s]) => ({
    name,
    required: required.has(name),
    ...(s.description ? { summary: s.description } : {}),
    schema: s,
    ...(safe.has(name) ? { [X_LOG_SAFE]: true } : {}),
  }));
}

/** Build the document. Deterministic: the same set gives byte-identical `openRpcText` output. */
export function toOpenRpc(options: OpenRpcOptions): OpenRpcDocument {
  const always = options.alwaysPossible ?? ['forbidden'];
  const detailSchemas = Object.fromEntries(
    Object.entries(options.refusalDetails ?? {}).map(([mode, schema]) => [
      mode,
      z.toJSONSchema(schema, { unrepresentable: 'any' }),
    ]),
  );
  const metas = describeCapabilities(options.capabilities);
  const methods = metas.map((meta) => {
    const modes = [...new Set([...meta.failureModes, ...always])];
    return {
      name: meta.name,
      summary: meta.description,
      tags: [
        { name: meta.family },
        ...(meta.humanOnly === true ? [{ name: 'human-only' }] : []),
        ...(meta.permission === 'agent-on-word' ? [{ name: 'agent-on-word' }] : []),
      ],
      paramStructure: 'by-name',
      params: paramsOf(meta),
      result: {
        ...resultOf(options.result ?? 'envelope', meta.output),
        ...(meta.logRef ? { [X_LOG_REF]: meta.logRef } : {}),
      },
      errors: modes
        .map((mode) => ({
          code: failureCode(options.codes, mode),
          message: mode,
          data: {
            type: 'object',
            required: ['failureMode'],
            properties: { failureMode: { const: mode }, details: detailSchemas[mode] ?? {} },
          },
        }))
        .sort((a, b) => b.code - a.code || a.message.localeCompare(b.message)),
      'x-kind': meta.kind,
      'x-family': meta.family,
      'x-principals': meta.principals,
      'x-human-only': meta.humanOnly,
      'x-permission': meta.permission,
      'x-side-effects': meta.sideEffects,
      'x-idempotent': meta.idempotent,
      'x-confirmation-required': meta.confirmationRequired,
      'x-expected-duration': meta.expectedDuration,
      'x-failure-modes': meta.failureModes,
      'x-required': meta.required,
      ...(meta.aliases ? { 'x-aliases': meta.aliases } : {}),
      ...(meta.options
        ? {
            'x-call-options': meta.options.map((name) => ({ name, ...CALL_OPTIONS[name] })),
          }
        : {}),
    };
  });
  const fenced = methods.filter((m) => m['x-human-only'] !== false).length;
  return {
    openrpc: '1.3.2',
    info: {
      title: options.title,
      version: options.version,
      description: [
        options.description ?? '',
        `${methods.length} methods; ${fenced} are human-only in whole or in part (\`x-human-only\`) and refused with \`forbidden\` for agent and cli principals.`,
        'Every error carries `data.failureMode` (the canonical name) beside the integer code.',
      ]
        .filter(Boolean)
        .join('\n\n'),
    },
    servers: options.servers,
    methods,
    'x-failure-codes': Object.fromEntries(
      Object.entries(options.codes).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    ),
    ...(options.generatedBy ? { 'x-generated-by': options.generatedBy } : {}),
  };
}

/** The document as committed text (stable key order, trailing newline) — compare it for an `api:check`. */
export function openRpcText(doc: OpenRpcDocument): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}

// ── The JSON-RPC 2.0 door ────────────────────────────────────────────────────────────────────────────────────────────

export const JsonRpcRequest = z.object({
  jsonrpc: z.literal('2.0'),
  method: z.string().min(1),
  params: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]).optional(),
  id: z.union([z.string(), z.number(), z.null()]).optional(),
});
export type JsonRpcRequest = z.infer<typeof JsonRpcRequest>;

/**
 * A request a door refused before the seam: the name it asked for, its by-name params (none when positional), and the
 * failure mode of the refusal.
 */
export type RefusedRequest = {
  method: string;
  params: Record<string, unknown>;
  failureMode: string;
};

/** Tell of one refused request that names a method. A listener that throws changes nothing. */
function tell(
  raw: unknown,
  failureMode: string,
  refused: ((request: RefusedRequest) => void) | undefined,
): void {
  if (!refused || typeof raw !== 'object' || raw === null) return;
  const { method, params } = raw as { method?: unknown; params?: unknown };
  if (typeof method !== 'string') return;
  try {
    const named = typeof params === 'object' && params !== null && !Array.isArray(params);
    refused({ method, params: named ? (params as Record<string, unknown>) : {}, failureMode });
  } catch {
    /* telling never costs an answer */
  }
}

/**
 * For a request, or a whole batch, that the app refuses for its caller before `answerJsonRpc` sees it (a batch claiming
 * a person with no token): each one that names a method is told, once, as `forbidden`.
 */
export function tellRefused(body: unknown, refused: (request: RefusedRequest) => void): void {
  for (const one of Array.isArray(body) ? body : [body]) tell(one, 'forbidden', refused);
}

/**
 * The one way a door's refusal is recorded: through `observer.refused`, as `agent:anonymous`, so only a known verb is
 * published, with its marked params and no message. Of `ids` only the trace and run number are kept: a refused caller's
 * claim of who they are is not. Give it to `answerJsonRpc` as `refused`, or to `tellRefused`.
 */
export function recordRefused(
  observer: {
    refused(
      name: string,
      input: unknown,
      principal: string,
      ids?: ToolEventIds,
      failureMode?: string,
    ): unknown;
  },
  ids: ToolEventIds = {},
): (request: RefusedRequest) => void {
  const { trace, run } = ids;
  return ({ method, params, failureMode }) => {
    observer.refused(method, params, 'agent:anonymous', { trace, run }, failureMode);
  };
}

/** What an app's seam answers: the value, or a named refusal. */
export type CallAnswer = { ok: true; value: unknown } | { ok: false; error: Refusal };

export interface JsonRpcOptions {
  codes: Readonly<Record<string, number>>;
  /** The app's names for the three standard cases, when it does not use these. */
  names?: { unknownCapability?: string; invalidInput?: string; internal?: string };
  /**
   * Refuse a notification (a request with no `id`) instead of running it. JSON-RPC lets a server stay silent on one,
   * but on a seam whose verbs edit a document and mint undo entries, fire-and-forget means a write lands and its
   * refusal — or its success — is never heard. Off by default: the spec behaviour stays the default.
   */
  refuseNotifications?: boolean;
  /**
   * Told of each request refused here for its shape (no `id` when those are refused, a bad envelope, positional params),
   * so the app records it: `recordRefused(observer, ids)`. Never told of a call that reached the seam.
   */
  refused?: (request: RefusedRequest) => void;
}

/**
 * Answer one JSON-RPC request (or a batch) through the app's seam. Returns `null` for a lone notification (no `id`),
 * per spec. `call` receives the method and by-name params; positional params are refused as invalid.
 */
export async function answerJsonRpc(
  body: unknown,
  call: (method: string, params: Record<string, unknown>) => Promise<CallAnswer>,
  options: JsonRpcOptions,
): Promise<unknown> {
  if (Array.isArray(body)) {
    if (body.length === 0) return invalidRequest(null);
    const answers = await Promise.all(body.map((one) => answerOne(one, call, options)));
    const kept = answers.filter((a) => a !== null);
    return kept.length > 0 ? kept : null;
  }
  return answerOne(body, call, options);
}

function invalidRequest(id: unknown) {
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error: { code: JSONRPC_CODES.invalidRequest, message: 'Not a JSON-RPC 2.0 request.' },
  };
}

async function answerOne(
  raw: unknown,
  call: (method: string, params: Record<string, unknown>) => Promise<CallAnswer>,
  options: JsonRpcOptions,
): Promise<unknown> {
  const request = JsonRpcRequest.safeParse(raw);
  const invalidName = options.names?.invalidInput ?? 'invalid-input';
  if (!request.success) {
    tell(raw, invalidName, options.refused);
    const id = typeof raw === 'object' && raw !== null ? (raw as { id?: unknown }).id : null;
    return invalidRequest(id);
  }
  const { method, params, id } = request.data;
  if (id === undefined && options.refuseNotifications) {
    tell(raw, invalidName, options.refused);
    return {
      jsonrpc: '2.0',
      id: null,
      error: {
        code: JSONRPC_CODES.invalidRequest,
        message: `${method}: notifications (no "id") are refused here — a write would land unheard. Send an "id".`,
        data: { failureMode: invalidName },
      },
    };
  }
  let answer: CallAnswer;
  if (Array.isArray(params)) {
    tell(raw, invalidName, options.refused);
    answer = {
      ok: false,
      error: { failureMode: invalidName, message: 'Params must be by name (an object).' },
    };
  } else {
    try {
      answer = await call(method, params ?? {});
    } catch (error) {
      answer = {
        ok: false,
        error: {
          failureMode: options.names?.internal ?? 'internal',
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }
  if (id === undefined) return null;
  if (answer.ok) return { jsonrpc: '2.0', id, result: answer.value };
  const { failureMode, message, details } = answer.error;
  const standard: Record<string, number> = {
    [options.names?.unknownCapability ?? 'unknown-capability']: JSONRPC_CODES.methodNotFound,
    [invalidName]: JSONRPC_CODES.invalidParams,
    [options.names?.internal ?? 'internal']: JSONRPC_CODES.internalError,
  };
  const code =
    options.codes[failureMode] ?? standard[failureMode] ?? failureCode(options.codes, failureMode);
  return {
    jsonrpc: '2.0',
    id,
    error: {
      code,
      message,
      data: details === undefined ? { failureMode } : { failureMode, details },
    },
  };
}
