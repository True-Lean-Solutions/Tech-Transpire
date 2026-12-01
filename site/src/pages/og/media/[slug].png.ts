// /og/media/<slug>.png: each published video's 1200×630 share image (D-57), built at build time.
import type { APIRoute, GetStaticPaths } from 'astro';
import { videos } from '../../../lib/media';
import { renderOgCard } from '../../../lib/og-card';

export const getStaticPaths: GetStaticPaths = () => videos.map((v) => ({ params: { slug: v.slug }, props: { eyebrow: v.label, title: v.data.title } }));

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOgCard(props as { eyebrow: string; title: string });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
