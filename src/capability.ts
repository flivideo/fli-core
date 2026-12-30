import { z } from 'zod';
import { MAX_FIELD_CHARS } from './event-schema.js';
import type { ForbiddenDetails, Refusal } from './failure-codes.js';
import { logRefProblem } from './log-ref.js';
import { logSafeProblem } from './log-safe.js';

/**
 * The capability contract (agent-drivable step 2, David 2026-09-23), modelled on FliCast's `defineCapability`
 * (flicast `src/core/capability.ts`). A capability is a named verb with zod input and output, a kind, a side-effect
 * class, the refusals it can make and the principals allowed to call it. The contract is DATA: the handler stays in
 * the app, so an app can declare its set in a shared package and bind the handlers on the server.
 *
 * THE ★ FENCE. A human-only capability is refused for `agent` and `cli` principals by `authorize`, which every
 * door's seam calls beneath its adapters — deleting a CLI or an MCP server changes nothing about who may call what.
 * The fence is a contract for cooperating agents on one person's machine, not a security boundary: the bearer token
 * keeps other machines and web pages out; nothing keeps out a local process that chooses to lie about who it is.
 */

/**
 * Who is calling, by kind. The principal NAME is `human` or `human:<surface>`, `agent:<name>` (or `agent:<seat>@<rig>`,
 * an OpenRig seat; the whole string is the identity), `app:<name>` (one of our own apps calling by itself or on a
 * person's behalf; `authorize` fences it as an agent, and an app's own seam may open a named input to it, as FliTools
 * does for `overwrite`), or `cli`.
 */
export const PrincipalKind = z.enum(['human', 'agent', 'cli']);
export type PrincipalKind = z.infer<typeof PrincipalKind>;

export const PrincipalName = z
  .string()
  .regex(
    /^(human(:[\w.-]+)?|cli|agent:[\w.-]+(@[\w.-]+)?|app:[\w.-]+)$/,
    'human[:surface], agent:<name>[@<rig>], app:<name> or cli',
  );
export type PrincipalName = z.infer<typeof PrincipalName>;

/** The header a caller names itself in, on every Fli door. */
export const PRINCIPAL_HEADER = 'x-fli-principal';

/** The kind of a principal name, or null when it is not one: malformed, or over 200 characters. */
export function principalKind(name: string): PrincipalKind | null {
  // The shape first: it also answers for a caller that is not type-checked and sends no string.
  if (!PrincipalName.safeParse(name).success || name.length > MAX_FIELD_CHARS) return null;
  if (name === 'cli') return 'cli';
  return name.startsWith('agent:') || name.startsWith('app:') ? 'agent' : 'human';
}

/**
 * The name one of our own apps calls under. No anonymous callers from our own apps: every screen and every background
 * poller sends one of these in `x-fli-principal`.
 *
 * - `principalFor('ui')` → `human:ui`: a person acting on an app's screen.
 * - `principalFor('poller', 'flihub')` → `app:flihub-ui`: what that app asks for by itself, on a timer.
 */
export function principalFor(surface: 'ui'): PrincipalName;
export function principalFor(surface: 'poller', app: string): PrincipalName;
export function principalFor(surface: 'ui' | 'poller', app?: string): PrincipalName {
  if (surface === 'ui') return 'human:ui';
  if (app === undefined || !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(app)) {
    throw new Error(`principalFor: a poller needs its app's id, got ${JSON.stringify(app)}`);
  }
  return `app:${app}-ui`;
}

export const CapabilityKind = z.enum(['query', 'command', 'task', 'event']);
export type CapabilityKind = z.infer<typeof CapabilityKind>;

/** What calling it does to the world: nothing, an edit that can be taken back, one that cannot, or something outside. */
export const SideEffects = z.enum([
  'read-only',
  'reversible-write',
  'destructive',
  'external-side-effect',
]);
export type SideEffects = z.infer<typeof SideEffects>;

export const ExpectedDuration = z.enum(['fast', 'slow']);
export type ExpectedDuration = z.infer<typeof ExpectedDuration>;

