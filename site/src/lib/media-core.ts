// Media section (D-57): pure rules shared by the build (lib/media.ts), the OG renderer and the
// unit tests (tests/media.test.ts). No Astro imports here, so Node can run it directly.

export const COLLECTIONS = ['start-here', 'our-method', 'services', 'healthcare'] as const;
export type Collection = (typeof COLLECTIONS)[number];
export const COLLECTION_LABEL: Record<Collection, string> = {
  'start-here': 'Start here',
  'our-method': 'Our Method',
  services: 'Services',
  healthcare: 'Healthcare',
};

export const FORMATS = ['film', 'short'] as const;
export type Format = (typeof FORMATS)[number];
export const PROVIDERS = ['vimeo', 'bunny', 'youtube'] as const;
export type Provider = (typeof PROVIDERS)[number];

export const LIMITS = { title: 70, summary: 140, description: 300 } as const;

/** One entry of the `videos` content collection, as validated by its zod schema. */
export interface VideoData {
  title: string;
  summary: string;
  description: string;
  collection: Collection;
  format: Format;
  durationSeconds: number;
  provider: Provider;
  providerId: string;
  providerHash?: string;
  featured: boolean;
  order: number;
  publishedAt: Date;
  services?: string[];
  draft: boolean;
}
export interface VideoEntry { id: string; filePath?: string; data: VideoData }

/** providerId of a planned video that hasn't been made yet. Only allowed on drafts. */
export const PLANNED_ID = 'TBD';
export const isPlanned = (d: Pick<VideoData, 'providerId'>) => d.providerId === PLANNED_ID;

/** Slugs are the URLs we send to clients: lowercase kebab-case, permanent, never reused. */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Rules the schema can't express because they span entries. Returns one message per problem;
 * lib/media.ts fails the build when the list isn't empty. Drafts are excluded from every build
 * output, so the featured and order rules apply to published entries only.
 */
export function validateVideos(entries: VideoEntry[]): string[] {
  const errors: string[] = [];
  const file = (e: VideoEntry) => e.filePath ?? e.id;
  for (const e of entries) {
    const base = (e.filePath ?? '').split(/[\\/]/).pop()?.replace(/\.(ya?ml|md)$/i, '');
    if (!SLUG_RE.test(e.id) || (base && base !== e.id)) {
      errors.push(`${file(e)}: the file name is the video's URL and must be lowercase kebab-case (e.g. how-we-work.yaml).`);
    }
    if (isPlanned(e.data) && !e.data.draft) {
      errors.push(`${file(e)}: a planned video (providerId "${PLANNED_ID}") must stay draft: true until it's uploaded.`);
    }
    if (e.data.featured && e.data.format === 'short') {
      errors.push(`${file(e)}: a short can't be featured. Only a 16:9 film can.`);
    }
  }
  const live = entries.filter((e) => !e.data.draft);
  const featured = live.filter((e) => e.data.featured);
  if (featured.length > 1) {
    errors.push(`More than one video has featured: true (${featured.map(file).join(', ')}). Feature one at most.`);
  }
  const seen = new Map<string, VideoEntry>();
  for (const e of live) {
    const key = `${e.data.collection}#${e.data.order}`;
    const other = seen.get(key);
    if (other) errors.push(`${file(other)} and ${file(e)} are both order ${e.data.order} in the "${e.data.collection}" collection. Give each a different order.`);
    else seen.set(key, e);
  }
  return errors;
}

/** Collection order (Start here → Our Method → Services → Healthcare), then `order`. */
export const sortVideos = <T extends VideoEntry>(list: T[]): T[] =>
  [...list].sort((a, b) => COLLECTIONS.indexOf(a.data.collection) - COLLECTIONS.indexOf(b.data.collection) || a.data.order - b.data.order);

/** 105 → "1:45". */
export const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/** 105 → "PT1M45S" (schema.org duration). */
export const isoDuration = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.round(s % 60);
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${sec || (!h && !m) ? `${sec}S` : ''}`;
};

/** Provider player domains: preconnected on the first hover or focus of a play target, never on load. */
export const PLAYER_ORIGIN: Record<Provider, string> = {
  vimeo: 'https://player.vimeo.com',
  bunny: 'https://iframe.mediadelivery.net',
  youtube: 'https://www.youtube-nocookie.com',
};

type EmbedInput = Pick<VideoData, 'provider' | 'providerId' | 'providerHash' | 'title'>;
export interface Embed { src: string; allow: string; title: string }

/**
 * The player iframe for a video, captions on (English) and autoplaying, since it only loads after
 * a click. `muted` is the per-video page's autoplay-on-arrival path. `autoplay: false` gives the
 * plain embed URL used in VideoObject markup.
 */
export function getEmbed(v: EmbedInput, opts: { muted?: boolean; autoplay?: boolean } = {}): Embed {
  const { muted = false, autoplay = true } = opts;
  const id = encodeURIComponent(v.providerId);
  let src: string;
  if (v.provider === 'vimeo') {
    const h = v.providerHash ? `h=${encodeURIComponent(v.providerHash)}&` : '';
    src = `https://player.vimeo.com/video/${id}?${h}title=0&byline=0&portrait=0&dnt=1&texttrack=en${autoplay ? '&autoplay=1' : ''}${muted ? '&muted=1' : ''}`;
  } else if (v.provider === 'bunny') {
    const [lib, vid] = v.providerId.split('/').map(encodeURIComponent);
    src = `https://iframe.mediadelivery.net/embed/${lib}/${vid}?autoplay=${autoplay}&preload=false&responsive=true&captions=en${muted ? '&muted=true' : ''}`;
  } else {
    src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&cc_load_policy=1&cc_lang_pref=en${autoplay ? '&autoplay=1' : ''}${muted ? '&mute=1' : ''}`;
  }
  return { src, allow: 'autoplay; fullscreen; picture-in-picture', title: v.title };
}

/** The video's own page on its host: the no-JavaScript link and the "couldn't load" fallback. */
export function watchUrl(v: Pick<VideoData, 'provider' | 'providerId' | 'providerHash'>): string {
  if (v.provider === 'vimeo') return `https://vimeo.com/${encodeURIComponent(v.providerId)}${v.providerHash ? `/${encodeURIComponent(v.providerHash)}` : ''}`;
  if (v.provider === 'bunny') {
    const [lib, vid] = v.providerId.split('/').map(encodeURIComponent);
    return `https://iframe.mediadelivery.net/play/${lib}/${vid}`;
  }
  return `https://www.youtube.com/watch?v=${encodeURIComponent(v.providerId)}`;
}

/**
 * The poster line motif: thin lines converging on one point, after the site's LineField.
 * Coordinates are in a w × h box; used by the HTML posters and the OG images.
 */
export function motifPaths(w: number, h: number, count = 11): string[] {
  const x0 = w * 0.35, x1 = w * 0.93, cy = h / 2, step = h / (count - 1);
  return Array.from({ length: count }, (_, i) => {
    const y = i * step * 1.08 - h * 0.04;
    const bend = (i - (count - 1) / 2) * h * 0.035;
    return `M ${x0.toFixed(1)} ${y.toFixed(1)} C ${(w * 0.58).toFixed(1)} ${(y + bend).toFixed(1)}, ${(w * 0.72).toFixed(1)} ${(cy + bend * 0.4).toFixed(1)}, ${x1.toFixed(1)} ${cy.toFixed(1)}`;
  });
}
