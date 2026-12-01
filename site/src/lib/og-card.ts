// Open Graph title cards for videos (D-57): 1200×630 PNG, rendered at build time with sharp
// (already used by Astro's image pipeline; no new dependency). Navy ground, the line motif, the
// collection eyebrow, the title in Newsreader and the "Tech Transpire" wordmark bottom-left.
// Fonts are the OFL TTFs in src/assets/og-fonts (sharp/Pango can't read the site's woff2 files).
// Paths resolve from site/, where every build command runs.
import sharp from 'sharp';
import path from 'node:path';
import { motifPaths } from './media-core';

const FONTS = path.resolve('src/assets/og-fonts');
const SERIF = path.join(FONTS, 'Newsreader.ttf');
const SANS = path.join(FONTS, 'LibreFranklin.ttf');
const W = 1200, H = 630, X = 80;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (markup: string, fontfile: string, font: string, width: number) =>
  sharp({ text: { text: markup, font, fontfile, rgba: true, width, wrap: 'word', dpi: 72 } }).png().toBuffer({ resolveWithObject: true });

export async function renderOgCard({ eyebrow, title }: { eyebrow: string; title: string }): Promise<Buffer> {
  const lines = motifPaths(W, H).map((d) => `<path d="${d}"/>`).join('');
  const ground = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#0B1A2F"/><g fill="none" stroke="#57B8FF" stroke-opacity=".14" stroke-width="2">${lines}</g></svg>`);
  // Long titles step down a size so three lines always fit between the eyebrow and the wordmark.
  const size = title.length > 52 ? 58 : 68;
  const [eb, tt, wm] = await Promise.all([
    text(`<span foreground="#9FD3FF" font_weight="600" letter_spacing="${Math.round(22 * 0.16 * 1024)}">${esc(eyebrow.toUpperCase())}</span>`, SANS, 'Libre Franklin 22', 1000),
    text(`<span foreground="#FFFFFF" letter_spacing="${Math.round(-0.01 * size * 1024)}">${esc(title)}</span>`, SERIF, `Newsreader ${size} @opsz=72`, 980),
    text(`<span foreground="#FFFFFF"><b>Tech</b> Transpire</span>`, SANS, 'Libre Franklin 28', 600),
  ]);
  return sharp(ground)
    .composite([
      { input: eb.data, left: X, top: 88 },
      { input: tt.data, left: X, top: 140 },
      { input: wm.data, left: X, top: H - 80 - wm.info.height },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
}