/** Capability names are `family.verb` (`project.create`, `app.stop`, `system.quit`). */
export const CapabilityName = z
  .string()
  .regex(/^[a-z][a-z0-9-]*(\.[a-z][a-zA-Z0-9-]*)+$/, 'family.verb');

/** What a NEW capability name looks like: `family.verb`, deeper dots allowed, `words-with-dashes` in every part. */
export const KebabCapabilityName = z
  .string()
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*(\.[a-z][a-z0-9]*(-[a-z0-9]+)*)+$/, 'family.verb in kebab');

/**
 * The names that are not kebab and not on the grandfathered list: what an app must rename (keeping the old name in
 * `aliases`). Aliases themselves are old names and are never checked.
 */
export function nonKebabNames(
  names: Iterable<string>,
  grandfathered: readonly string[] = [],
): string[] {
  const kept = new Set(grandfathered);
  return [...names].filter((n) => !kept.has(n) && !KebabCapabilityName.safeParse(n).success);
}

/**
 * Old name → the verb that answers it, from a contract set's `aliases`. Throws when an old name is also a verb, or two
 * verbs claim it: a caller must never reach a different verb than the one it named.
 */
export function aliasesOf(
  set: Readonly<Record<string, { aliases?: readonly string[] }>>,
): Record<string, string> {
  const found = new Map<string, string>();
  for (const [name, contract] of Object.entries(set)) {
    for (const old of contract.aliases ?? []) {
      if (old === '') throw new Error(`${name}: an alias may not be empty`);
      if (Object.hasOwn(set, old)) {
        throw new Error(`${name}: the alias "${old}" is also the name of a verb`);
      }
      const other = found.get(old);
      if (other !== undefined) {
        throw new Error(`The alias "${old}" is claimed by both ${other} and ${name}`);
      }
      found.set(old, name);
    }
  }
  return Object.fromEntries(found);
}

/**
 * For the seam: the verb a called name means. A verb's own name is itself, an old name becomes the new one, anything
 * else comes back as it was (the seam then refuses it as unknown). Call it first, then record, fence and dispatch the
 * answer.
 */
export function verbResolver(
  set: Readonly<Record<string, { aliases?: readonly string[] }>>,
): (name: string) => string {
  const old = aliasesOf(set);
  return (name) => (Object.hasOwn(old, name) ? (old[name] as string) : name);
}

/**
 * The options a call may carry beside its inputs: `dryRun` (answer what would happen, change nothing), `because` (why
 * the caller is doing it), `idempotencyKey` (a repeat with the same key is not done twice) and `expectVersion` (refuse
 * if the thing has moved on). A contract declares the ones its seam honours; the manifest says so (`x-call-options`).
 * Declaring is a promise only: core does not read, strip or enforce them.
 */
export const CallOption = z.enum(['dryRun', 'because', 'idempotencyKey', 'expectVersion']);
export type CallOption = z.infer<typeof CallOption>;

/**
 * Human-only by input: the capability is open to agents, except when the input asks for the part only a person may
 * do (`project.migrate-layout` is a dry run for anyone; `{ apply: true }` is a person's). `note` says which, for docs.
 */
export type HumanOnlyWhen<I> = {
  when(input: I): boolean;
  note: string;
  /** What a call `when` picks out is: `human` (default, an agent is refused) or `agent-on-word` (an agent needs `onWord`). */
  state?: 'human' | 'agent-on-word';
};

/**
 * THE THREE STATES (David, 22 Nov 2026: "agents refused, agents allowed, agents with the human in the loop").
 *  - `human`          — refused for agents and the CLI (the old `humanOnly: true`).
 *  - `agent`          — open (the old `humanOnly: false`).
 *  - `agent-on-word`  — an agent may call it only carrying `onWord`: David's own words that asked for this change.
 *
 * HONESTLY: the door cannot hear David. `agent-on-word` is an audited promise, not proof. It makes the agent say whose
 * words it acts on, quote them, name the channel and the turn, and it makes the stamp visible and undoable. An agent
 * that invents a quote passes the door. The stronger variant, `agent-confirm` (the agent stages the change, David
 * accepts with one tap), is designed but not built.
 */
