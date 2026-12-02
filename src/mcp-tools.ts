import { z } from 'zod';
import { GAP_TOOL_NAME } from './gap.js';
import { resultValueSchema, type OpenRpcDocument } from './openrpc.js';

/**
 * MCP tools generated from an app's manifest (`api/openrpc.json`), one tool per verb. The manifest is the input, not
 * the contracts, so an app of any shape can join and the adapter needs no app code. Node only through `./mcp.js`.
 */

export const McpTool = z.object({
  name: z.string(),
  description: z.string(),
  inputSchema: z.record(z.string(), z.unknown()),
  outputSchema: z.record(z.string(), z.unknown()).optional(),
  annotations: z
    .object({
      readOnlyHint: z.boolean().optional(),
      destructiveHint: z.boolean().optional(),
      idempotentHint: z.boolean().optional(),
    })
    .optional(),
  _meta: z.record(z.string(), z.unknown()).optional(),
});
export type McpTool = z.infer<typeof McpTool>;

export const McpToolSet = z.object({
  tools: z.array(McpTool),
  /** Tool name → verb name. */
  verbOf: z.record(z.string(), z.string()),
  /** Tool names that change nothing. */
  readOnly: z.array(z.string()),
});
export type McpToolSet = z.infer<typeof McpToolSet>;

/** The `_meta` key that makes Claude Code ask a person on every call of a tool. */
export const MCP_INTERACTION_KEY = 'anthropic/requiresUserInteraction';
/** Claude Code leaves out a tool whose full name (`mcp__<server>__<tool>`) is longer than this. */
export const MCP_NAME_LIMIT = 128;

export type McpToolOptions = {
  /** The app's server name, `flicut`. */
  app: string;
  /** `confirmation-required` (default): verbs the manifest marks so prompt on every call. `none`: never. */
  interaction?: 'confirmation-required' | 'none';
  /** Verbs whose real answer a test has checked against the manifest's result shape. Only they get `outputSchema`. */
  provenShapes?: readonly string[];
};

/** One method of a manifest, as this module and the skill renderer read it. */
export type ManifestMethod = OpenRpcDocument['methods'][number];

/** Tool name for a verb: `.` → `_`. */
export const mcpToolName = (verb: string): string => verb.replaceAll('.', '_');

/** The name of the one fixed tool the adapter answers itself. */
export const statusToolName = (app: string): string => `${app}_status`;

const field = (method: ManifestMethod, key: string): unknown =>
  (method as Record<string, unknown>)[key];

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** An old name kept so older callers still work (`deprecated`, or `x-alias-of`). It gets no tool. */
export const isAlias = (method: ManifestMethod): boolean =>
  field(method, 'deprecated') === true || typeof field(method, 'x-alias-of') === 'string';

/** A verb no agent may call at all, whatever it sends. */
export function isPersonOnly(method: ManifestMethod): boolean {
  if (method['x-human-only'] === true || field(method, 'x-permission') === 'human') return true;
  const principals = method['x-principals'];
  return principals.length > 0 && !principals.includes('agent');
}

/** The sentences a caller needs before calling: who may, and with what. */
export function permissionLines(method: ManifestMethod): string[] {
  const fence = method['x-human-only'] as boolean | { when: string; state?: string };
  const lines: string[] = [];
  if (typeof fence === 'object') {
    lines.push(
      fence.state === 'agent-on-word'
        ? `Needs onWord when: ${fence.when} (quote the person's words)`
        : `Person only when: ${fence.when}`,
    );
  }
  if (field(method, 'x-permission') === 'agent-on-word') {
    lines.push("Needs onWord: quote the person's words");
  }
  return lines;
}

/** The refusals a verb declares for itself. */
export function failureNames(method: ManifestMethod): string[] {
  const modes = field(method, 'x-failure-modes');
  if (Array.isArray(modes)) return modes.map(String);
  return method.errors.map((e) => e.message);
}

function pointerExists(root: unknown, ref: string): boolean {
  if (!ref.startsWith('#/')) return ref === '#';
  let at = root;
  for (const raw of ref.slice(2).split('/')) {
    const key = raw.replaceAll('~1', '/').replaceAll('~0', '~');
    if (typeof at !== 'object' || at === null || !Object.hasOwn(at, key)) return false;
    at = (at as Record<string, unknown>)[key];
  }
  return true;
}

/** A `$ref` that points nowhere inside the schema would make the whole tool unloadable: it becomes "any". */
function withoutDanglingRefs(root: Record<string, unknown>): Record<string, unknown> {
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (!isObject(v)) return v;
    if (typeof v['$ref'] === 'string' && !pointerExists(root, v['$ref'])) {
      return typeof v['description'] === 'string' ? { description: v['description'] } : {};
    }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
  };
  return walk(root) as Record<string, unknown>;
}

