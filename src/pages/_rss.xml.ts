import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';

export async function GET(context: APIContext) {
  const [notes, labProjects] = await Promise.all([
    getCollection('notes', ({ data }) => !data.draft),
    getCollection('lab', ({ data }) => !data.draft),
  ]);

  const items = [
    ...notes.map((entry) => ({
      title: entry.data.title,
      pubDate: entry.data.pubDate,
      description: entry.data.description,
      link: `/notes/${entry.id}/`,
      categories: [entry.data.category, ...entry.data.tags],
    })),
    ...labProjects.map((entry) => ({
      title: `Lab: ${entry.data.title}`,
      pubDate: entry.data.pubDate,
      description: entry.data.description,
      link: `/lab/${entry.id}/`,
      categories: ['Lab', ...entry.data.stack],
    })),
  ].sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items,
    customData: `<language>${SITE.locale}</language>`,
  });
}