export const PermissionState = z.enum(['human', 'agent', 'agent-on-word']);
export type PermissionState = z.infer<typeof PermissionState>;

/** A contract's declared policy: the old booleans still read (`true` = human, `false` = agent), migrating on read. */
export type HumanOnlyPolicy<I> = boolean | 'agent-on-word' | HumanOnlyWhen<I>;

const wordCount = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;
/** The fewest words a quote may have: a name or a bare "yes" is not David's instruction. */
export const ON_WORD_MIN_WORDS = 3;

/**
 * The block an agent carries on an `agent-on-word` call. A verb that takes it declares `onWord: OnWord.optional()` in
 * its input (spread `onWordInput`), because `authorize` reads it from the parsed input.
 */
export const OnWord = z.object({
  quote: z
    .string()
    .max(1000)
    .refine((q) => wordCount(q) >= ON_WORD_MIN_WORDS, {
      message: `quote: David's own words, verbatim, at least ${ON_WORD_MIN_WORDS} words`,
    })
    .describe("David's own words that asked for this change, verbatim, not paraphrased."),
  channel: z
    .string()
    .regex(
      /^(phone|[a-z][\w-]*:[\w.@-]+)$/,
      'phone, or <kind>:<name> such as codex:zoe or claude:<session>',
    )
    .describe('Where David said it: phone, codex:zoe, claude:<session>, …'),
  turn: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe(
      'A reference to the conversation turn the quote came from (a message id, timestamp or line).',
    ),
});
export type OnWord = z.infer<typeof OnWord>;

/** Spread into the input of an `agent-on-word` verb: `z.object({ …, ...onWordInput })`. */
export const onWordInput = {
  onWord: OnWord.optional().describe(
    'Required from an agent: David’s own words that asked for this change. A person at the screen needs none.',
  ),
};

/** What a change made on David's word carries, kept in its history. `by` is the principal, `onWordOf` is fixed. */
export const OnWordStamp = z.object({
  by: z.string(),
  onWordOf: z.literal('david'),
  quote: z.string(),
  channel: z.string(),
  turn: z.string(),
  at: z.string(),
});
export type OnWordStamp = z.infer<typeof OnWordStamp>;

/** Build the stamp for a change. Pass the principal `authorize` accepted and the `onWord` it returned. */
export function onWordStamp(
  principal: string,
  onWord: OnWord,
  at: string = new Date().toISOString(),
): OnWordStamp {
  return {
    by: principal,
    onWordOf: 'david',
    quote: onWord.quote,
    channel: onWord.channel,
    turn: onWord.turn,
    at,
  };
}

/** The valid `onWord` block in an input, or null. */
export function onWordOf(input: unknown): OnWord | null {
  if (typeof input !== 'object' || input === null) return null;
  const parsed = OnWord.safeParse((input as { onWord?: unknown }).onWord);
  return parsed.success ? parsed.data : null;
}

/** A file a capability reads or writes (RPC Map step 3). `path` may hold `<placeholders>`; optional on every contract. */
export const CapabilityDataFile = z.object({
  path: z.string(),
  access: z.enum(['read', 'write']),
});
export type CapabilityDataFile = z.infer<typeof CapabilityDataFile>;

/** An event a capability causes (a socket message, a file others watch). Optional on every contract. */
export const CapabilityEvent = z.object({
  name: z.string(),
  channel: z.string().optional(),
  purpose: z.string().optional(),
});
export type CapabilityEvent = z.infer<typeof CapabilityEvent>;

