// Content collections. `videos` (D-57): one YAML file per video in src/content/videos/; the file
// name is the video's permanent URL (/media/<file-name>/). Operating manual: docs/media.md.
// MEDIA_FIXTURES=<folder> builds from tests/fixtures/<folder> instead, for local QA only;
// scripts/deploy-pages.mjs refuses to deploy a build made from fixtures.
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { COLLECTIONS, FORMATS, PROVIDERS, LIMITS } from './lib/media-core';

const fixtures = process.env.MEDIA_FIXTURES;

const videos = defineCollection({
  loader: glob({ pattern: '*.yaml', base: fixtures ? `./tests/fixtures/${fixtures}` : './src/content/videos' }),
  schema: z
    .object({
      title: z.string().min(1).max(LIMITS.title),
      summary: z.string().min(1).max(LIMITS.summary),
      description: z.string().min(1).max(LIMITS.description),
      collection: z.enum(COLLECTIONS),
      format: z.enum(FORMATS),
      durationSeconds: z.number().int().positive(),
      provider: z.enum(PROVIDERS),
      providerId: z.string().min(1),
      providerHash: z.string().min(1).optional(),
      featured: z.boolean().default(false),
      order: z.number().int(),
      publishedAt: z.coerce.date(),
      services: z.array(z.string().min(1)).optional(),
      draft: z.boolean().default(false),
    })
    .strict()
    .superRefine((v, ctx) => {
      if (v.provider === 'bunny' && !/^[^/\s]+\/[^/\s]+$/.test(v.providerId)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['providerId'], message: 'Bunny Stream IDs are "libraryId/videoId".' });
      }
      if (v.providerHash && v.provider !== 'vimeo') {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['providerHash'], message: 'providerHash is only for Vimeo unlisted videos.' });
      }
    }),
});

export const collections = { videos };
