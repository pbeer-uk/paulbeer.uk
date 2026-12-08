# paulbeer.uk

Personal site of **Paul Beer** - working notes and experiments in search, technology, and AI.

Built with [Astro](https://astro.build), portable Markdown/MDX content collections, and modern Vanilla CSS. Deployed to Cloudflare Workers Static Assets from `pbeer-uk/paulbeer.uk`.

## Local setup

```sh
npm install
npx modern-web-guidance@latest install   # restores the vendored Chrome Modern Web Guidance skill (pinned in skills-lock.json)
```

| Command | Action |
| :--- | :--- |
| `npm run dev` | Start local dev server (`./node_modules/.bin/astro dev --background` for background mode) |
| `npm run build` | Build production static output to `./dist/` |
| `npm run preview` | Preview `./dist/` locally |
| `npm run indexnow:dry` | Preview the IndexNow JSON payload from `./dist/sitemap-*.xml` without sending |
| `npm run indexnow` | Submit live sitemap URLs (or explicit paths) to IndexNow |

## Holding mode vs full site

Currently publishing the holding home page (`/`, `/index.md`, and `/404.html`). The `About`, `Lab`, `Notes`, and `RSS` routes are kept unpublished under `src/pages/_*` until content is ready:

- **Notes / Articles**: `src/content/notes/<slug>.md` (builds `/notes/<slug>/` and `/notes/<slug>.md`)
- **Lab / Projects**: `src/content/lab/<slug>.md` (builds `/lab/<slug>/` and `/lab/<slug>.md`)
- **Site config & `sameAs` links**: `src/data/site.ts` (set `holdingMode: false` and remove leading `_` prefixes under `src/pages/` when launching sections)

## Cloudflare Workers Static Assets deployment

- **Configuration**: `wrangler.jsonc` (serves static assets from `./dist` with `force-trailing-slash`, `404-page`, and a route-scoped Worker in `src/worker.ts` for `Accept: text/markdown` negotiation on `/`, `/notes/*`, and `/lab/*`; static CSS/fonts/images bypass the Worker)
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy && npm run indexnow`
- **Node version**: `22+` (`.node-version` is set to `22`)
- `public/_headers` (security, caching, Markdown content-type, and defensive `X-Robots-Tag: noindex` on `*.workers.dev`), `public/_redirects`, `robots.txt`, IndexNow key verification (`public/<key>.txt`), `/sitemap-index.xml` (frontmatter-driven `<lastmod>`), and `/404.html` are emitted to `dist/` automatically.
