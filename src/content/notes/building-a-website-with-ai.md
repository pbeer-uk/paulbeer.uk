---
title: Building a website with AI
description: I used Google Antigravity, Astro and Cloudflare to launch this site. Design and code moved fast; SEO and launch security depended on knowing what to ask.
pubDate: 2026-12-27
category: Web & AI
tags:
  - ai
  - astro
  - cloudflare
  - technical-seo
  - web-development
draft: false
ogImage: ../../assets/notes/building-a-website-with-ai-og.png
ogImageAlt: Building a website with AI - Light Enamel and Dark Makrolon brand swatches with stack and Markdown for Agents summary
---

I wanted to try out Google Antigravity, and seeing how well it could build and launch a website felt like an interesting first project. A website needs content, so using it to help draft notes, including this post, was a natural next step. Antigravity made the build and visual design quick, though bigger decisions still fell to me. Launch basics like forcing HTTPS, turning off default preview URLs and adding email-security records also didn't come up until I asked.

## Outdated web advice

I scaffolded the site in [Astro 7](https://astro.build/) with modern vanilla CSS, using cascade layers, native nesting, logical properties and `light-dark()` colour tokens. I also installed Chrome's [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) skill locally for the agent to reference.

That skill caught my attention because of the problem it was built to solve. As the Chrome team explains in their [Modern Web Guidance in your AI workflow](https://www.youtube.com/watch?v=PsrHq5F_BAc) video:

> "AI models are trained on millions of legacy codebases, old tutorials, and outdated forum answers. And our evaluation data shows that these models, even the latest frontier models, often still reach for these outdated solutions."

The video cites a 20 to 30 percentage point lift in evaluation pass rates from a baseline of around 60%. At the time of writing, Chrome's newer [evaluation dashboard](https://googlechrome.github.io/modern-web-guidance-src/) shows pass rates rising from around 54% without the guidance to 92% with it.

I didn't run a comparison without it, but with current guidance in context Antigravity reached for modern CSS from the start.

## Decision speed

Working with an AI coding agent changes how quickly architectural decisions happen. Picking Astro took a few questions and a brief comparison. Without AI I'd have spent far longer comparing frameworks, knowing I'd be building the site by hand afterwards.

Astro turned out to be a good fit, though moving that fast made me pause. When implementation gets faster, the cost of being wrong feels lower as well. It's worth asking whether that cost is actually lower, or just priced differently. Changing a colour token or page layout is cheap. Choosing a framework, URL structure or hosting setup carries real switching costs, even if the first build was quick. That speed works well for easy-to-reverse choices, provided you slow down for the structural ones.

After the build, I added a check to my global Antigravity rules - the standing instructions loaded into every session across workspaces - based on Jeff Bezos's one-way and two-way door framing:

```markdown
## Pre-Commit Decision Check (One-Way vs. Two-Way Doors)

Before scaffolding a project or committing to a high-leverage choice - frameworks, libraries, hosting/DNS, data models, public URLs, repo visibility, or external dependencies - classify the decision first:

- **Two-way door (cheap to reverse):** State why it is reversible in one line, briefly name the main alternative, and proceed unless I ask to pause.
- **One-way door (costly or painful to reverse):** Pause before implementing. Present:
  1. **Recommendation & switching cost:** What makes this hard to undo later.
  2. **Steelman of the strongest alternative:** Make the strongest honest case *against* your recommendation and for the runner-up - including the exact scenario where the alternative is the better choice.
  3. **Decision request:** Ask me to confirm before scaffolding or changing files.
```

## Visual identity

Iterating the visual identity for the site was one of the most effective parts of the workflow. I started with a short brief built around Bauhaus-inspired restraint: clean typography, generous whitespace and no decorative clutter, with calm light and dark modes. From that, the agent generated twelve logo and typography concepts on HTML specimen sheets. Cutting those down to a shortlist of six and checking the final mark in a live browser was quick.

![HTML specimen sheet showing six shortlisted logo and typography concepts for paulbeer.uk in light and dark modes, including lockups, standalone marks and 16px favicons](../../assets/notes/visual-identity-shortlist.png)

*Shortlist HTML specimen sheet comparing six marks across light and dark modes, alongside standalone icons and 16px favicons.*

Concept 08 won out for its simplicity and because it worked cleanly across light and dark modes. The geometric shape marks (09 and 12) read more like a B than a PB. Concept 08's vertical bar also felt more versatile as a highlight than a horizontal underline (01) or a diagonal separator (11).

Once the palette and mark settled, I packaged the exact CSS tokens and SVG geometry into a reusable brand skill. It defines three application tiers: full brand styling for the main site, UI-only styling (menus and buttons) for interactive [lab demos](/lab/) and a print layout for documents. Giving an agent explicit tiers keeps it from applying an editorial blog aesthetic across a playable canvas game when I only want consistent menus and buttons around the outside.

## Search and AI agents

SEO runs into the same training-data problem as web development. Models absorb old tutorials, outdated answers, hearsay and bad advice from across the web. Their defaults also lean towards generic recommendations when the right approach depends on the site. Putting clear, current guidance into context lets me set the direction rather than leaving it to the model.

Because the whole build was AI-first, I used a small multi-agent research swarm to pull together current guidance. It drew from official docs (Google Search Central, Bing Webmaster Guidelines and Cloudflare) alongside empirical crawler studies such as Vercel and MERJ's [The Rise of the AI Crawler](https://vercel.com/blog/the-rise-of-the-ai-crawler). A separate verification pass then spot-checked the claims and sources.

That ruled out plenty of hype early, including using `llms.txt` as an AI search lever. [Ahrefs' 2026 study](https://ahrefs.com/blog/llms-txt-study/) found 97% of published `llms.txt` files received zero requests over a month, with coding agents making up the largest share of AI fetches. From there, I split the findings into two lists: things to build now and tests to run later. The split followed the same door logic. Additive changes like Markdown routes and [IndexNow](https://www.indexnow.org/) are cheap to reverse and don't risk crawl access. Bot-split `robots.txt` rules change what crawlers can fetch, so they're better decided once baseline data exists.

On the discovery side, I added a post-deploy IndexNow ping, and URLs showed up as submitted in Bing Webmaster Tools within a minute. That matters beyond traditional search, as Bing's index feeds AI search tools like Copilot too.

## Markdown for Agents

One feature I wanted to test is Cloudflare's [Markdown for Agents](https://blog.cloudflare.com/markdown-for-agents/) pattern, mainly to see whether bots and coding tools actually use it. Cloudflare offers edge HTML-to-Markdown conversion on paid plans, though because this site is already written in Markdown I didn't need that. Instead, Astro emits build-time `.md` companion files advertised via `<link rel="alternate" type="text/markdown">`.

A small Cloudflare Worker handles `Accept: text/markdown` requests and returns an estimated token count in an `x-markdown-tokens` header. Cloudflare dropped that header when it moved its paid conversion to a streaming engine, though it's easy to calculate on pre-built files. By default, [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) serves matching files from the edge without invoking a Worker. Setting `run_worker_first` to a route array in `wrangler.jsonc` lets the Worker intercept content routes such as `/notes/*`, while `!` exclusions keep direct `.md` requests on the static path.

Caching needs care so browsers aren't served Markdown by mistake. The Worker only returns Markdown when `Accept` explicitly prefers `text/markdown` (ignoring `*/*` wildcards) and appends `Vary: Accept` to both formats, so browser caches and downstream proxies key them separately.

| Route | Uncompressed HTML | Uncompressed Markdown | Payload reduction |
| :--- | ---: | ---: | ---: |
| Homepage (`/`) | 31.9 KB | 749 B (188 tokens) | ~97.6% |
| About (`/about/`) | 31.4 KB | 2.1 KB (522 tokens) | ~93.4% |
| Notes index (`/notes/`) | 31.2 KB | 922 B (231 tokens) | ~97.0% |
| Lab index (`/lab/`) | 30.8 KB | 693 B (174 tokens) | ~97.8% |
| Lab page (`/lab/biplanes/`) | 35.5 KB | 3.2 KB (807 tokens) | ~90.9% |
| Note page (`/notes/biplanes/`) | 40.5 KB | 7.6 KB (1,899 tokens) | ~81.2% |

I'll track negotiated `text/markdown` responses and direct `.md` requests by user-agent in Cloudflare's edge HTTP request logs. As a precaution, both the static `.md` files (via `_headers`) and the Worker's Markdown responses return an HTTP `Link` canonical header pointing to the HTML URL. I chose that over `X-Robots-Tag: noindex` so any signals to the `.md` versions consolidate on the HTML page. Once the site has been live for a few months, I'll have data on whether crawlers or coding tools use the Markdown routes and whether they cause any indexing issues.

## Launch checks

There's a Cloudflare plugin that lets Antigravity manage deployments directly, though I held off on connecting it. It'd been a while since I last used Cloudflare, so I deployed to Cloudflare Workers Static Assets manually to reacquaint myself with the platform. Launch setup on Cloudflare covered four main areas:

- **Workers config:** Turning off default workers.dev and preview hostnames (`workers_dev: false`, `preview_urls: false` in `wrangler.jsonc`) so duplicate copies aren't live alongside the main domain.
- **Domain routing:** Attaching the apex custom domain directly, then adding a proxied `www` placeholder record (`AAAA 100::`). That lets an edge redirect rule serve a single-hop 301 to the apex without an origin behind `www`.
- **Transport security:** Enabling Always Use HTTPS and HSTS at the edge.
- **Email anti-spoofing:** Adding defensive SPF (`v=spf1 -all`), DMARC (`p=reject`) and a wildcard DKIM record with an empty key (`v=DKIM1; p=`). Even with no email hosted on the domain, that makes it much harder to spoof for receivers that enforce DMARC.

Antigravity set trailing-slash handling and a real 404 page on its own and caught a missing `www` record in live checks. The security settings and preview URL lockdown only came up once I asked. When I did, it walked me through each one and verified the live responses.

Because web infrastructure and technical SEO are familiar ground for me, I knew what to look for. In an unfamiliar field, it's easy to miss things simply because you don't know what to ask.

In [The Overhang](https://www.oneusefulthing.org/p/the-overhang) - his essay on the gap between what current models can already do and what most people get out of them - Wharton professor Ethan Mollick makes a closely related point. He argues that human advantage comes down to deep knowledge, wide knowledge, taste and agency. As agents take on more multi-step work, I'd expect those qualities to decide whether you spot what the agent misses and push it further.

## Working habits I'm keeping

Building the site left me with two habits I'm using on new projects:

1. **Flagging one-way and two-way doors:** Running a quick reversibility check before major decisions, and getting the agent to make the case for the strongest alternative when something is hard to undo.
2. **Asking what's been missed:** Pausing to ask the agent directly whether anything hasn't been covered yet, particularly in unfamiliar territory.

Neither habit adds much overhead, and neither guarantees you'll catch every gap. They do force a pause at the points where an agent is most likely to guess on your behalf.

## After the first build

Building the site was straightforward, though it's still basic. Bigger issues are likely to show up as it grows and gets more complex.

I've mostly been using Claude, so this was my first proper run with Google Antigravity (running Gemini Neon). It was easy to get started with, and the research swarm worked well for the SEO groundwork. Antigravity's [Orchestrator](https://antigravity.google/docs/models/#orchestrator) - which pairs heavier reasoning models for planning with faster ones for execution - also looks like a good way to balance depth and efficiency. I'll need more time with Antigravity before drawing a firm conclusion, though.

With the site now live, I'll use it to publish [notes](/notes/) and [small experiments](/lab/) as I build them.
