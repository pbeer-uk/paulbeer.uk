/**
 * Route-scoped Cloudflare Worker for Markdown for Agents content negotiation.
 *
 * Scoped via `run_worker_first` in wrangler.jsonc to `/`, `/about`, `/about/`,
 * `/notes`, `/notes/*`, `/lab`, and `/lab/*` (excluding direct `.md` requests)
 * so static CSS, fonts, images, and metadata bypass the Worker completely with
 * zero Worker invocations.
 */

interface AssetFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface Env {
  ASSETS: AssetFetcher;
}

/**
 * Parse the HTTP Accept header and return true only when the client explicitly
 * requests `text/markdown` at quality >= `text/html` (ignoring wildcard media ranges).
 */
function prefersMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader || !acceptHeader.toLowerCase().includes('text/markdown')) {
    return false;
  }

  let markdownQ = 0;
  let htmlQ = 0;

  for (const part of acceptHeader.split(',')) {
    const [rawType, ...params] = part.trim().toLowerCase().split(';');
    const mediaType = rawType.trim();
    if (mediaType !== 'text/markdown' && mediaType !== 'text/html') continue;

    let q = 1;
    for (const param of params) {
      const [key, value] = param.trim().split('=');
      if (key === 'q' && value !== undefined) {
        const parsed = Number.parseFloat(value);
        if (!Number.isNaN(parsed)) {
          q = Math.max(0, Math.min(1, parsed));
        }
      }
    }

    if (mediaType === 'text/markdown' && q > markdownQ) {
      markdownQ = q;
    } else if (mediaType === 'text/html' && q > htmlQ) {
      htmlQ = q;
    }
  }

  return markdownQ > 0 && markdownQ >= htmlQ;
}

/** Map a canonical HTML content route to its build-time Markdown companion asset. */
function resolveMarkdownAssetPath(pathname: string): string | null {
  if (pathname === '/') {
    return '/index.md';
  }

  const trimmed = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (trimmed.endsWith('.md')) {
    return null;
  }

  if (trimmed === '/about') {
    return '/about.md';
  }
  if (trimmed === '/notes') {
    return '/notes.md';
  }
  if (trimmed === '/lab') {
    return '/lab.md';
  }

  if (trimmed.startsWith('/notes/') && trimmed.length > '/notes/'.length) {
    return `${trimmed}.md`;
  }
  if (trimmed.startsWith('/lab/') && trimmed.length > '/lab/'.length) {
    const labSubpath = trimmed.slice('/lab/'.length);
    if (labSubpath.includes('/')) {
      return null;
    }
    return `${trimmed}.md`;
  }

  return null;
}

function appendVaryAccept(headers: Headers): void {
  const existing = headers.get('Vary');
  if (!existing) {
    headers.set('Vary', 'Accept');
    return;
  }
  const tokens = existing
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.includes('accept')) {
    headers.set('Vary', `${existing}, Accept`);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return env.ASSETS.fetch(request);
    }

    const url = new URL(request.url);
    const mdAssetPath = resolveMarkdownAssetPath(url.pathname);

    if (mdAssetPath && prefersMarkdown(request.headers.get('Accept'))) {
      const mdUrl = new URL(mdAssetPath, url.origin);
      const mdResponse = await env.ASSETS.fetch(
        new Request(mdUrl.toString(), {
          method: 'GET',
        }),
      );

      if (mdResponse.ok) {
        const body = await mdResponse.text();
        const estimatedTokens = Math.max(1, Math.ceil(body.length / 4));
        const canonicalPath = mdAssetPath === '/index.md' ? '/' : `${mdAssetPath.slice(0, -3)}/`;
        const headers = new Headers(mdResponse.headers);
        headers.set('Content-Type', 'text/markdown; charset=utf-8');
        headers.set('Link', `<https://paulbeer.uk${canonicalPath}>; rel="canonical"`);
        headers.set('x-markdown-tokens', String(estimatedTokens));
        headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('X-Frame-Options', 'DENY');
        headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        appendVaryAccept(headers);

        return new Response(request.method === 'HEAD' ? null : body, {
          status: 200,
          headers,
        });
      }
    }

    const htmlResponse = await env.ASSETS.fetch(request);
    if (!mdAssetPath) {
      return htmlResponse;
    }

    const headers = new Headers(htmlResponse.headers);
    appendVaryAccept(headers);
    return new Response(htmlResponse.body, {
      status: htmlResponse.status,
      statusText: htmlResponse.statusText,
      headers,
    });
  },
};
