import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';
import { buildMarkdownDocument, markdownResponse } from '../lib/markdown';
import { formatIsoDate } from '../lib/utils';

export const GET: APIRoute = async () => {
  const notes = (await getCollection('notes', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );

  const lines: string[] = [`Subscribe via [RSS](${SITE.url}/rss.xml).`];

  if (notes.length > 0) {
    lines.push('', '## Published notes', '');
    for (const note of notes) {
      const canonicalUrl = note.data.canonicalUrl ?? `${SITE.url}/notes/${note.id}/`;
      lines.push(`- **${formatIsoDate(note.data.pubDate)}** - [${note.data.title}](${canonicalUrl})`);
      lines.push(`  ${note.data.description}`);
      if (note.data.tags.length > 0) {
        lines.push(`  Tags: ${note.data.tags.join(', ')}`);
      }
    }
  } else {
    lines.push('', 'First field notes are in progress.');
  }

  const markdown = buildMarkdownDocument({
    title: 'Notes',
    description:
      'Notes on side projects, AI experiments and search - how they went and what I learnt.',
    canonicalUrl: `${SITE.url}/notes/`,
    body: lines.join('\n'),
  });

  return markdownResponse(markdown);
};
