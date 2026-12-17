import { loadRenderers } from 'astro:container';
import { getContainerRenderer as mdxContainerRenderer } from '@astrojs/mdx/container-renderer';
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getCollection, render } from 'astro:content';
import { NAV_ITEMS, SITE } from '../data/site';

/** Rewrite root-relative href/src attributes to absolute site URLs for RSS readers. */
function absolutiseUrls(html: string, siteUrl: string): string {
  const origin = siteUrl.replace(/\/$/, '');
  return html.replace(/(href|src)="(\/(?!\/)[^"]*)"/g, `$1="${origin}$2"`);
}

export async function GET(context: APIContext) {
  const siteUrl = (context.site?.toString() ?? SITE.url).replace(/\/$/, '');
  const renderers = await loadRenderers([mdxContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });

  const includeLab = NAV_ITEMS.some((item) => item.href === '/lab/');

  const [notes, labProjects] = await Promise.all([
    getCollection('notes', ({ data }) => !data.draft),
    includeLab ? getCollection('lab', ({ data }) => !data.draft) : Promise.resolve([]),
  ]);

  const noteItems = await Promise.all(
    notes.map(async (entry) => {
      const { Content } = await render(entry);
      const html = absolutiseUrls(await container.renderToString(Content), siteUrl);
      return {
        title: entry.data.title,
        pubDate: entry.data.pubDate,
        description: entry.data.description,
        link: `/notes/${entry.id}/`,
        categories: [entry.data.category, ...entry.data.tags],
        content: html,
      };
    }),
  );

  const labItems = await Promise.all(
    labProjects.map(async (entry) => {
      const { Content } = await render(entry);
      const html = absolutiseUrls(await container.renderToString(Content), siteUrl);
      return {
        title: `Lab: ${entry.data.title}`,
        pubDate: entry.data.pubDate,
        description: entry.data.description,
        link: `/lab/${entry.id}/`,
        categories: ['Lab', ...entry.data.stack],
        content: html,
      };
    }),
  );

  const items = [...noteItems, ...labItems].sort(
    (a, b) => b.pubDate.valueOf() - a.pubDate.valueOf(),
  );

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: `${siteUrl}/`,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
    },
    items,
    customData: [
      `<language>${SITE.locale}</language>`,
      `<atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />`,
    ].join(''),
  });
}
