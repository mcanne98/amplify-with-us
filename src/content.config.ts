import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Editorial categories for Insights (thought leadership, not a service offering). */
export const INSIGHT_CATEGORIES = [
  'Strategy & Leadership',
  'Technology & Transformation',
  'Intelligence & Automation',
  'Learning & Enablement',
  'Emerging Trends',
] as const;

const insights = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/insights' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().max(110),
      description: z.string().max(200),
      category: z.enum(INSIGHT_CATEGORIES),
      publishDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      author: z.string(),
      /** Must be true before publication: confirms the author approved attribution. */
      authorApproved: z.boolean().default(false),
      image: image().optional(),
      imageAlt: z.string().optional(),
      /** Optional link from the article to the most relevant offering. */
      relatedOffering: z.enum(['advise', 'transform', 'empower']).optional(),
      draft: z.boolean().default(true),
    }),
});

export const collections = { insights };
