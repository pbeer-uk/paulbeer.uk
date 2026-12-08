#!/usr/bin/env node
/**
 * Post-deploy IndexNow ping for paulbeer.uk.
 *
 * Usage:
 *   npm run indexnow                               # submit all live URLs from dist/sitemap-*.xml
 *   npm run indexnow -- --dry-run                  # print JSON payload without sending
 *   npm run indexnow -- /notes/my-post/            # submit specific path(s) or full URL(s)
 *   npm run indexnow -- --strict                   # exit non-zero if IndexNow API fails
 *
 * Cloudflare Workers Builds deploy command:
 *   npx wrangler deploy && npm run indexnow
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = 'paulbeer.uk';
const ORIGIN = `https://${HOST}`;
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url));
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs.filter((arg) => arg.startsWith('--')));
const positionalArgs = rawArgs.filter((arg) => !arg.startsWith('--'));

const dryRun = flags.has('--dry-run');
const strict = flags.has('--strict');
const force = flags.has('--force');

function failOrWarn(message) {
  if (strict) {
    console.error(`[indexnow] ERROR: ${message}`);
    process.exit(1);
  }
  console.warn(`[indexnow] WARN: ${message}`);
  process.exit(0);
}

// Guard against non-production Cloudflare Workers Builds branches.
const ciBranch = process.env.WORKERS_CI_BRANCH;
if (ciBranch && ciBranch !== 'main' && !force) {
  console.log(`[indexnow] Skipping ping on non-main branch "${ciBranch}" (pass --force to override).`);
  process.exit(0);
}

function resolveKey() {
  if (process.env.INDEXNOW_KEY) {
    return process.env.INDEXNOW_KEY.trim();
  }
  if (!fs.existsSync(PUBLIC_DIR)) return null;

  const keyFiles = fs
    .readdirSync(PUBLIC_DIR)
    .filter((file) => /^[a-f0-9]{32}\.txt$/i.test(file));

  for (const file of keyFiles) {
    const stem = file.replace(/\.txt$/i, '');
    const content = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8').trim();
    if (content === stem) {
      return stem;
    }
  }
  return null;
}

function collectSitemapUrls() {
  if (!fs.existsSync(DIST_DIR)) return [];

  const sitemapFiles = fs
    .readdirSync(DIST_DIR)
    .filter((file) => /^sitemap-\d+\.xml$/i.test(file))
    .sort();

  const urls = new Set();
  for (const file of sitemapFiles) {
    const xml = fs.readFileSync(path.join(DIST_DIR, file), 'utf8');
    for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
      const loc = match[1].trim();
      if (loc.startsWith(`${ORIGIN}/`)) {
        urls.add(loc);
      }
    }
  }
  return [...urls];
}

function normaliseTargetUrls(inputs) {
  const urls = new Set();
  for (const input of inputs) {
    const trimmed = input.trim();
    if (!trimmed) continue;
    const resolved = trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? new URL(trimmed)
      : new URL(trimmed.startsWith('/') ? trimmed : `/${trimmed}`, `${ORIGIN}/`);

    if (resolved.host !== HOST) {
      console.warn(`[indexnow] Ignoring off-host URL: ${resolved.toString()}`);
      continue;
    }
    urls.add(resolved.toString());
  }
  return [...urls];
}

const key = resolveKey();
if (!key) {
  console.error('[indexnow] ERROR: No matching public/<32-hex-key>.txt verification file found.');
  process.exit(1);
}

const urlList =
  positionalArgs.length > 0
    ? normaliseTargetUrls(positionalArgs)
    : collectSitemapUrls();

if (urlList.length === 0) {
  failOrWarn('No URLs found to submit (run `npm run build` first or pass explicit paths).');
}

const payload = {
  host: HOST,
  key,
  keyLocation: `${ORIGIN}/${key}.txt`,
  urlList,
};

if (dryRun) {
  console.log('[indexnow] Dry run — payload that would be submitted:');
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

try {
  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (response.status === 200 || response.status === 202) {
    console.log(
      `[indexnow] Submitted ${urlList.length} URL(s) to IndexNow (HTTP ${response.status}).`,
    );
    for (const url of urlList) {
      console.log(`  - ${url}`);
    }
    process.exit(0);
  }

  const body = await response.text().catch(() => '');
  failOrWarn(`IndexNow API returned HTTP ${response.status}${body ? `: ${body}` : ''}`);
} catch (error) {
  failOrWarn(`Network error contacting IndexNow: ${error instanceof Error ? error.message : String(error)}`);
}
