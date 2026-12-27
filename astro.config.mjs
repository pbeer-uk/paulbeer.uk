// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

const SITE_URL = 'https://paulbeer.uk';
const CONTENT_ROOT = fileURLToPath(new URL('./src/content', import.meta.url));

/**
 * Parse minimal YAML frontmatter dates (pubDate, updatedDate, draft) from a Markdown/MDX file.
 * Keeps astro.config.mjs zero-dependency while emitting strictly frontmatter-driven <lastmod>.
 */
function parseFrontmatterDates(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return null;
  const block = match[1];

  const draftMatch = block.match(/^\s*draft\s*:\s*(true|false)\s*$/m);
  const draft = draftMatch ? draftMatch[1] === 'true' : false;

  const readDate = (key) => {
    const fieldMatch = block.match(new RegExp(`^\\s*${key}\\s*:\\s*["']?([^"'#\\r\\n]+?)["']?\\s*$`, 'm'));
    if (!fieldMatch) return undefined;
    const parsed = new Date(fieldMatch[1].trim());
    return Number.isNaN(parsed.valueOf()) ? undefined : parsed;
  };

  return {
    draft,
    pubDate: readDate('pubDate'),
    updatedDate: readDate('updatedDate'),
  };
}

/** Collect canonical URL -> ISO-8601 lastmod map strictly from content frontmatter. */
function buildFrontmatterLastmodMap() {
  /** @type {Map<string, string>} */
  const lastmodMap = new Map();

  for (const collection of ['notes', 'lab']) {
    const baseDir = path.join(CONTENT_ROOT, collection);
    if (!fs.existsSync(baseDir)) continue;

    /** @type {Date | undefined} */
    let latestCollectionDate;

    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
          continue;
        }
        if (!/\.(md|mdx)$/i.test(entry.name)) continue;

        const meta = parseFrontmatterDates(fs.readFileSync(fullPath, 'utf8'));
        if (!meta || meta.draft) continue;

        const effectiveDate = meta.updatedDate ?? meta.pubDate;
        if (!effectiveDate) continue;

        const relSlug = path
          .relative(baseDir, fullPath)
          .replace(/\\/g, '/')
          .replace(/\.(md|mdx)$/i, '')
          .replace(/\/index$/i, '')
          .toLowerCase();

        const canonical = `${SITE_URL}/${collection}/${relSlug}/`;
        lastmodMap.set(canonical, effectiveDate.toISOString());

        if (!latestCollectionDate || effectiveDate > latestCollectionDate) {
          latestCollectionDate = effectiveDate;
        }
      }
    };

    walk(baseDir);

    if (latestCollectionDate) {
      lastmodMap.set(`${SITE_URL}/${collection}/`, latestCollectionDate.toISOString());
    }
  }

  return lastmodMap;
}

const frontmatterLastmodMap = buildFrontmatterLastmodMap();

/**
 * Native Astro 7 Sätteri HAST plugin: wrap Markdown/MDX tables in a keyboard-focusable
 * horizontal scroll region preserving native <table> semantics (Chrome Modern Web Guidance).
 */
function createWrapTablesPlugin() {
  return () => {
    let captionCounter = 0;

    return {
      name: 'wrap-tables',
      element: {
        filter: ['table'],
        visit(node, ctx) {
          const parent = ctx.parent(node);
          if (
            parent?.type === 'element' &&
            Array.isArray(parent.properties?.className) &&
            parent.properties.className.includes('table-wrapper')
          ) {
            return;
          }

          const caption = Array.isArray(node.children)
            ? node.children.find((el) => el?.type === 'element' && el.tagName === 'caption')
            : undefined;

          /** @type {Record<string, unknown>} */
          const properties = {
            className: ['table-wrapper'],
            tabIndex: 0,
            role: 'region',
          };

          if (caption && caption.type === 'element') {
            const existingId = caption.properties?.id;
            const captionId =
              typeof existingId === 'string' && existingId.length > 0
                ? existingId
                : `table-caption-${++captionCounter}`;
            if (!existingId) {
              ctx.setProperty(caption, 'id', captionId);
            }
            properties.ariaLabelledBy = captionId;
          } else {
            properties.ariaLabel = 'Scrollable table';
          }

          ctx.wrapNode(node, {
            type: 'element',
            tagName: 'div',
            properties,
            children: [],
          });
        },
      },
    };
  };
}

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    format: 'directory',
    inlineStylesheets: 'always',
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.endsWith('/404/') && !page.endsWith('/play/') && !/\.md$/i.test(page),
      serialize(item) {
        const lastmod = frontmatterLastmodMap.get(item.url);
        if (lastmod) {
          item.lastmod = lastmod;
        }
        return item;
      },
    }),
  ],
  markdown: {
    processor: satteri({
      hastPlugins: [createWrapTablesPlugin()],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-dimmed',
      },
      defaultColor: false,
      wrap: true,
    },
  },
});
