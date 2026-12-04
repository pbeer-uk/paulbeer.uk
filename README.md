# paulbeer.uk

Personal site of **Paul Beer** — working notes and experiments in search, technology, and AI.

Built with [Astro](https://astro.build), portable Markdown/MDX content collections, and modern Vanilla CSS. Deployed to Cloudflare Pages from `pbeer-uk/paulbeer.uk`.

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

## Cloudflare Pages deployment

- **Framework preset**: `Astro`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Node version**: `22+` (`.node-version` is set to `22`)
- `public/_headers` (including `X-Robots-Tag: noindex` on `*.pages.dev`), `public/_redirects`, `robots.txt`, `/sitemap-index.xml`, and `/404.html` are emitted to `dist/` automatically.