export type CapabilityContract<I extends z.ZodType = z.ZodType, O extends z.ZodType = z.ZodType> = {
  kind: CapabilityKind;
  description: string;
  input: I;
  output: O;
  sideEffects: SideEffects;
  idempotent: boolean;
  /** The UI asks a person before calling it. Metadata only — the fence is `humanOnly`. */
  confirmationRequired: boolean;
  expectedDuration: ExpectedDuration;
  /** The refusals this capability can make on top of the ones any call can. */
  failureModes: readonly string[];
  /** Who may call it. A human-only capability allows `human` alone. */
  principals: readonly PrincipalKind[];
  /**
   * ★ The permission policy. `true` (human) or `false` (agent) as ever; `'agent-on-word'` (an agent needs `onWord`);
   * an object: only for the inputs `when` picks out, `state` saying whether those are human or agent-on-word.
   */
  humanOnly: HumanOnlyPolicy<z.infer<I>>;
  /** Files it reads / writes, for the global map. Documentation only; absent = not established. */
  dataFiles?: readonly CapabilityDataFile[];
  /** Events it causes, for the global map. Documentation only. */
  events?: readonly CapabilityEvent[];
  /**
   * Input fields whose values may be recorded in the event history (`x-log-safe` in the manifest). Ids only; absent =
   * nothing. A name that looks like a secret is refused.
   */
  logSafe?: readonly string[];
  /**
   * Result fields that hold the id of a record the call made or changed, each with its kind (`{ 'clips.clipId': 'clip' }`;
   * `x-log-ref` in the manifest). Only these go into an event's `refs`. Never mark an id made from a person's name.
   */
  logRef?: Readonly<Record<string, string>>;
  /** Old names this verb still answers to (`x-aliases` in the manifest). Resolve them with `verbResolver`. */
  aliases?: readonly string[];
  /** The call options this verb's seam honours (`x-call-options` in the manifest). */
  options?: readonly CallOption[];
};

type ContractInput<I extends z.ZodType, O extends z.ZodType> = Omit<
  CapabilityContract<I, O>,
  'principals' | 'humanOnly' | 'expectedDuration'
> &
  Partial<Pick<CapabilityContract<I, O>, 'principals' | 'humanOnly' | 'expectedDuration'>>;

/**
 * Declare one capability. Defaults: every principal, not human-only, fast. Throws when the declaration contradicts
 * itself — a human-only verb that lists agents, or no principals at all — so a bad one fails at import time.
 */
export function defineCapability<I extends z.ZodType, O extends z.ZodType>(
  contract: ContractInput<I, O>,
): CapabilityContract<I, O> {
  const humanOnly = contract.humanOnly ?? false;
  const principals =
    contract.principals ?? (humanOnly === true ? ['human'] : PrincipalKind.options);
  if (principals.length === 0) throw new Error(`${contract.description}: no principal may call it`);
  if (humanOnly === true && principals.some((p) => p !== 'human')) {
    throw new Error(`${contract.description}: human-only but allows ${principals.join(', ')}`);
  }
  const unsafe = logSafeProblem(contract.input, contract.logSafe ?? []);
  if (unsafe) throw new Error(`${contract.description}: ${unsafe}`);
  const badRef = logRefProblem(contract.output, contract.logRef ?? {});
  if (badRef) throw new Error(`${contract.description}: ${badRef}`);
  for (const option of contract.options ?? []) CallOption.parse(option);
  return {
    ...contract,
    expectedDuration: contract.expectedDuration ?? 'fast',
    principals,
    humanOnly,
  };
}

export type DefineCapabilitiesOptions = {
  /**
   * The names that were camelCase before the kebab rule and have not been renamed yet. Passing it (even `[]`) makes the
   * rule strict: any other name that is not kebab throws. Without it such a name only warns.
   */
  grandfathered?: readonly string[];
};

/**
 * Check a whole set's names once, where it is declared. Returns the set unchanged. A name must be `family.verb`; a new
 * name must also be kebab (see `grandfathered`). An `aliases` clash throws.
 */
export function defineCapabilities<S extends Record<string, CapabilityContract>>(
  set: S,
  options: DefineCapabilitiesOptions = {},
): S {
  const bad = Object.keys(set).filter((name) => !CapabilityName.safeParse(name).success);
  if (bad.length > 0) throw new Error(`Capability names must be family.verb: ${bad.join(', ')}`);
  aliasesOf(set);
  const camel = nonKebabNames(Object.keys(set), options.grandfathered);
  if (camel.length > 0) {
    const said = `Capability names must be kebab (words-with-dashes): ${camel.join(', ')}`;
    if (options.grandfathered) throw new Error(said);
    console.warn(
      `${said}. Rename each and list the old name in its \`aliases\`; until then pass them as \`grandfathered\`.`,
    );
  }
  return set;
}

