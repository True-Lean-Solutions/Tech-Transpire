// Media section behaviour (D-57). Loaded only on pages with a play target (MediaLightbox.astro):
// the homepage band, /media/ and /media/<slug>/. Re-wired on every page under the ClientRouter.
//
// - Every play target is a <button data-video-slug>; one delegated click listener opens the shared
//   <dialog>. The provider iframe is created on open and removed on close, so the video host gets
//   no request before a click (its player domain is preconnected on first hover or focus).
// - On /media/ each open pushes /media/<slug>/; Back, Esc, the close button or a backdrop click
//   close it. On a /media/<slug>/ page the video opens on arrival (muted, with a "Turn sound on"
//   button) and closing replaces the URL with /media/. The homepage never changes the URL.
// - Library filters (?c=<collection>), the 6-card limit and the shorts rail live here too.

type ClientVideo = {
  slug: string; title: string; description: string; label: string; format: 'film' | 'short';
  href: string; url: string; display: string; embed: string; embedMuted: string; watch: string; origin: string; planned: boolean;
};

const LIMIT = 6;
const LOAD_TIMEOUT_MS = 15000;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Analytics hook: fires only if the site ever loads a gtag-style tag. None today, so a no-op. */
const track = (name: string, params: Record<string, unknown>) => {
  const g = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
  if (typeof g === 'function') g('event', name, params);
};

let page: AbortController | null = null;

