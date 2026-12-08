import type { APIRoute } from 'astro';
import { SITE, SOCIAL_LINKS } from '../data/site';
import { buildMarkdownDocument, markdownResponse } from '../lib/markdown';

export const GET: APIRoute = () => {
  const socialLines = SOCIAL_LINKS.map((link) => `- [${link.label}](${link.href})`).join('\n');

  const body = SITE.holdingMode
    ? [
        'Status: In progress.',
        '',
        "A new site is taking shape here. Experiments and notes will appear as they're ready.",
        ...(socialLines ? ['', '## Elsewhere', '', socialLines] : []),
      ].join('\n')
    : [
        `Working notes and experiments on search, technology, and AI by ${SITE.author.name}.`,
        '',
        '## Sections',
        '',
        `- [About](${SITE.url}/about/)`,
        `- [Lab](${SITE.url}/lab/)`,
        `- [Notes](${SITE.url}/notes/)`,
        `- [RSS](${SITE.url}/rss.xml)`,
        ...(socialLines ? ['', '## Elsewhere', '', socialLines] : []),
      ].join('\n');

  const markdown = buildMarkdownDocument({
    title: SITE.title,
    description: SITE.description,
    canonicalUrl: `${SITE.url}/`,
    body,
  });

  return markdownResponse(markdown);
};