/** The state a call with this input is in: the old booleans migrate (`true` → human, `false` → agent). */
export function permissionOf(contract: CapabilityContract, input?: unknown): PermissionState {
  const { humanOnly } = contract;
  if (humanOnly === true) return 'human';
  if (humanOnly === false) return 'agent';
  if (humanOnly === 'agent-on-word') return 'agent-on-word';
  if (input === undefined || !humanOnly.when(input)) return 'agent';
  return humanOnly.state ?? 'human';
}

/** The state a contract declares, before any input: `by-input` when it depends on the fields sent. */
export function permissionSummary(contract: CapabilityContract): PermissionState | 'by-input' {
  const { humanOnly } = contract;
  return typeof humanOnly === 'object' ? 'by-input' : permissionOf(contract);
}

/** Whether a call with this input is human-only (an agent is refused outright). */
export function isHumanOnly(contract: CapabilityContract, input?: unknown): boolean {
  return permissionOf(contract, input) === 'human';
}

/** The result of `authorize`: the caller's kind, or a `forbidden` refusal with typed details. */
export type Authorization =
  | { ok: true; kind: PrincipalKind; permission: PermissionState; onWord?: OnWord }
  | { ok: false; refusal: Refusal };

/**
 * The fence. Call it in the seam every door shares, after parsing the input (an input-dependent fence needs it).
 * Refuses an unknown principal name, a kind the capability does not allow, and an agent or CLI on a human-only call.
 */
export function authorize(
  name: string,
  contract: CapabilityContract,
  principal: string,
  input?: unknown,
): Authorization {
  const kind = principalKind(principal);
  const permission = permissionOf(contract, input);
  const humanOnly = permission === 'human';
  const details = (onWord?: 'missing' | 'invalid'): ForbiddenDetails => ({
    capability: name,
    principal,
    allowed: humanOnly ? ['human'] : [...contract.principals],
    humanOnly,
    permission,
    ...(onWord ? { onWord } : {}),
  });
  if (kind === null) {
    return {
      ok: false,
      refusal: {
        failureMode: 'forbidden',
        message: `"${principal}" is not a principal (human[:surface], agent:<name>[@<rig>], app:<name> or cli).`,
        details: details(),
      },
    };
  }
  if (humanOnly && kind !== 'human') {
    const why = typeof contract.humanOnly === 'object' ? ` (${contract.humanOnly.note})` : '';
    return {
      ok: false,
      refusal: {
        failureMode: 'forbidden',
        message: `${name} is human-only${why}; ${principal} may not call it.`,
        details: details(),
      },
    };
  }
  if (!contract.principals.includes(kind)) {
    return {
      ok: false,
      refusal: {
        failureMode: 'forbidden',
        message: `${name} allows ${contract.principals.join(', ')}; not ${principal}.`,
        details: details(),
      },
    };
  }
  // The whole-verb fence runs before the input is parsed (no input): there is no onWord to read yet, so it waits.
  if (permission === 'agent-on-word' && kind !== 'human' && input !== undefined) {
    const onWord = onWordOf(input);
    if (!onWord) {
      const sent =
        typeof input === 'object' &&
        input !== null &&
        (input as { onWord?: unknown }).onWord !== undefined;
      return {
        ok: false,
        refusal: {
          failureMode: 'forbidden',
          message: sent
            ? `${name} is agent-on-word: onWord is not valid (quote at least ${ON_WORD_MIN_WORDS} words of David's own, channel, turn).`
            : `${name} is agent-on-word: ${principal} may call it only with onWord (David's own words that asked for it).`,
          details: details(sent ? 'invalid' : 'missing'),
        },
      };
    }
    return { ok: true, kind, permission, onWord };
  }
  return { ok: true, kind, permission };
}

