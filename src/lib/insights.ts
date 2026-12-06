import { getCollection, type CollectionEntry } from 'astro:content';

export type Insight = CollectionEntry<'insights'>;

/** Published = not a draft and authorship approved. Drafts can be previewed locally with INSIGHTS_PREVIEW=1. */
export async function getPublishedInsights(): Promise<Insight[]> {
  const preview = process.env.INSIGHTS_PREVIEW === '1' && import.meta.env.DEV;
  const all = await getCollection('insights', ({ data }) => preview || (!data.draft && data.authorApproved));
  return all.sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime());
}

export function readingTime(body: string | undefined): number {
  const words = (body ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export const formatDate = (d: Date) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'UTC' }).format(d);
