# Media section: operating manual (D-57)

The Media section shows short films about how Tech Transpire works. It has four parts:

- **`/media/`:** an intro, the featured film, the library of films (filter chips, 6 shown, then "Show all"), the "Short takes" rail of vertical shorts, and a closing call to action.
- **`/media/<slug>/`:** one page per video. These are the links we send to clients. Each opens the full `/media/` page with that video playing (muted, with a "Turn sound on" button). It has its own title, description, share image and `VideoObject` markup.
- **The homepage band:** "Watch the method before you book the call.", between "Hi, I'm Mack Akhani." and "Our Method". It shows the featured film.
- **`ContextualVideo` (Phase 2):** a single card for a service page. It is built, but not placed on any page until videos are mapped to services.

With no published video, the whole section is hidden: no Media link in the header, mobile menu, footer or search, no homepage band, and `/media/` is a 404.

## Where things live

| What | File |
|---|---|
| Video entries | `site/src/content/videos/<slug>.yaml`, one per video |
| Schema (every field and its limits) | `site/src/content.config.ts` |
| Build-time rules, embeds, sorting | `site/src/lib/media-core.ts` (tested by `site/tests/media.test.ts`) |
| Published list, `hasVideos` | `site/src/lib/media.ts` |
| Pages | `site/src/pages/media/[...slug].astro` |
| Share images (1200×630 PNG) | `site/src/pages/og/media/[slug].png.ts`, drawn by `site/src/lib/og-card.ts` |
| Player, filters, rail | `site/src/components/MediaLightbox.astro`, `site/src/scripts/media-player.ts` |
| Posters, homepage band, service card | `MediaPoster.astro`, `MediaHomeBand.astro`, `ContextualVideo.astro` |
| Styles | `site/src/styles/media.css`; tokens `--poster-*` and `--eyebrow-on-*` in `global.css` |

## Adding a video

1. **Upload it to the video host, from a Tech Transpire account.** Use Vimeo (preferred), Bunny Stream, or a Tech Transpire YouTube channel. The player shows the uploading account's name and logo, so never use the TLS channel. **Never put the video file in the repo:** `.gitignore` blocks `.mp4`, `.mov`, `.webm` and `.m4v`.
2. **Upload English captions** on the host. A video without an English caption track stays `draft: true`.
3. **Create `site/src/content/videos/<slug>.yaml`.** The file name is the permanent URL: `how-we-work.yaml` is published at `https://www.techtranspire.com/media/how-we-work/`. Use lowercase kebab-case. Never rename a file or reuse a slug once its link has been sent.

```yaml
title: "How we work"                # up to 70 characters
summary: "One line for the card."    # up to 140
description: "One to three sentences for the player and the page's description."  # up to 300
collection: start-here               # start-here | our-method | services | healthcare
format: film                         # film (16:9) | short (9:16)
durationSeconds: 105                 # shown as 1:45
provider: vimeo                      # vimeo | bunny | youtube
providerId: "76979871"               # Vimeo ID · Bunny "libraryId/videoId" · YouTube ID
providerHash: "abc123"               # Vimeo unlisted only: the h= value
featured: false                      # one 16:9 film at most
order: 1                             # sort order within the collection
publishedAt: 2026-12-01              # structured data only, never displayed
services: [transformation-recovery]  # Phase 2: service pages this film belongs to
draft: false                         # true keeps it out of every build
```

4. **Build.** From `site/`: `npm run build:pages`. The build fails with a clear message if:
   - more than one published video is featured;
   - a short is featured;
   - two published videos in one collection share an `order`;
   - a file name isn't kebab-case;
   - a field breaks the schema (for example, a title over 70 characters).
5. **Check the video's page** locally. Then deploy as usual.

Every title, summary, description and duration comes from Hemang. Never write them.

## Rules the site keeps

- **No player loads before a click.** Posters are HTML title cards on a solid tone (`--ink`, `--poster-2`, `--poster-3`, by position) with the line motif. There are no thumbnails, stock images or gradients. The player's domain is preconnected on the first hover or focus of a play button.
- **No autoplay with sound,** and at most one video above the fold. The muted autoplay on a `/media/<slug>/` page starts only on that page.
- **Films and shorts never share a grid:** films go in the library, shorts in the rail.
- **Captions on:** the embeds ask for English captions (Vimeo `texttrack=en`, YouTube `cc_load_policy=1`, Bunny `captions=en`).
- **YouTube uses `youtube-nocookie.com` with `rel=0`.** YouTube still shows the uploading channel's name and avatar, and "More videos" when paused, and no embed setting removes them. Covering them breaks YouTube's terms. Choose the account accordingly.
- **Back and Forward:** on `/media/`, opening a video pushes `/media/<slug>/`, and Back closes it. `Base.astro` registers a small `popstate` listener ahead of Astro's router, so this doesn't re-render the page.
- **Analytics:** the player fires `video_open`, `video_close` (with seconds open) and `video_link_copied` only if a gtag-style tag is ever added. The site has none today, and none was added.

## Testing without real videos

`site/tests/fixtures/` holds sample entries ("Sample film 1", placeholder IDs that don't play). Build with one set:

```sh
MEDIA_FIXTURES=videos node node_modules/astro/astro.js build
```

| Set | What it checks |
|---|---|
| `videos` | The full page: 8 films (one featured, one draft), 4 shorts, all four collections |
| `videos-only-shorts` | The rail becomes the main content; no featured block, library or chips |
| `videos-films-only` | No rail |
| `videos-invalid-*` | Each must fail the build |

A fixture build carries a `tt-media-fixtures` meta tag, and `scripts/deploy-pages.mjs` refuses to deploy it.
