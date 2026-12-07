import { z } from 'zod';
import { Stamp } from './stamp.js';

/**
 * The YouTube mirror's file shapes (youtube.ts reads and writes them). Browser-safe: no node:*, so
 * `@flivideo/core/contracts` exports them for contracts that load in a browser (v0.56.0).
 */

export const YouTubeChannel = z.object({
  id: z.string().min(1),
  handle: z.string(),
  title: z.string(),
  description: z.string(),
  publishedAt: z.string(),
  uploadsPlaylistId: z.string().min(1),
  subscriberCount: z.number(),
  viewCount: z.number(),
  videoCount: z.number(),
  fetchedAt: z.string(),
  /** The channel's picture (snippet.thumbnails, largest); absent in files written before v0.21.0. */
  avatarUrl: z.string().optional(),
});
export type YouTubeChannel = z.infer<typeof YouTubeChannel>;

export const YouTubePlaylistItem = z.object({
  videoId: z.string().min(1),
  position: z.number().int(),
  /** When the video was added to the playlist (`snippet.publishedAt` of the playlist item). */
  addedAt: z.string().optional(),
  videoPublishedAt: z.string().optional(),
});
export type YouTubePlaylistItem = z.infer<typeof YouTubePlaylistItem>;

export const YouTubePlaylist = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  itemCount: z.number().int(),
  /** `public` | `unlisted` | `private`, as YouTube reports it. */
  privacy: z.string(),
  publishedAt: z.string(),
  thumbnailUrl: z.string(),
  /** The playlistItems listing's HTTP ETag, sent back as If-None-Match on the next sync. */
  itemsEtag: z.string().optional(),
  items: z.array(YouTubePlaylistItem),
});
export type YouTubePlaylist = z.infer<typeof YouTubePlaylist>;

export const YouTubePlaylistsFile = z.object({
  fetchedAt: z.string(),
  playlists: z.array(YouTubePlaylist),
});
export type YouTubePlaylistsFile = z.infer<typeof YouTubePlaylistsFile>;

/** A mirrored video. The fields before `privacy` are the retired yt-mirror's shape, so its files still read. */
export const YouTubeVideo = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  publishedAt: z.string(),
  channelId: z.string(),
  tags: z.array(z.string()).default([]),
  categoryId: z.string().optional(),
  /** ISO 8601 duration (`PT12M3S`). */
  duration: z.string(),
  viewCount: z.number(),
  likeCount: z.number(),
  commentCount: z.number(),
  thumbnailUrl: z.string(),
  fetchedAt: z.string(),
  /** `public` | `unlisted` | `private`; absent in files written before playlists were mirrored. */
  privacy: z.string().optional(),
});
export type YouTubeVideo = z.infer<typeof YouTubeVideo>;

export const YouTubeSyncCounts = z.object({
  videos: z.number().int(),
  playlists: z.number().int(),
  memberships: z.number().int(),
  thumbnailsDownloaded: z.number().int(),
});
export type YouTubeSyncCounts = z.infer<typeof YouTubeSyncCounts>;

export const YouTubeSyncRecord = z.object({
  lastSyncAt: z.string(),
  ok: z.boolean(),
  durationMs: z.number().int(),
  /** API calls made, each 1 unit. */
  quotaUnits: z.number().int(),
  channelId: z.string().optional(),
  counts: YouTubeSyncCounts,
  warnings: z.array(z.string()),
  /** Why the sync stopped, when `ok` is false. The mirror keeps what the last good sync wrote. */
  error: z.string().optional(),
  by: Stamp.optional(),
});
export type YouTubeSyncRecord = z.infer<typeof YouTubeSyncRecord>;
