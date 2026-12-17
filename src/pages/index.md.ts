import type { APIRoute } from 'astro';
import { NAV_ITEMS, SITE, SOCIAL_LINKS } from '../data/site';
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
        "I'm Paul, and this is a small space for side projects and AI experiments - some search-related, others just ideas I wanted to try out. I share notes here on how they went and what I learnt.",
        '',
        '## Sections',
        '',
        ...NAV_ITEMS.map((item) => `- [${item.label}](${SITE.url}${item.href})`),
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
