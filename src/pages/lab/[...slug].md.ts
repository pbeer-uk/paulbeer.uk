import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../../data/site';
import { buildMarkdownDocument, markdownResponse } from '../../lib/markdown';

export async function getStaticPaths() {
  const projects = await getCollection('lab', ({ data }) => !data.draft);
  return projects.map((project) => ({
    params: { slug: project.id },
    props: { project },
  }));
}

export const GET: APIRoute = ({ props }) => {
  const { project } = props;
  const canonicalUrl = project.data.canonicalUrl ?? `${SITE.url}/lab/${project.id}/`;

  const markdown = buildMarkdownDocument({
    title: project.data.title,
    description: project.data.description,
    canonicalUrl,
    pubDate: project.data.pubDate,
    updatedDate: project.data.updatedDate,
    status: project.data.status,
    tags: project.data.tags,
    stack: project.data.stack,
    repoUrl: project.data.repoUrl,
    demoUrl: project.data.demoUrl,
    body: project.body ?? '',
  });

  return markdownResponse(markdown);
};
