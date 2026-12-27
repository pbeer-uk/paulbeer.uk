import { SITE, SOCIAL_LINKS } from '../data/site';

export const PERSON_ID = `${SITE.url}/#person`;
export const WEBSITE_ID = `${SITE.url}/#website`;

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface SchemaCollectionItem {
  name: string;
  url: string;
  description?: string;
}

function imageObjectNode(
  url: string,
  options: { isDefaultOg?: boolean; width?: number; height?: number } = {},
): Record<string, unknown> {
  const width = options.width ?? (options.isDefaultOg ? 1200 : undefined);
  const height = options.height ?? (options.isDefaultOg ? 630 : undefined);
  return {
    '@type': 'ImageObject',
    url,
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
  };
}

export function personNode(): Record<string, unknown> {
  const aboutUrl = `${SITE.url}/about/`;
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: SITE.author.name,
    url: SITE.holdingMode ? `${SITE.url}/` : aboutUrl,
    ...(!SITE.holdingMode ? { mainEntityOfPage: { '@id': `${aboutUrl}#webpage` } } : {}),
    jobTitle: SITE.author.role,
    description: SITE.author.bio,
    knowsAbout: [...SITE.author.knowsAbout],
    ...(SOCIAL_LINKS.length > 0 ? { sameAs: SOCIAL_LINKS.map((link) => link.href) } : {}),
  };
}

export function websiteNode(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE.url}/`,
    name: SITE.name,
    alternateName: SITE.domain,
    description: SITE.description,
    inLanguage: SITE.locale,
    author: { '@id': PERSON_ID },
    publisher: { '@id': PERSON_ID },
  };
}

export function breadcrumbNode(items: BreadcrumbItem[], pageUrl: string): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildHomeSchema(pageUrl: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode(),
      websiteNode(),
      {
        '@type': SITE.holdingMode ? 'ProfilePage' : 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: SITE.title,
        description: SITE.description,
        inLanguage: SITE.locale,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': PERSON_ID },
        ...(SITE.holdingMode ? { mainEntity: { '@id': PERSON_ID } } : {}),
      },
    ],
  };
}

export function buildAboutSchema(pageUrl: string, title: string, description: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode(),
      websiteNode(),
      breadcrumbNode(
        [
          { name: 'Home', url: `${SITE.url}/` },
          { name: 'About', url: pageUrl },
        ],
        pageUrl,
      ),
      {
        '@type': ['AboutPage', 'ProfilePage'],
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: SITE.locale,
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        mainEntity: { '@id': PERSON_ID },
      },
    ],
  };
}

export function buildCollectionSchema(options: {
  pageUrl: string;
  sectionName: string;
  title: string;
  description: string;
  items: SchemaCollectionItem[];
}): Record<string, unknown> {
  const { pageUrl, sectionName, title, description, items } = options;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode(),
      websiteNode(),
      breadcrumbNode(
        [
          { name: 'Home', url: `${SITE.url}/` },
          { name: sectionName, url: pageUrl },
        ],
        pageUrl,
      ),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: SITE.locale,
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        author: { '@id': PERSON_ID },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: items.length,
          itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            url: item.url,
            ...(item.description ? { description: item.description } : {}),
          })),
        },
      },
    ],
  };
}

export function buildNoteSchema(options: {
  pageUrl: string;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  category: string;
  tags: string[];
  wordCount: number;
  ogImageUrl: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
  isDefaultOgImage?: boolean;
}): Record<string, unknown> {
  const {
    pageUrl,
    title,
    description,
    pubDate,
    updatedDate,
    category,
    tags,
    wordCount,
    ogImageUrl,
    ogImageWidth,
    ogImageHeight,
    isDefaultOgImage = false,
  } = options;
  const articleId = `${pageUrl}#article`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode(),
      websiteNode(),
      breadcrumbNode(
        [
          { name: 'Home', url: `${SITE.url}/` },
          { name: 'Notes', url: `${SITE.url}/notes/` },
          { name: title, url: pageUrl },
        ],
        pageUrl,
      ),
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: SITE.locale,
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        mainEntity: { '@id': articleId },
      },
      {
        '@type': 'BlogPosting',
        '@id': articleId,
        headline: title,
        description,
        url: pageUrl,
        mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
        image: imageObjectNode(ogImageUrl, {
          isDefaultOg: isDefaultOgImage,
          width: ogImageWidth,
          height: ogImageHeight,
        }),
        datePublished: pubDate.toISOString(),
        dateModified: (updatedDate ?? pubDate).toISOString(),
        articleSection: category,
        ...(tags.length > 0 ? { keywords: tags.join(', ') } : {}),
        ...(wordCount > 0 ? { wordCount } : {}),
        inLanguage: SITE.locale,
        author: { '@id': PERSON_ID },
        publisher: { '@id': PERSON_ID },
      },
    ],
  };
}

export function buildLabProjectSchema(options: {
  pageUrl: string;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  stack: string[];
  tags?: string[];
  repoUrl?: string;
  demoUrl?: string;
  applicationCategory?: string;
  ogImageUrl: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
  isDefaultOgImage?: boolean;
}): Record<string, unknown> {
  const {
    pageUrl,
    title,
    description,
    pubDate,
    updatedDate,
    stack,
    tags = [],
    repoUrl,
    demoUrl,
    applicationCategory,
    ogImageUrl,
    ogImageWidth,
    ogImageHeight,
    isDefaultOgImage = false,
  } = options;
  const workId = `${pageUrl}#project`;
  const isWebApp = Boolean(demoUrl);
  const isCodeProject = Boolean(repoUrl);

  const projectType: string | string[] =
    isWebApp && isCodeProject
      ? ['WebApplication', 'SoftwareSourceCode']
      : isWebApp
        ? 'WebApplication'
        : isCodeProject
          ? 'SoftwareSourceCode'
          : 'CreativeWork';

  const projectNode: Record<string, unknown> = {
    '@type': projectType,
    '@id': workId,
    name: title,
    description,
    url: demoUrl ?? pageUrl,
    mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
    image: imageObjectNode(ogImageUrl, {
      isDefaultOg: isDefaultOgImage,
      width: ogImageWidth,
      height: ogImageHeight,
    }),
    datePublished: pubDate.toISOString(),
    dateModified: (updatedDate ?? pubDate).toISOString(),
    inLanguage: SITE.locale,
    author: { '@id': PERSON_ID },
    creator: { '@id': PERSON_ID },
    ...(isWebApp
      ? {
          applicationCategory: applicationCategory ?? 'UtilitiesApplication',
          operatingSystem: 'Web Browser',
          isAccessibleForFree: true,
        }
      : {}),
    ...(repoUrl ? { codeRepository: repoUrl } : {}),
    ...(tags.length > 0 ? { keywords: tags.join(', ') } : {}),
    ...(isCodeProject && stack.length > 0 ? { programmingLanguage: stack } : {}),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode(),
      websiteNode(),
      breadcrumbNode(
        [
          { name: 'Home', url: `${SITE.url}/` },
          { name: 'Lab', url: `${SITE.url}/lab/` },
          { name: title, url: pageUrl },
        ],
        pageUrl,
      ),
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: SITE.locale,
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        mainEntity: { '@id': workId },
      },
      projectNode,
    ],
  };
}

/** Safely serialize JSON-LD so closing script tags cannot break HTML parsing. */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