function init() {
  const dlg = document.querySelector<HTMLDialogElement>('[data-media-dialog]');
  if (!dlg || dlg.dataset.wired !== undefined) return;
  dlg.dataset.wired = '';
  page?.abort();
  page = new AbortController();
  const signal = page.signal;

  let data: ClientVideo[] = [];
  try { data = JSON.parse(document.querySelector('[data-media-data]')?.textContent ?? '[]'); } catch { data = []; }
  const bySlug = new Map(data.map((v) => [v.slug, v]));
  const pushMode = dlg.dataset.history === 'push';
  const indexHref = dlg.dataset.index ?? '/media';
  const initial = dlg.dataset.open;

  const player = dlg.querySelector<HTMLElement>('[data-media-player]')!;
  const errorBox = dlg.querySelector<HTMLElement>('[data-media-error]')!;
  const plannedBox = dlg.querySelector<HTMLElement>('[data-media-planned]');
  const watchLink = dlg.querySelector<HTMLAnchorElement>('[data-media-watch]')!;
  const unmute = dlg.querySelector<HTMLButtonElement>('[data-media-unmute]')!;
  const copyBtn = dlg.querySelector<HTMLButtonElement>('[data-media-copy]')!;
  const field = (name: string) => dlg.querySelector<HTMLElement>(`[data-media-field="${name}"]`)!;

  let current: ClientVideo | null = null;
  let opener: HTMLElement | null = null;
  let pushed = false; // this dialog added a history entry that closing must remove
  let swallowPop = false; // our own history.back(): ignore the popstate it causes
  let openedAt = 0;
  let loadTimer = 0;
  let copyTimer = 0;
  const copyLabel = copyBtn.textContent ?? '';

  // ---- Player ----
  const mount = (src: string) => {
    player.querySelector('iframe')?.remove();
    errorBox.hidden = true;
    const f = document.createElement('iframe');
    f.src = src;
    f.title = current?.title ?? 'Video';
    f.allow = 'autoplay; fullscreen; picture-in-picture';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    window.clearTimeout(loadTimer);
    loadTimer = window.setTimeout(fail, LOAD_TIMEOUT_MS);
    f.addEventListener('load', () => window.clearTimeout(loadTimer), { once: true });
    f.addEventListener('error', fail, { once: true });
    player.prepend(f);
  };
  function fail() {
    window.clearTimeout(loadTimer);
    if (!current) return;
    player.querySelector('iframe')?.remove();
    unmute.hidden = true;
    watchLink.href = current.watch;
    errorBox.hidden = false;
  }

  const open = (slug: string, from: HTMLElement | null, opts: { muted?: boolean; history?: 'push' | 'none' } = {}) => {
    const v = bySlug.get(slug);
    if (!v) return;
    current = v;
    opener = from;
    dlg.dataset.format = v.format;
    field('label').textContent = v.label;
    field('title').textContent = v.title;
    field('description').textContent = v.description;
    field('display').textContent = v.display;
    copyBtn.textContent = copyLabel;
    unmute.hidden = !opts.muted;
    if (plannedBox) plannedBox.hidden = !v.planned;
    if (v.planned) { player.querySelector('iframe')?.remove(); errorBox.hidden = true; unmute.hidden = true; }
    else if (!navigator.onLine) { mount('about:blank'); fail(); } else mount(opts.muted ? v.embedMuted : v.embed);
    if (!dlg.open) dlg.showModal();
    openedAt = performance.now();
    if ((opts.history ?? (pushMode ? 'push' : 'none')) === 'push' && location.pathname !== v.href) {
      history.pushState({ ...(history.state ?? {}), mediaSlug: slug }, '', v.href);
      pushed = true;
    }
    track('video_open', { slug });
  };

  // Every way of closing ends here: the dialog's own close event.
  dlg.addEventListener('close', () => {
    window.clearTimeout(loadTimer);
    player.querySelector('iframe')?.remove();
    errorBox.hidden = true;
    unmute.hidden = true;
    if (current) track('video_close', { slug: current.slug, seconds_open: Math.round((performance.now() - openedAt) / 1000) });
    const closed = current;
    current = null;
    if (pushed) {
      pushed = false;
      swallowPop = true;
      history.back();
    } else if (closed && location.pathname === closed.href && pushMode) {
      // Arrived on /media/<slug>/: closing leaves the reader on /media/.
      history.replaceState(history.state, '', indexHref + location.search);
    }
    const back = opener?.isConnected ? opener : document.querySelector<HTMLElement>(`[data-video-slug="${closed?.slug}"]`);
    (back ?? document.getElementById('main'))?.focus({ preventScroll: true });
    opener = null;
  }, { signal });

  dlg.querySelector('[data-media-close]')!.addEventListener('click', () => dlg.close(), { signal });
  // A click on the backdrop lands on the <dialog> itself, outside the panel.
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }, { signal });
  unmute.addEventListener('click', () => {
    if (!current) return;
    unmute.hidden = true;
    mount(current.embed);
    dlg.querySelector<HTMLElement>('[data-media-close]')?.focus();
  }, { signal });

  // Back and Forward. Base.astro registers a popstate listener ahead of Astro's router and calls
  // this first; returning true stops the router from treating the pushed /media/<slug>/ entry
  // as a page navigation (which would re-render the page).
  const w = window as unknown as { __ttMediaPop?: (e: PopStateEvent) => boolean };
  w.__ttMediaPop = () => {
    if (swallowPop) { swallowPop = false; return true; }
    if (dlg.open && pushed) { pushed = false; dlg.close(); return true; }
    const slug = (history.state as { mediaSlug?: string } | null)?.mediaSlug;
    if (!dlg.open && slug && bySlug.has(slug)) {
      open(slug, null, { history: 'none' });
      pushed = true;
      return true;
    }
    return false;
  };
  signal.addEventListener('abort', () => { w.__ttMediaPop = undefined; });

  // ---- Copy link ----
  copyBtn.addEventListener('click', async () => {
    if (!current) return;
    const done = () => {
      copyBtn.textContent = 'Link copied';
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => { copyBtn.textContent = copyLabel; }, 2000);
      track('video_link_copied', { slug: current?.slug });
    };
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(current.url);
      done();
    } catch {
      // No clipboard access: select the URL so it can be copied by hand.
      const code = field('display');
      code.textContent = current.url;
      const range = document.createRange();
      range.selectNodeContents(code);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, { signal });

  // ---- Play targets (delegated) and preconnect on first intent ----
  document.addEventListener('click', (e) => {
    const btn = (e.target as Element | null)?.closest<HTMLElement>('[data-video-slug]');
    if (!btn || dlg.contains(btn)) return;
    e.preventDefault();
    open(btn.dataset.videoSlug!, btn);
  }, { signal });
  const warmed = new Set<string>();
  const warm = (e: Event) => {
    const btn = (e.target as Element | null)?.closest<HTMLElement>('[data-video-slug]');
    const origin = btn && bySlug.get(btn.dataset.videoSlug!)?.origin;
    if (!origin || warmed.has(origin)) return;
    warmed.add(origin);
    const link = Object.assign(document.createElement('link'), { rel: 'preconnect', href: origin, crossOrigin: '' });
    document.head.append(link);
  };
  document.addEventListener('pointerover', warm, { signal, passive: true });
  document.addEventListener('focusin', warm, { signal });

  library(signal);
  rail(signal);
  livePosters(signal);

  // A /media/<slug>/ page opens its video on arrival: muted autoplay, with a sound button.
  if (initial && bySlug.has(initial)) open(initial, null, { muted: true, history: 'none' });

  // Leaving the page under the ClientRouter: close quietly, without touching history.
  document.addEventListener('astro:before-swap', () => {
    pushed = false;
    current = null;
    if (dlg.open) dlg.close();
    page?.abort();
  }, { once: true, signal });
}

