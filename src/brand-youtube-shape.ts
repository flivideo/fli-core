import { z } from 'zod';

/**
 * Browser-safe (no node:*): `@flivideo/core/contracts` exports it (v0.56.0).
 *
 * The brand's YouTube choices, made by a person. Playlist **ids**; titles come from the YouTube mirror. Everything YouTube
 * itself knows (which playlists exist, their members) is mirrored, never written here.
 */
export const BrandYouTubeSettings = z.object({
  /** The playlists this brand uses: offered in Launch, shown first on the brand's YouTube page. */
  activePlaylists: z.array(z.string().min(1)).default([]),
  /** The brand's usual picks, pre-ticked for a new video. */
  defaultPlaylists: z.array(z.string().min(1)).default([]),
});
export type BrandYouTubeSettings = z.infer<typeof BrandYouTubeSettings>;
