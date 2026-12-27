import type { APIRoute } from 'astro';
import { ABOUT_PAGE, type AboutSegment } from '../data/about';
import { SITE } from '../data/site';
import { buildMarkdownDocument, markdownResponse } from '../lib/markdown';

function renderSegment(segment: AboutSegment): string {
  if (typeof segment === 'string') {
    return segment;
  }
  const href = segment.href.startsWith('/') ? `${SITE.url}${segment.href}` : segment.href;
  return `[${segment.label}](${href})`;
}

export const GET: APIRoute = () => {
  const sectionBlocks = ABOUT_PAGE.sections.map((section) => {
    const paragraphs = section.paragraphs.map((paragraph) => paragraph.map(renderSegment).join(''));
    return [`## ${section.heading}`, '', paragraphs.join('\n\n')].join('\n');
  });

  const body = [ABOUT_PAGE.lead, '', sectionBlocks.join('\n\n')].join('\n');

  const markdown = buildMarkdownDocument({
    title: ABOUT_PAGE.title,
    description: ABOUT_PAGE.description,
    canonicalUrl: `${SITE.url}/about/`,
    body,
  });

  return markdownResponse(markdown);
};
