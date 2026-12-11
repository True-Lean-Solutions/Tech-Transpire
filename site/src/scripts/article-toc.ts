// Article sidebar (D-62; markup in pages/insights/[slug].astro). "In this article" marks the section
// being read. Wide screens: the list is always open (the summary is a label, not a toggle) and the
// sidebar is sticky. Narrow screens: the sidebar sits above the article and the list starts folded.
// Re-wired on every page load.

const WIDE = '(min-width: 1100px)';

let page: AbortController | null = null;
document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => { page?.abort(); page = null; });

function init() {
  page?.abort();
  const nav = document.querySelector<HTMLElement>('[data-toc]');
  if (!nav) return;
  const ctl = new AbortController();
  page = ctl;
  const { signal } = ctl;

  const details = nav.querySelector<HTMLDetailsElement>('details')!;
  const summary = details.querySelector<HTMLElement>('summary')!;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  const wide = window.matchMedia(WIDE);

  const layout = () => {
    details.open = wide.matches;
    if (wide.matches) summary.setAttribute('tabindex', '-1');
    else summary.removeAttribute('tabindex');
  };
  layout();
  wide.addEventListener('change', layout, { signal });
  // On wide screens the summary is a heading: never let it fold the list.
  summary.addEventListener('click', (e) => { if (wide.matches) e.preventDefault(); }, { signal });

  let current = -1;
  const mark = () => {
    const offset = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80) + 96;
    let idx = 0;
    targets.forEach((t, n) => { if (t && t.getBoundingClientRect().top - offset <= 0) idx = n; });
    // At the very end of the page the last section may never reach the line: mark it anyway.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      targets.forEach((t, n) => { if (t && n > idx && t.getBoundingClientRect().top < window.innerHeight) idx = n; });
    }
    if (idx === current) return;
    current = idx;
    links.forEach((a, n) => {
      a.classList.toggle('is-active', n === idx);
      if (n === idx) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    // Keep the active entry in view when the sticky sidebar scrolls on short screens.
    const aside = nav.closest<HTMLElement>('.article-aside');
    const link = links[idx];
    if (wide.matches && aside && link && aside.scrollHeight > aside.clientHeight) {
      const a = aside.getBoundingClientRect();
      const l = link.getBoundingClientRect();
      if (l.top < a.top || l.bottom > a.bottom) aside.scrollTop += l.top - a.top - a.height / 2;
    }
  };

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; mark(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true, signal });
  window.addEventListener('resize', onScroll, { passive: true, signal });
  mark();
}
