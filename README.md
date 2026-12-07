# paulbeer.uk

Personal site of **Paul Beer** — working notes and experiments in search, technology, and AI.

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

## Holding mode vs full site

Currently publishing the holding home page (`/` and `/404.html`). The `About`, `Lab`, `Notes`, and `RSS` routes are kept unpublished under `src/pages/_*` until content is ready:

- **Notes / Articles**: `src/content/notes/<slug>.md`
- **Lab / Projects**: `src/content/lab/<slug>.md`
- **Site config & `sameAs` links**: `src/data/site.ts` (set `holdingMode: false` and remove leading `_` prefixes under `src/pages/` when launching sections)

## Cloudflare Workers Static Assets deployment

- **Configuration**: `wrangler.jsonc` (serves static assets from `./dist` with `force-trailing-slash` and `404-page` handling; `workers.dev` and preview URLs disabled, custom domain `paulbeer.uk`)
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`
- **Node version**: `22+` (`.node-version` is set to `22`)
- `public/_headers` (security, caching, and defensive `X-Robots-Tag: noindex` on `*.workers.dev`), `public/_redirects`, `robots.txt`, `/sitemap-index.xml`, and `/404.html` are emitted to `dist/` automatically.
