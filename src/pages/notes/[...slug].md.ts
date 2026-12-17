import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../../data/site';
import { buildMarkdownDocument, markdownResponse } from '../../lib/markdown';

export async function getStaticPaths() {
  const notes = await getCollection('notes', ({ data }) => !data.draft);
  return notes.map((note) => ({
    params: { slug: note.id },
    props: { note },
  }));
}

export const GET: APIRoute = ({ props }) => {
  const { note } = props;
  const canonicalUrl = note.data.canonicalUrl ?? `${SITE.url}/notes/${note.id}/`;

  const markdown = buildMarkdownDocument({
    title: note.data.title,
    description: note.data.description,
    canonicalUrl,
    pubDate: note.data.pubDate,
    updatedDate: note.data.updatedDate,
    category: note.data.category,
    tags: note.data.tags,
    body: note.body ?? '',
  });

  return markdownResponse(markdown);
};