/** The whole input as one `input` parameter: what the generator emits when the input is not an object of fields. */
export function wholeInput(method: ManifestMethod): Record<string, unknown> | null {
  const [only, ...more] = method.params;
  if (!only || more.length > 0 || only.name !== 'input' || !isObject(only.schema)) return null;
  const { type } = only.schema;
  const combined = ['anyOf', 'oneOf', 'allOf'].some((k) => k in (only.schema as object));
  return type === 'object' || (type === undefined && combined) ? only.schema : null;
}

function inputSchemaOf(method: ManifestMethod): Record<string, unknown> {
  const whole = wholeInput(method);
  if (whole) {
    const rest = Object.fromEntries(Object.entries(whole).filter(([k]) => k !== '$schema'));
    return withoutDanglingRefs({ type: 'object', ...rest });
  }
  const properties = Object.fromEntries(
    method.params.map((p) => {
      const schema = isObject(p.schema) ? p.schema : {};
      const summary = (p as { summary?: unknown }).summary;
      return [
        p.name,
        typeof summary === 'string' ? { ...schema, description: summary } : { ...schema },
      ];
    }),
  );
  const required = method.params.filter((p) => p.required).map((p) => p.name);
  return withoutDanglingRefs({ type: 'object', properties, required, additionalProperties: false });
}

/** The manifest's result shape for a verb, when it is an object. */
export function resultShapeOf(method: ManifestMethod): Record<string, unknown> | null {
  const value = resultValueSchema(method);
  return isObject(value) && value['type'] === 'object' ? value : null;
}

function toolOf(
  method: ManifestMethod,
  interaction: NonNullable<McpToolOptions['interaction']>,
  proven: ReadonlySet<string>,
): McpTool {
  const refusals = failureNames(method);
  const description = [
    method.summary,
    ...permissionLines(method),
    ...(refusals.length > 0 ? [`Refusals: ${refusals.join(', ')}`] : []),
  ].join('\n');
  const effects = field(method, 'x-side-effects');
  const idempotent = field(method, 'x-idempotent');
  const annotations = {
    ...(typeof effects === 'string'
      ? { readOnlyHint: effects === 'read-only', destructiveHint: effects === 'destructive' }
      : {}),
    ...(typeof idempotent === 'boolean' ? { idempotentHint: idempotent } : {}),
  };
  const shape = proven.has(method.name) ? resultShapeOf(method) : null;
  const prompts =
    interaction === 'confirmation-required' && field(method, 'x-confirmation-required') === true;
  return {
    name: mcpToolName(method.name),
    description,
    inputSchema: inputSchemaOf(method),
    ...(shape ? { outputSchema: shape } : {}),
    ...(Object.keys(annotations).length > 0 ? { annotations } : {}),
    ...(prompts ? { _meta: { [MCP_INTERACTION_KEY]: true } } : {}),
  };
}

/**
 * The tool list for a manifest. Verbs a person alone may call, and old names, get no tool. Throws on two verbs that
 * make one tool name (or the status tool's), and on a full name Claude Code would silently drop.
 */
export function toMcpTools(doc: OpenRpcDocument, options: McpToolOptions): McpToolSet {
  const interaction = options.interaction ?? 'confirmation-required';
  const proven = new Set(options.provenShapes ?? []);
  const tools: McpTool[] = [];
  const verbOf: Record<string, string> = {};
  for (const method of doc.methods) {
    if (isAlias(method) || isPersonOnly(method)) continue;
    const tool = toolOf(method, interaction, proven);
    const full = `mcp__${options.app}__${tool.name}`;
    if (full.length > MCP_NAME_LIMIT) {
      throw new Error(
        `${method.name}: the tool name ${full} is longer than ${MCP_NAME_LIMIT} characters`,
      );
    }
    if (
      tool.name === statusToolName(options.app) ||
      tool.name === GAP_TOOL_NAME ||
      Object.hasOwn(verbOf, tool.name)
    ) {
      const other =
        verbOf[tool.name] ??
        (tool.name === GAP_TOOL_NAME ? "the adapter's gap tool" : "the adapter's status tool");
      throw new Error(`Tool name clash: ${method.name} and ${other} are both ${tool.name}`);
    }
    verbOf[tool.name] = method.name;
    tools.push(tool);
  }
  return {
    tools,
    verbOf,
    readOnly: tools.filter((t) => t.annotations?.readOnlyHint === true).map((t) => t.name),
  };
}

/** The set as committed text: stable bytes for the same manifest and options. */
export function mcpToolsText(set: McpToolSet): string {
  return `${JSON.stringify(set, null, 2)}\n`;
}
