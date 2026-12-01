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

- **No player loads before a click.** Posters are HTML title cards on a solid tone (`--ink`, `--poster-2`, `--poster-3`, by position), with a soft glow, a dot grid and a working line illustration for the collection (`MediaArt.astro`). There are no thumbnails, frame grabs or stock images. The player's domain is preconnected on the first hover or focus of a play button.
- **Poster art, one per collection:**
  - Start here: lines pulled into the brand chevron.
  - Our Method: a five-stage path; a method-step video lights its own stage (order 2–6 = stages 1–5).
  - Services: a blueprint being drawn.
  - Healthcare: a heartbeat that breaks at an unowned handoff.
  - Shorts: the home page's icon for that problem, in sonar rings.

  The art moves only while the poster is live: the featured poster while on screen, a card while hovered or focused, or in view on touch screens. Nothing moves under reduced motion.
- **No autoplay with sound,** and at most one video above the fold. The muted autoplay on a `/media/<slug>/` page starts only on that page.
- **Films and shorts never share a grid:** films go in the library, shorts in the rail.
- **Captions on:** the embeds ask for English captions (Vimeo `texttrack=en`, YouTube `cc_load_policy=1`, Bunny `captions=en`).
- **YouTube uses `youtube-nocookie.com` with `rel=0`.** YouTube still shows the uploading channel's name and avatar, and "More videos" when paused, and no embed setting removes them. Covering them breaks YouTube's terms. Choose the account accordingly.
- **Back and Forward:** on `/media/`, opening a video pushes `/media/<slug>/`, and Back closes it. `Base.astro` registers a small `popstate` listener ahead of Astro's router, so this doesn't re-render the page.
- **Analytics:** the player fires `video_open`, `video_close` (with seconds open) and `video_link_copied` only if a gtag-style tag is ever added. The site has none today, and none was added.

## The video plan

The videos still to make are draft entries with `providerId: "TBD"`. The build refuses to publish a `TBD` entry. Each one's wording is existing site copy, and the file cites its source block. Replace that wording with the final video's own title and text when the video is made.

To see the whole plan as it would look, build with drafts shown. Planned videos carry a "To create" badge, and a draft that already exists carries "Draft". This build is local only: `deploy-pages.mjs` refuses it.

```sh
MEDIA_SHOW_DRAFTS=1 PAGES=1 SITE_MODE=public node node_modules/astro/astro.js build
```

| Collection | Slug (permanent URL) | Video | Format, target length | Status |
|---|---|---|---|---|
| Our Method | `business-transformation-in-5-stages` | Business Transformation Consulting in 5 Stages (featured) | Film, 4:32 | Made. Draft until re-hosted off the TLS YouTube channel |
| Start here | `meet-mack-akhani` | Hi, I'm Mack Akhani. | Film, ~1:30 | To create |
| Start here | `clarity-before-change` | Clarity Before Change. Confidence Through Execution. | Film, ~1:15 | To create. Check `akhani-explainer-16x9.mp4` (1:21) |
| Our Method | `deep-discovery` | Deep discovery | Film, ~1:00 | To create |
| Our Method | `uncover-the-truth` | Uncover the truth | Film, ~1:00 | To create |
| Our Method | `quick-wins-and-momentum` | Quick wins and momentum | Film, ~1:00 | To create |
| Our Method | `execution-blueprint` | Execution blueprint | Film, ~1:00 | To create |
| Our Method | `guided-execution` | Guided execution | Film, ~1:00 | To create |
| Services | `implementation-clarity-execution-blueprint` | Implementation Clarity & Execution Blueprint | Film, ~2:00 | To create |
| Services | `transformation-recovery` | Transformation Recovery | Film, ~1:30 | To create |
| Healthcare | `data-loss-at-an-unowned-handoff` | Data loss at an unowned handoff | Film, ~2:00 | To create. Check `akhani-healthcare_16x9_master.mp4` (3:05) |
| Short takes | `hidden-misalignment` | Hidden misalignment | Short 9:16, ~0:45 | To create |
| Short takes | `executing-the-wrong-plan` | Executing the wrong plan | Short 9:16, ~0:45 | To create |
| Short takes | `stalled-or-failing-implementations` | Stalled or failing implementations | Short 9:16, ~0:45 | To create |
| Short takes | `high-stakes-decisions-under-pressure` | High-stakes decisions under pressure | Short 9:16, ~0:45 | To create |
| Short takes | `root-causes-masked-as-symptoms` | Root causes masked as symptoms | Short 9:16, ~0:45 | To create |
| Short takes | `no-clear-ownership` | No clear ownership | Short 9:16, ~0:45 | To create |

Short takes are the six problems from the home page. Their entries use the `start-here` collection; the rail ignores collections.

To publish a planned video:
1. Upload it to a Tech Transpire account, with English captions.
2. Set `provider`, `providerId`, the real `durationSeconds` and `publishedAt`, and the final title, summary and description.
3. Delete `draft: true`.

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
