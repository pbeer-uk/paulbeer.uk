import { SITE } from '../data/site';

/** Escape double quotes and newlines for single-line YAML frontmatter scalars. */
function yamlString(value: string): string {
  return JSON.stringify(value);
}

/** Build a clean Markdown document with structured YAML frontmatter for agents. */
export function buildMarkdownDocument(options: {
  title: string;
  description: string;
  canonicalUrl: string;
  pubDate?: Date;
  updatedDate?: Date;
  category?: string;
  status?: string;
  tags?: string[];
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  body: string;
}): string {
  const frontmatterLines: string[] = [
    '---',
    `title: ${yamlString(options.title)}`,
    `description: ${yamlString(options.description)}`,
    `url: ${yamlString(options.canonicalUrl)}`,
    `author: ${yamlString(SITE.author.name)}`,
  ];

  if (options.pubDate) {
    frontmatterLines.push(`published: ${options.pubDate.toISOString().slice(0, 10)}`);
  }
  if (options.updatedDate) {
    frontmatterLines.push(`updated: ${options.updatedDate.toISOString().slice(0, 10)}`);
  }
  if (options.category) {
    frontmatterLines.push(`category: ${yamlString(options.category)}`);
  }
  if (options.status) {
    frontmatterLines.push(`status: ${yamlString(options.status)}`);
  }
  if (options.tags && options.tags.length > 0) {
    frontmatterLines.push(`tags: [${options.tags.map(yamlString).join(', ')}]`);
  }
  if (options.stack && options.stack.length > 0) {
    frontmatterLines.push(`stack: [${options.stack.map(yamlString).join(', ')}]`);
  }
  if (options.repoUrl) {
    frontmatterLines.push(`repository: ${yamlString(options.repoUrl)}`);
  }
  if (options.demoUrl) {
    frontmatterLines.push(`demo: ${yamlString(options.demoUrl)}`);
  }

  frontmatterLines.push('---');

  const trimmedBody = options.body.trim();
  return `${frontmatterLines.join('\n')}\n\n# ${options.title}\n\n${options.description}\n\n${trimmedBody}\n`;
}

export function markdownResponse(markdown: string): Response {
  return new Response(markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
}
