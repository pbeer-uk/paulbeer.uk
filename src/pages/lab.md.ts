import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';
import { buildMarkdownDocument, markdownResponse } from '../lib/markdown';
import { LAB_STATUS_LABELS } from '../lib/utils';

export const GET: APIRoute = async () => {
  const projects = (await getCollection('lab', ({ data }) => !data.draft)).sort((a, b) => {
    const orderA = a.data.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.data.order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
  });

  const lines: string[] = [
    'Each entry covers what it does, how it was built and the trade-offs behind it.',
  ];

  if (projects.length > 0) {
    lines.push('', '## Projects', '');
    for (const project of projects) {
      const canonicalUrl = project.data.canonicalUrl ?? `${SITE.url}/lab/${project.id}/`;
      lines.push(`- [${project.data.title}](${canonicalUrl}) (${LAB_STATUS_LABELS[project.data.status]})`);
      lines.push(`  ${project.data.description}`);
      if (project.data.tags.length > 0) {
        lines.push(`  Tags: ${project.data.tags.join(', ')}`);
      }
      if (project.data.stack.length > 0) {
        lines.push(`  Stack: ${project.data.stack.join(', ')}`);
      }
    }
  } else {
    lines.push('', 'First lab entries are in progress.');
  }

  const markdown = buildMarkdownDocument({
    title: 'Lab',
    description:
      'Side projects, AI prototypes and small web experiments - what each one does and how it was built.',
    canonicalUrl: `${SITE.url}/lab/`,
    body: lines.join('\n'),
  });

  return markdownResponse(markdown);
};