/** Library: collection chips (?c=), the 6-card limit and "Show all (N)". */
function library(signal: AbortSignal) {
  const root = document.querySelector<HTMLElement>('[data-media-library]');
  if (!root) return;
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-media-chip]')];
  const cards = [...root.querySelectorAll<HTMLElement>('[data-media-card]')];
  const more = root.querySelector<HTMLButtonElement>('[data-media-more]')!;
  const status = root.querySelector<HTMLElement>('[data-media-status]')!;
  const railEl = document.querySelector<HTMLElement>('[data-media-rail]');
  let filter = 'all';
  let expanded = false;

  const render = (announce: boolean) => {
    const matching = cards.filter((li) => (filter === 'all' ? li.dataset.featured === undefined : li.dataset.collection === filter));
    cards.forEach((li) => { li.hidden = true; });
    matching.forEach((li, i) => {
      li.hidden = !expanded && i >= LIMIT;
      li.querySelector('.mposter')?.setAttribute('data-tone', String((i % 3) + 1));
    });
    more.hidden = expanded || matching.length <= LIMIT;
    more.textContent = `Show all (${matching.length})`;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.mediaChip === filter)));
    if (railEl && railEl.dataset.always === undefined) railEl.hidden = filter !== 'all';
    if (announce) status.textContent = `${matching.length} ${matching.length === 1 ? 'film' : 'films'} shown`;
  };

  const select = (value: string, announce: boolean) => {
    filter = chips.some((c) => c.dataset.mediaChip === value) ? value : 'all';
    expanded = false;
    render(announce);
  };

  chips.forEach((chip) => chip.addEventListener('click', () => {
    select(chip.dataset.mediaChip!, true);
    const url = new URL(location.href);
    if (filter === 'all') url.searchParams.delete('c');
    else url.searchParams.set('c', filter);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }, { signal }));
  more.addEventListener('click', () => {
    expanded = true;
    render(false);
    const firstNew = cards.filter((li) => !li.hidden)[LIMIT];
    firstNew?.querySelector<HTMLElement>('button')?.focus();
  }, { signal });

  // Deep link: /media/?c=<collection> preselects that chip and scrolls to the library.
  const wanted = new URLSearchParams(location.search).get('c');
  if (wanted && wanted !== 'all' && chips.some((c) => c.dataset.mediaChip === wanted)) {
    select(wanted, false);
    if (!document.querySelector('[data-media-dialog]')?.hasAttribute('data-open')) {
      requestAnimationFrame(() => root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }));
    }
  } else select('all', false);
}

/**
 * Working posters (MediaArt): the featured poster animates while it's on screen. Cards animate on
 * hover or focus (CSS); on touch screens, which have no hover, while mostly in view. Nothing moves
 * under reduced motion, and off-screen posters stop.
 */
function livePosters(signal: AbortSignal) {
  if (reduced() || !('IntersectionObserver' in window)) return;
  const touch = window.matchMedia('(hover: none)').matches;
  const posters = [...document.querySelectorAll<HTMLElement>('[data-poster]')].filter((p) => touch || p.classList.contains('mposter--featured'));
  if (!posters.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-live', e.intersectionRatio >= 0.6));
  }, { threshold: [0, 0.6] });
  posters.forEach((p) => io.observe(p));
  signal.addEventListener('abort', () => io.disconnect());
}

/** Shorts rail: previous/next arrows on desktop, shown only when the row overflows. */
function rail(signal: AbortSignal) {
  const row = document.querySelector<HTMLElement>('[data-media-row]');
  const arrows = document.querySelector<HTMLElement>('[data-media-arrows]');
  if (!row || !arrows) return;
  const update = () => { arrows.hidden = row.scrollWidth <= row.clientWidth + 2; };
  update();
  const ro = new ResizeObserver(update);
  ro.observe(row);
  signal.addEventListener('abort', () => ro.disconnect());
  arrows.querySelectorAll<HTMLButtonElement>('[data-media-scroll]').forEach((b) => b.addEventListener('click', () => {
    row.scrollBy({ left: Number(b.dataset.mediaScroll) * row.clientWidth * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
  }, { signal }));
}

document.addEventListener('astro:page-load', init);
