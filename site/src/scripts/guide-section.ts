// Inline playbook section (D-59; markup in components/GuideSection.astro). The same lead contract as
// the field-guide card (D-56, scripts/guide.ts): the PDF downloads inside the submit handler, then a
// fire-and-forget POST of URLSearchParams to the guide endpoint. A filled honeypot shows the same
// confirmation and sends and downloads nothing. Re-wired on every page load.

const DONE_KEY = 'tt:guide:done';
// Loose on purpose: the browser's own email check runs too, and the Apps Script has the final say.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let page: AbortController | null = null;
document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => { page?.abort(); page = null; });

function init() {
  page?.abort();
  const section = document.querySelector<HTMLElement>('[data-guide-section]');
  if (!section) return;
  const ctl = new AbortController();
  page = ctl;
  const { signal } = ctl;
  const loadedAt = Date.now();

  const form = section.querySelector<HTMLFormElement>('[data-guide-section-form]')!;
  const done = section.querySelector<HTMLElement>('[data-guide-section-done]')!;
  const name = form.querySelector<HTMLInputElement>('input[name="name"]')!;
  const email = form.querySelector<HTMLInputElement>('input[name="email"]')!;
  const honeypot = form.querySelector<HTMLInputElement>('input[name="website"]')!;
  const err = form.querySelector<HTMLElement>('.pb-err')!;
  let noticeShown = '';

  // The notice line counts as shown once the form is on screen; the art moves only while it is.
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.target === form && en.isIntersecting && !noticeShown) noticeShown = new Date().toISOString();
      if (en.target === section) {
        section.classList.toggle('is-live', en.isIntersecting);
        document.documentElement.classList.toggle('pb-in-view', en.isIntersecting);
      }
    }
  }, { threshold: 0.15 });
  io.observe(form);
  io.observe(section);
  signal.addEventListener('abort', () => { io.disconnect(); document.documentElement.classList.remove('pb-in-view'); });
  book(section, signal);

  const fail = (field: HTMLInputElement, message: string) => {
    field.setAttribute('aria-invalid', 'true');
    err.textContent = message;
    err.hidden = false;
    field.focus();
  };
  [name, email].forEach((f) => f.addEventListener('input', () => f.removeAttribute('aria-invalid'), { signal }));

  // A same-site file saved through a temporary link, inside the submit itself so the browser
  // treats the download as asked for.
  const download = () => {
    const link = Object.assign(document.createElement('a'), { href: section.dataset.file ?? '', download: section.dataset.fileName ?? '', hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    name.removeAttribute('aria-invalid');
    email.removeAttribute('aria-invalid');
    err.hidden = true;
    const nameValue = name.value.trim();
    const emailValue = email.value.trim();
    if (nameValue.length < 2) return fail(name, 'Please enter your name.');
    if (!emailValue) return fail(email, 'Please enter your work email.');
    if (!EMAIL.test(emailValue) || !email.checkValidity()) return fail(email, 'That email address does not look right.');

    if (!honeypot.value.trim()) {
      download();
      const params = new URLSearchParams({
        form: 'tt-guide',
        guide: section.dataset.guide ?? '',
        source: section.dataset.source ?? 'section',
        page: location.pathname,
        name: nameValue,
        email: emailValue,
        website: '',
        form_ts: String(loadedAt),
        notice_shown: noticeShown || new Date().toISOString(),
        submitted: new Date().toISOString(),
      });
      // Fire-and-forget: the download never waits on the sheet.
      fetch(section.dataset.endpoint ?? '', { method: 'POST', body: params, mode: 'no-cors', keepalive: true }).catch(() => {});
    }
    // The card's tab stops nudging on this browser once the guide is downloaded.
    try { localStorage.setItem(DONE_KEY, String(Date.now())); } catch { /* not remembered */ }
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
  }, { signal });
}

