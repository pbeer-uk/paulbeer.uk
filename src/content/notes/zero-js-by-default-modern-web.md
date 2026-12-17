---
title: "Zero JavaScript by default: building paulbeer.uk"
description: "The architectural choices behind paulbeer.uk — Astro static HTML, modern CSS cascade layers, native light-dark() theming, and connected Schema.org JSON-LD."
pubDate: 2026-12-03
category: "Web Architecture"
tags: ["Astro", "Core Web Vitals", "Modern CSS", "Schema.org"]
draft: true
---

Most personal sites ship tens or hundreds of kilobytes of client-side JavaScript to solve problems the web platform already handles natively. For `paulbeer.uk`, the constraint was simple: **zero client-side JavaScript by default**, guided by Chrome's Modern Web Guidance and Bauhaus functionalism.

## Architecture choices

| Layer | Implementation | Reason |
| :--- | :--- | :--- |
| HTML & Routing | Astro static build (`trailingSlash: 'always'`) | Predictable canonical URLs and instant edge HTML on Cloudflare Pages |
| Styling | Vanilla CSS with `@layer`, nesting, logical properties | No framework bloat, predictable cascade, easy to refactor later |
| Colour scheme | `<meta name="color-scheme" content="light dark">` + `light-dark()` | Honours OS preference natively with zero flash and zero JS |
| Typography | Self-hosted Fontsource variable fonts (`Inter`, `JetBrains Mono`) | Zero third-party font requests with a single preloaded Latin subset |
| Structured data | Connected Schema.org `@graph` JSON-LD | Links `Person`, `WebSite`, `BreadcrumbList`, and `BlogPosting` via `@id` |

## Portable plain-text content

Every article and lab write-up lives as plain Markdown or MDX with typed YAML frontmatter. If the presentation layer is rebuilt years from now, the content moves cleanly without lock-in:

```yaml
---
title: "Zero JavaScript by default: building paulbeer.uk"
description: "Minimal, portable frontmatter."
pubDate: 2026-12-03
category: "Web Architecture"
tags: ["Astro", "Core Web Vitals"]
---
```

Form follows function: ship clean semantics, respect browser capabilities, and let the platform do the heavy lifting.
