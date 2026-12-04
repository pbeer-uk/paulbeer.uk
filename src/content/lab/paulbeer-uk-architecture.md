---
title: "paulbeer.uk — Zero-JS Bauhaus Architecture"
description: "A static Astro site engineered for 100/100 Core Web Vitals, connected Schema.org graphs, and pure CSS light/dark theming with zero client-side JavaScript."
status: "shipped"
pubDate: 2026-12-03
stack: ["Astro", "Modern CSS", "Schema.org JSON-LD", "Cloudflare Pages"]
repoUrl: "https://github.com/pbeer-uk/paulbeer.uk"
demoUrl: "https://paulbeer.uk/"
featured: true
order: 1
---

## Objective

Build a personal site and open AI lab that demonstrates technical discipline rather than merely talking about it. Every architectural decision prioritises longevity, crawlability, accessibility, and speed.

## Technical specification

- **Zero client-side JavaScript by default**: No hydration runtime, no theme-toggle script, and no third-party tag bloat.
- **Modern CSS design system**: Built with cascade layers (`@layer`), native CSS nesting, logical properties, `color-scheme: light dark`, and `light-dark()` with `prefers-color-scheme` fallbacks.
- **Portable content layer**: Plain Markdown and MDX files with typed YAML frontmatter so articles and lab write-ups remain trivially migratable.
- **Connected structured data**: Every route emits an interconnected Schema.org `@graph` anchored on persistent `#person` and `#website` `@id` nodes.

## Why it matters

In Technical SEO and MarTech, the gap between slide-deck recommendations and production engineering is where performance budgets usually break. Treating a personal site as a live reference implementation keeps those fundamentals sharp.
