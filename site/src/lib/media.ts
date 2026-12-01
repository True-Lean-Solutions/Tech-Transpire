// Media section (D-57): the published videos for this build, validated once. Every page that
// shows a Media link, the homepage band or a /media/ route reads from here, so with no published
// video the whole section disappears (hasVideos). Rules: lib/media-core.ts; manual: docs/media.md.
import { getCollection } from 'astro:content';
import { pagePath } from './site';
import {
  COLLECTIONS, COLLECTION_LABEL, sortVideos, validateVideos, getEmbed, watchUrl, formatDuration,
  PLAYER_ORIGIN, isPlanned, type Collection, type VideoEntry,
} from './media-core';

const all = (await getCollection('videos')) as unknown as VideoEntry[];
const errors = validateVideos(all);
if (errors.length) throw new Error(`Media videos collection:\n  - ${errors.join('\n  - ')}`);

/**
 * MEDIA_SHOW_DRAFTS=1 shows drafts too (planned videos marked "To create"), to review the video
 * plan locally. Like a fixtures build, such a build is local only: Base.astro marks it and
 * deploy-pages.mjs refuses to deploy it.
 */
const showDrafts = process.env.MEDIA_SHOW_DRAFTS === '1';
export const localOnlyBuild = Boolean(process.env.MEDIA_FIXTURES) || showDrafts;

export type Video = VideoEntry & { slug: string; href: string; url: string; label: string; duration: string };

const SITE = 'https://www.techtranspire.com';
const decorate = (e: VideoEntry): Video => {
  const href = pagePath(`/media/${e.id}`);
  // The URL we send (production is GitHub Pages, which serves /media/<slug>/).
  return { ...e, slug: e.id, href, url: `${SITE}/media/${e.id}/`, label: COLLECTION_LABEL[e.data.collection], duration: formatDuration(e.data.durationSeconds) };
};

/** Published videos (drafts never reach any build output), in display order. */
export const videos: Video[] = sortVideos(all.filter((e) => showDrafts || !e.data.draft)).map(decorate);
export const hasVideos = videos.length > 0;
export const films = videos.filter((v) => v.data.format === 'film');
export const shorts = videos.filter((v) => v.data.format === 'short');
export const featured = films.find((v) => v.data.featured);
/** Collections with at least one published film: the library's filter chips. */
export const filmCollections = COLLECTIONS.filter((c) => films.some((v) => v.data.collection === c));
export const MEDIA_HREF = pagePath('/media');
export const ogImagePath = (v: Video) => `/og/media/${v.slug}.png`;

/** The first film mapped to a service page (Phase 2, ContextualVideo). */
export const filmForService = (service: string) => films.find((v) => v.data.services?.includes(service));

/** What the lightbox needs, passed to media-player.ts as a JSON script tag (no fetch). */
export const clientVideo = (v: Video) => ({
  slug: v.slug,
  title: v.data.title,
  description: v.data.description,
  label: v.label,
  format: v.data.format,
  href: v.href,
  url: v.url,
  display: v.url.replace(/^https:\/\/(www\.)?/, ''),
  embed: getEmbed(v.data).src,
  embedMuted: getEmbed(v.data, { muted: true }).src,
  watch: watchUrl(v.data),
  origin: PLAYER_ORIGIN[v.data.provider],
  planned: isPlanned(v.data),
});
export type ClientVideo = ReturnType<typeof clientVideo>;

export { COLLECTION_LABEL, type Collection };