/** The fields an input object requires (each one missing can become a picker, or a `missing` refusal). */
export function requiredFields(contract: CapabilityContract): string[] {
  // By shape, not `instanceof`: a schema built with another copy of zod 4 is still an object schema.
  const shape = (contract.input as { shape?: unknown }).shape;
  if (typeof shape !== 'object' || shape === null) return [];
  return Object.entries(shape as Record<string, z.ZodType>)
    .filter(([, field]) => !field.safeParse(undefined).success)
    .map(([key]) => key);
}

/** One capability as data, for `GET …/capabilities`, a CLI's `list` and the OpenRPC generator. */
export const CapabilityMeta = z.object({
  name: z.string(),
  family: z.string(),
  kind: CapabilityKind,
  description: z.string(),
  sideEffects: SideEffects,
  idempotent: z.boolean(),
  confirmationRequired: z.boolean(),
  expectedDuration: ExpectedDuration,
  failureModes: z.array(z.string()),
  principals: z.array(PrincipalKind),
  /** `true`, `false`, or the note saying which inputs are human-only (`state` says if they are agent-on-word instead). */
  humanOnly: z.union([
    z.boolean(),
    z.object({ when: z.string(), state: PermissionState.optional() }),
  ]),
  /** The three states: human · agent · agent-on-word, or `by-input` when it depends on the fields sent. */
  permission: z.union([PermissionState, z.literal('by-input')]),
  required: z.array(z.string()),
  dataFiles: z.array(CapabilityDataFile).optional(),
  events: z.array(CapabilityEvent).optional(),
  logSafe: z.array(z.string()).optional(),
  logRef: z.record(z.string(), z.string()).optional(),
  aliases: z.array(z.string()).optional(),
  options: z.array(CallOption).optional(),
  input: z.unknown(),
  output: z.unknown(),
});
export type CapabilityMeta = z.infer<typeof CapabilityMeta>;

export const familyOf = (name: string): string => name.split('.')[0] ?? name;

/** The set as data, with JSON Schemas for input and output, sorted by name. */
export function describeCapabilities(set: Record<string, CapabilityContract>): CapabilityMeta[] {
  // Checked again here, for a set that never went through `defineCapabilities`.
  aliasesOf(set);
  return Object.entries(set)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, c]) => {
      // Checked again here: a contract written as a plain object never went through `defineCapability`.
      const unsafe = logSafeProblem(c.input, c.logSafe ?? []);
      if (unsafe) throw new Error(`${name}: ${unsafe}`);
      const badRef = logRefProblem(c.output, c.logRef ?? {});
      if (badRef) throw new Error(`${name}: ${badRef}`);
      return {
        name,
        family: familyOf(name),
        kind: c.kind,
        description: c.description,
        sideEffects: c.sideEffects,
        idempotent: c.idempotent,
        confirmationRequired: c.confirmationRequired,
        expectedDuration: c.expectedDuration,
        failureModes: [...c.failureModes],
        principals: [...c.principals],
        // An agent-on-word verb is not human-only: agents are not refused, they are asked for the quote.
        humanOnly:
          typeof c.humanOnly === 'boolean'
            ? c.humanOnly
            : c.humanOnly === 'agent-on-word'
              ? false
              : {
                  when: c.humanOnly.note,
                  ...(c.humanOnly.state ? { state: c.humanOnly.state } : {}),
                },
        permission: permissionSummary(c),
        required: requiredFields(c),
        ...(c.dataFiles && c.dataFiles.length > 0
          ? { dataFiles: c.dataFiles.map((d) => ({ ...d })) }
          : {}),
        ...(c.events && c.events.length > 0 ? { events: c.events.map((e) => ({ ...e })) } : {}),
        ...(c.logSafe && c.logSafe.length > 0 ? { logSafe: [...c.logSafe] } : {}),
        ...(c.logRef && Object.keys(c.logRef).length > 0 ? { logRef: { ...c.logRef } } : {}),
        ...(c.aliases && c.aliases.length > 0 ? { aliases: [...c.aliases] } : {}),
        ...(c.options && c.options.length > 0 ? { options: [...c.options] } : {}),
        input: z.toJSONSchema(c.input, { unrepresentable: 'any' }),
        output: z.toJSONSchema(c.output, { unrepresentable: 'any', io: 'output' }),
      };
    });
}