// The playbook as a 3D model (markup and faces in GuideSection.astro). Drag to turn it (with a little
// inertia), click or tap to open the cover, arrow keys and Enter from the keyboard. A mouse hovering
// over it tilts it slightly. Left alone, it settles back to its resting pose. Under reduced motion it
// moves only while it is dragged: no coasting, no easing, the cover opens at once. On phones (760px and
// narrower) it stays a still picture: not focusable, no hint, and touches only scroll the page.
const POSE = { closed: { ry: -26, rx: 8 }, open: { ry: -8, rx: 10 } };
const IDLE_MS = 2600;
const WIDE = '(min-width: 761px)';

function book(section: HTMLElement, signal: AbortSignal) {
  const stage = section.querySelector<HTMLElement>('[data-pb-book]');
  if (!stage) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clampX = (v: number) => Math.max(-16, Math.min(24, v));
  const wide = matchMedia(WIDE);
  let on = false;

  let ry = POSE.closed.ry, rx = POSE.closed.rx, vy = 0, vx = 0;
  let open = 0, wantOpen = false;
  let tiltY = 0, tiltX = 0;
  let dragging = false, moved = 0, lastX = 0, lastY = 0, lastT = 0;
  let idleAt = 0, raf = 0, timer = 0;

  const write = () => {
    // The angle goes to CSS folded into -180..180, so the sheen and shadow never drift however often it spins.
    const fold = ((((ry + 180) % 360) + 360) % 360) - 180;
    stage.style.setProperty('--ry', fold.toFixed(2));
    stage.style.setProperty('--foot', (0.4 + 0.6 * Math.abs(Math.cos((fold * Math.PI) / 180))).toFixed(3));
    stage.style.setProperty('--rx', rx.toFixed(2));
    stage.style.setProperty('--open', open.toFixed(3));
  };
  const kick = () => { clearTimeout(timer); if (!raf) raf = requestAnimationFrame(tick); };
  signal.addEventListener('abort', () => { cancelAnimationFrame(raf); clearTimeout(timer); });

  // Interactive only on wide screens; narrowing the window puts it back to the still, closed pose.
  const mode = () => {
    if (wide.matches === on && stage.hasAttribute('aria-hidden') !== on) return;
    on = wide.matches;
    stage.classList.toggle('is-interactive', on);
    if (on) {
      stage.removeAttribute('aria-hidden');
      stage.setAttribute('tabindex', '0');
      stage.setAttribute('role', 'group');
      stage.setAttribute('aria-roledescription', '3D model');
      stage.setAttribute('aria-label', stage.dataset.label ?? '');
    } else {
      for (const a of ['tabindex', 'role', 'aria-roledescription', 'aria-label']) stage.removeAttribute(a);
      stage.setAttribute('aria-hidden', 'true');
      dragging = false; stage.classList.remove('is-dragging');
      wantOpen = false; vy = vx = tiltX = tiltY = 0;
      ry = POSE.closed.ry; rx = POSE.closed.rx; open = 0;
      cancelAnimationFrame(raf); raf = 0; clearTimeout(timer);
      for (const p of ['--ry', '--rx', '--open', '--foot']) stage.style.removeProperty(p);
    }
  };
  mode();
  wide.addEventListener('change', mode, { signal });

  // How far the open spread may scale: two pages wide, within the visual column.
  const column = stage.parentElement!;
  const fit = () => {
    const room = column.clientWidth * 0.96, w = stage.offsetWidth;
    if (w) stage.style.setProperty('--fit', Math.min(0.78, room / (2 * w)).toFixed(3));
  };
  const ro = new ResizeObserver(fit);
  ro.observe(column);
  signal.addEventListener('abort', () => ro.disconnect());

  function tick(now: number) {
    raf = 0;
    let busy = false;
    const target = wantOpen ? 1 : 0;
    if (still || Math.abs(target - open) < 0.002) open = target;
    else { open += (target - open) * 0.11; busy = true; }

    if (!dragging) {
      if (!still && (Math.abs(vy) > 0.04 || Math.abs(vx) > 0.04)) {
        // Coasting after a flick.
        ry += vy; rx = clampX(rx + vx); vy *= 0.94; vx *= 0.88;
        idleAt = now + IDLE_MS; busy = true;
      } else if (now < idleAt) {
        timer = window.setTimeout(kick, idleAt - now);
      } else {
        // Back to the resting pose, the short way round.
        const pose = wantOpen ? POSE.open : POSE.closed;
        const ty = pose.ry + tiltY + 360 * Math.round((ry - pose.ry - tiltY) / 360);
        const tx = pose.rx + tiltX;
        if (still || (Math.abs(ty - ry) < 0.05 && Math.abs(tx - rx) < 0.05)) { ry = ty - 360 * Math.round((ty - pose.ry) / 360); rx = tx; }
        else { ry += (ty - ry) * 0.085; rx += (tx - rx) * 0.085; busy = true; }
      }
    }
    write();
    if (busy) raf = requestAnimationFrame(tick);
  }

  const toggle = (to = !wantOpen) => { wantOpen = to; vy = vx = 0; idleAt = 0; tiltX = tiltY = 0; kick(); };

  stage.addEventListener('pointerdown', (e) => {
    if (!on || e.button !== 0) return;
    dragging = true; moved = 0; vy = vx = 0;
    lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
  }, { signal });

  stage.addEventListener('pointermove', (e) => {
    if (!on) return;
    if (!dragging) {
      // A mouse resting over the book tilts it a little towards the pointer.
      if (e.pointerType !== 'mouse' || performance.now() < idleAt) return;
      const r = stage.getBoundingClientRect();
      tiltY = ((e.clientX - r.left) / r.width - 0.5) * 16;
      tiltX = -((e.clientY - r.top) / r.height - 0.5) * 10;
      kick();
      return;
    }
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    const dt = Math.max(8, e.timeStamp - lastT);
    lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
    moved += Math.abs(dx) + Math.abs(dy);
    ry += dx * 0.5;
    // Touch keeps vertical drags for scrolling the page (touch-action: pan-y), so only a mouse or pen tips it.
    if (e.pointerType !== 'touch') rx = clampX(rx - dy * 0.32);
    // Velocity in degrees per frame (~16 ms), for the coast after release.
    vy = (dx * 0.5 * 16) / dt;
    vx = e.pointerType !== 'touch' ? (-dy * 0.32 * 16) / dt : 0;
    write();
  }, { signal });

  const release = (e: PointerEvent, cancelled: boolean) => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    if (!cancelled && moved < 6) return toggle();
    // A drag that stopped before letting go does not coast.
    if (cancelled || e.timeStamp - lastT > 90) vy = vx = 0;
    idleAt = performance.now() + IDLE_MS;
    kick();
  };
  stage.addEventListener('pointerup', (e) => release(e, false), { signal });
  stage.addEventListener('pointercancel', (e) => release(e, true), { signal });
  stage.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !dragging && (tiltX || tiltY)) { tiltX = tiltY = 0; kick(); }
  }, { signal });

  stage.addEventListener('keydown', (e) => {
    if (!on) return;
    const step = still ? 0 : 1.6;
    switch (e.key) {
      case 'ArrowLeft': ry -= still ? 25 : 0; vy = -step; break;
      case 'ArrowRight': ry += still ? 25 : 0; vy = step; break;
      case 'ArrowUp': rx = clampX(rx + (still ? 10 : 0)); vx = step * 0.6; break;
      case 'ArrowDown': rx = clampX(rx - (still ? 10 : 0)); vx = -step * 0.6; break;
      case 'Enter': case ' ': toggle(); e.preventDefault(); return;
      case 'Escape': if (wantOpen) { toggle(false); e.preventDefault(); } return;
      case 'Home': toggle(false); e.preventDefault(); return;
      default: return;
    }
    e.preventDefault();
    idleAt = performance.now() + IDLE_MS;
    write();
    kick();
  }, { signal });
}
