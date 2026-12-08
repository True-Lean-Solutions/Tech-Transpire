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
