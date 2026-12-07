import { z } from 'zod';
import { Stamp } from './stamp.js';
import { VIDEO_FOLDER_PATTERN } from './project-folder.js';

/**
 * The shapes of `fli.resources.json` (resources.ts reads and writes it). Browser-safe: no node:*, so
 * `@flivideo/core/contracts` exports them for contracts that load in a browser (v0.56.0).
 */

const Text = z.string().trim().min(1).max(200);
const Key = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'a kind or group is kebab-case, e.g. shorts-hook');

/** How a value is drawn. A new one is code (a renderer); everything else is data. */
export const ResourceValue = z.enum([
  'text',
  'url',
  'path',
  'image',
  'list',
  'chapters',
  'ref',
  'meta',
]);
export type ResourceValue = z.infer<typeof ResourceValue>;

/**
 * How candidates of a kind are chosen: `one` — at most one `chosen` per video; `one+test` — that, plus any number
 * `in-test` (a warning past 3, YouTube's test today); `published` — a thing that goes out; `none` — no choosing.
 */
export const ResourceChoose = z.enum(['none', 'one', 'one+test', 'published']);
export type ResourceChoose = z.infer<typeof ResourceChoose>;

export const ResourceStatus = z.enum(['candidate', 'in-test', 'chosen', 'published', 'retired']);
export type ResourceStatus = z.infer<typeof ResourceStatus>;

export const ResourceAudience = z.enum(['youtube', 'skool', 'internal']);
export type ResourceAudience = z.infer<typeof ResourceAudience>;

export const ResourceGroup = z.object({
  group: Key,
  label: Text,
  order: z.number().int().default(50),
  changed: Stamp,
});
export type ResourceGroup = z.infer<typeof ResourceGroup>;

export const ResourceKind = z.object({
  kind: Key,
  group: Key,
  label: Text,
  value: ResourceValue,
  many: z.boolean().default(false),
  choose: ResourceChoose.default('none'),
  /** Who sees it by default when a resource gives none. */
  audience: z.array(ResourceAudience).optional(),
  hint: z.string().max(300).optional(),
  changed: Stamp,
});
export type ResourceKind = z.infer<typeof ResourceKind>;

/** A lower level switching off an inherited kind or group. */
export const ResourceOff = z
  .object({ kind: Key.optional(), group: Key.optional(), changed: Stamp })
  .refine((o) => (o.kind === undefined) !== (o.group === undefined), 'off names a kind or a group');
export type ResourceOff = z.infer<typeof ResourceOff>;

/** A video name in the `videos/` naming; the folder need not exist yet (ideas come first). `null` = the project's. */
export const ResourceVideo = z
  .string()
  .regex(VIDEO_FOLDER_PATTERN, 'video must be a kebab-case video name')
  .nullable();

export const ResourceRef = z.object({
  schema: z.string().min(1).max(80),
  id: z.string().max(200).optional(),
  file: z.string().max(1000).optional(),
});
export type ResourceRef = z.infer<typeof ResourceRef>;

export const Resource = z.object({
  id: z.string().regex(/^r_[a-z0-9]{6,}$/),
  kind: Key,
  video: ResourceVideo.default(null),
  title: z.string().max(300).optional(),
  text: z.string().max(20_000).optional(),
  /** Where it came from on the web. A file's own copy is `path`; the url is then only provenance. */
  url: z.string().max(2000).optional(),
  /** Project-relative (`resources/…`) when inside the project, else absolute. */
  path: z.string().max(1000).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).default([]),
  audience: z.array(ResourceAudience).default([]),
  status: ResourceStatus.default('candidate'),
  ref: ResourceRef.optional(),
  /** The producer's payload, stored as given (a thumbnail's generation_record, chapters, provenance fields…). */
  meta: z.record(z.string(), z.unknown()).optional(),
  added: Stamp,
  changed: Stamp,
});
export type Resource = z.infer<typeof Resource>;

export const ResourcesFile = z.object({
  schema: z.literal(1),
  groups: z.array(ResourceGroup).default([]),
  kinds: z.array(ResourceKind).default([]),
  off: z.array(ResourceOff).default([]),
  resources: z.array(Resource).default([]),
});
export type ResourcesFile = z.infer<typeof ResourcesFile>;
