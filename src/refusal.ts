import { JSONRPC_CODES, SUITE_FAILURE_CODES, type Refusal } from './failure-codes.js';

/**
 * One shape for the answers a door gives BEFORE its seam (door standard D5): a bad token, a bad caller name, a host
 * guard, a wrong content type. JSON-RPC 2.0 error, `data.failureMode` in kebab, a plain message, the right HTTP
 * status, and the app's old fields beside the new ones. Browser-safe.
 */

/** The name of a caller nobody has identified, as the event records it. */
const STRANGER = 'agent:anonymous';

const STATUS: Readonly<Record<string, number>> = {
  unauthorized: 401,
  forbidden: 403,
  'unknown-capability': 404,
  'not-found': 404,
  'app-busy': 409,
  'unsupported-media-type': 415,
  'rate-limited': 429,
  internal: 500,
};

const STANDARD_CODES: Readonly<Record<string, number>> = {
  'unknown-capability': JSONRPC_CODES.methodNotFound,
  'invalid-input': JSONRPC_CODES.invalidParams,
  internal: JSONRPC_CODES.internalError,
};

/** `invalidInput` / `permission_denied` → `invalid-input` / `permission-denied`. A kebab name is unchanged. */
export function kebabFailureMode(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replaceAll('_', '-')
    .toLowerCase();
}

export type DoorRefusalOptions = {
  /** The HTTP status, when the name's usual one (else 400) is wrong. */
  status?: number;
  /** The request's JSON-RPC id, when the door has read it. Default null. */
  id?: string | number | null;
  /** The app's frozen name → code table; a name it does not hold takes the suite's number. */
  codes?: Readonly<Record<string, number>>;
  /**
   * The app's old answer, kept beside the new: `body` is merged into the top level, `error` into `error`, and wins
   * there (until v0.60.0 an old string `code` stays; the number is always in `error.data.code`). `jsonrpc` and
   * `error.data.failureMode` cannot be replaced.
   */
  keep?: { body?: Record<string, unknown>; error?: Record<string, unknown> };
  /**
   * Also record the refusal as an event: `agent:anonymous`, no inputs, no ids. Off unless given. `verb` is the name
   * the request asked for; one that is not in the manifest is not published.
   */
  record?: {
    observer: { refused(name: string, input: unknown, principal: string): unknown };
    verb: unknown;
  };
};

export type DoorRefusal = {
  status: number;
  body: {
    jsonrpc: '2.0';
    id: string | number | null;
    error: {
      code: unknown;
      message: string;
      data: { failureMode: string; code: number; details?: unknown; was?: string };
      [old: string]: unknown;
    };
    [old: string]: unknown;
  };
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Build the answer: send `body` as JSON with `status`. Never throws. */
export function doorRefusal(refusal: Refusal, options: DoorRefusalOptions = {}): DoorRefusal {
  const { failureMode: given, message, details } = refusal;
  const failureMode = kebabFailureMode(given);
  const own = options.codes ?? {};
  const suite: Readonly<Record<string, number>> = SUITE_FAILURE_CODES;
  const code =
    [own[failureMode], own[given], suite[failureMode], STANDARD_CODES[failureMode]].find(
      (c) => typeof c === 'number',
    ) ?? JSONRPC_CODES.internalError;
  const { data: oldData, ...oldError } = options.keep?.error ?? {};
  if (options.record && typeof options.record.verb === 'string') {
    try {
      options.record.observer.refused(options.record.verb, {}, STRANGER);
    } catch {
      /* recording never costs a refusal */
    }
  }
  return {
    status: options.status ?? STATUS[failureMode] ?? 400,
    body: {
      ...options.keep?.body,
      jsonrpc: '2.0',
      id: options.id ?? null,
      error: {
        code,
        message,
        ...oldError,
        data: {
          ...(isObject(oldData) ? oldData : {}),
          failureMode,
          code,
          ...(details === undefined ? {} : { details }),
          ...(failureMode === given ? {} : { was: given }),
        },
      },
    },
  };
}
