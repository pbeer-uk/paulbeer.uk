---
title: "Building paulbeer.uk with AI"
description: "Build notes from creating paulbeer.uk with Google Antigravity, Astro and Cloudflare Workers - decision speed, visual identity, search setup and launch checks."
pubDate: 2026-12-09
category: "Web & AI"
tags:
  - ai
  - astro
  - cloudflare
  - technical-seo
  - web-development
draft: false
---

I wanted to try out Google Antigravity, and seeing how well it could build and launch a website felt like an interesting first project. A website needs content, so using it to help draft my working notes, including this post, was a natural next step. Antigravity made the build and visual design quick, though bigger decisions still needed me to step in. It also needed steering in two opposite directions: prompting it on launch basics it missed (like DNS and email-security records), and stopping it from building things we'd agreed to leave for later. These are my notes from the build.

## Outdated web advice

I scaffolded the site in [Astro 7](https://astro.build/) with modern vanilla CSS, using cascade layers, native nesting, logical properties and `light-dark()` colour tokens. I also installed Chrome's [modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) skill locally for the agent to reference.

That skill caught my attention because of the problem it was built to solve. As the team explains in their [Modern Web Guidance video](https://www.youtube.com/watch?v=PsrHq5F_BAc): "AI models are trained on millions of legacy codebases, old tutorials, and outdated forum answers. And our evaluation data shows that these models, even the latest frontier models, often still reach for these outdated solutions." The video cites a 20 to 30 percentage point lift from a baseline of around 60%; at the time of writing, Chrome's newer [evaluation dashboard](https://googlechrome.github.io/modern-web-guidance-src/) shows pass rates rising from around 54% to 92%.

Putting up-to-date documentation into Antigravity's context meant it wrote modern CSS from the start instead of falling back on older patterns. The same training-data problem affects fast-moving fields like SEO, which shaped how I handled the site's search setup too.

## Decision speed

Working with an AI coding agent changes how quickly architectural decisions happen. Picking Astro took a few quick questions and a short comparison. Without AI I'd have spent far longer comparing frameworks, knowing I'd be building the site by hand afterwards.

Astro turned out to be a good fit, though moving that fast made me pause. When implementation gets faster, the cost of being wrong feels lower as well. It's worth asking whether that cost is actually lower, or just priced differently. Changing a colour token or page layout is cheap. Choosing a framework, URL structure or hosting setup carries real switching costs, even if the first build only took ten minutes. Moving quickly works well for easy-to-reverse choices, provided you slow down for the structural ones.

After the build, I added a check to my workspace rules - the standing instructions loaded into every session - based on Jeff Bezos's one-way and two-way door framing:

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

Iterating the visual identity for the site was one of the most effective parts of the workflow. I started with a short brief built around Bauhaus-inspired restraint: clean typography, generous whitespace, zero decorative clutter and calm light and dark modes. From that, the agent generated twelve logo and typography concepts on HTML specimen sheets. Cutting those down to a shortlist of six and checking the final mark across light and dark modes in a live browser was fast and concrete.

![HTML specimen sheet showing six shortlisted logo and typography concepts for paulbeer.uk in light and dark modes, including lockups, standalone marks and 16px favicons](../../assets/notes/visual-identity-shortlist.png)

*Round 2 HTML specimen sheet comparing six shortlisted marks across light and dark modes, alongside standalone icons and 16px favicons.*

Concept 08 won out for its simplicity and because it worked cleanly across light and dark modes. The geometric shape marks (09 and 12) read more like a B than a PB. 08's vertical bar also felt more versatile as a highlight than a horizontal underline (01) or a diagonal separator (11).

Once the palette and mark settled, I packaged the exact CSS tokens and SVG geometry into a reusable brand skill. It defines three explicit application tiers: full brand styling for the main site, chrome-only styling for interactive [lab demos](/lab/) and a print layout for documents. Giving an agent explicit tiers stops it from applying an editorial blog aesthetic across a playable canvas game when I only want consistent menus and buttons around the outside.

## Search and AI agents

Training data creates a similar problem in SEO. Models absorb old tutorials, outdated answers, hearsay and bad advice from across the web. SEO isn't one-size-fits-all either: local, international and ecommerce sites need different approaches, and black-hat and white-hat tactics carry very different risks. Putting clear, current guidance into context lets me decide the approach Antigravity takes rather than leaving it to model defaults.

Because the whole build was AI-first, I used a small multi-agent research swarm to pull together current guidance. It drew from official docs (Google Search Central, Bing Webmaster Guidelines and Cloudflare) alongside empirical crawler studies such as Vercel and MERJ's [The Rise of the AI Crawler](https://vercel.com/blog/the-rise-of-the-ai-crawler). A separate verification pass then spot-checked the claims and sources.

That ruled out plenty of hype early - including treating `llms.txt` as an AI search lever, which [Ahrefs' study](https://ahrefs.com/blog/llms-txt-study/) found received zero requests over a month on 97% of sites with a valid file. From there, we split the findings into two lists: things to build now, and tests to run later. The split followed the same door logic. Additive changes like Markdown routes and IndexNow are cheap to reverse and don't risk crawl access. Bot-split `robots.txt` rules change what crawlers can fetch, so they're better decided once baseline data exists.

Even with that written split, a useful snag came up. After we'd agreed to leave `robots.txt` bot-split rules on the test-later list, the agent still recommended implementing them straight away. Keeping it to the agreed scope still needed me to step in.

On the discovery side, I added a post-deploy [IndexNow](https://www.indexnow.org/) ping so Bing picks up new and updated pages quickly - useful beyond traditional search, as Bing's index feeds AI search tools like Copilot too.

### Markdown for Agents

One feature I wanted to test is Cloudflare's [Markdown for Agents](https://blog.cloudflare.com/markdown-for-agents/) pattern, mainly to see whether bots and coding tools actually use it. Cloudflare offers edge HTML-to-Markdown conversion on paid plans, though because this site is already written in Markdown we didn't need that. Instead, Astro emits build-time `.md` companion files advertised via `<link rel="alternate" type="text/markdown">`. A roughly 1.3 KB gzipped Cloudflare Worker handles `Accept: text/markdown` requests and returns an estimated token count in an `x-markdown-tokens` header. Cloudflare dropped that header when it moved its paid conversion to a streaming engine, though with small static files the estimate is trivial to calculate in the Worker and still helps agents budget context.

By default, Cloudflare Workers Static Assets serves static files straight from the edge. Adding `run_worker_first` rules in `wrangler.jsonc` scopes the Worker strictly to content routes, with `!` exclusions for direct `.md` files. Only HTML content routes hit the Worker; direct `.md` files, CSS, fonts and images bypass it completely.

Caching needs care so browsers aren't served Markdown by mistake. The Worker parses explicit `Accept` quality values (ignoring `*/*` wildcards) and appends `Vary: Accept` to both HTML and Markdown responses, so browser caches and downstream proxies key the two formats separately. On the Markdown output, it also sets `Cache-Control: public, max-age=0, must-revalidate` to keep responses fresh.

*[TODO: replace with uncompressed live full-site page sizes, token counts on both rows, and verified reduction percentages before publishing]*

| Route | Uncompressed HTML | Uncompressed Markdown | Payload reduction |
| :--- | ---: | ---: | ---: |
| Homepage (`/`) | 28.3 KB | 405 B (102 tokens) | ~98.6% |
| Note page (`/notes/...`) | 36.1 KB | 2.3 KB (TBD tokens) | ~93.6% |

Once the full site has been live for a few months, I'll track `Accept: text/markdown` and `.md` requests by user-agent in Cloudflare's Worker logs and analytics. That should show whether crawlers or coding tools actually use them, and I'll write up what the logs show.

## Launch checks

There's a Cloudflare plugin that lets Antigravity manage deployments directly, though I held off on connecting it. It'd been a while since I last used Cloudflare, so I deployed to [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) manually to reacquaint myself with the platform. Launch setup covered five main areas:

- **Domain routing:** Apex domain setup and a single-hop 301 redirect from `www`.
- **Transport security:** Always Use HTTPS and HSTS enabled at the edge.
- **Email anti-spoofing:** Defensive SPF (`v=spf1 -all`), DMARC (`p=reject`) and empty DKIM DNS records to make the domain much harder to spoof for receivers that enforce DMARC, even without email hosted on it.
- **Structured data:** Schema.org JSON-LD connecting the site and author entities.
- **Search verification:** Google Search Console property verification.

The agent handled those infrastructure and verification checks cleanly once I asked, yet it rarely volunteered them on its own. Because web infrastructure and technical SEO are familiar ground for me, I knew what to look for. In an unfamiliar domain, it would be easy to miss things because you don't know what to ask. For future builds, I now run a deliberate pre-launch pass asking the agent what security, DNS or operational basics haven't been covered yet.

In [The Overhang](https://www.oneusefulthing.org/p/the-overhang) - his essay on the gap between what current models can already do and what most people get out of them - Wharton professor Ethan Mollick makes a closely related point. He argues that human advantage comes down to deep knowledge, wide knowledge, taste and agency. As AI shifts from simple chat into multi-step agents, those qualities determine whether you spot what the agent misses and push it further.

## Working habits I'm keeping

Building the site left me with three habits I'm using on future projects:

1. **Flagging one-way and two-way doors:** Running a quick reversibility check before major decisions, and getting the agent to make the case for the strongest alternative when something is hard to undo.
2. **Running a pre-launch gap check:** Asking directly what operational, security or domain-specific basics are still missing, particularly in unfamiliar territory.
3. **Keeping agents to agreed scope:** Checking that items marked for later stay out of the current build unless I ask for them.

None of these habits add much overhead, and none guarantee you'll catch every gap. They do force a pause at the points where an agent is most likely to guess on your behalf.

## After the first build

Overall, building paulbeer.uk was straightforward, though the site is still basic. Bigger issues are much more likely to come to light as it grows and gets more complex.

I'm a Claude user at work, so this was my first proper run with Google Antigravity (mostly using Gemini 4 Neon). It was easy to get started with and I haven't noticed any missing features yet. Swarms look powerful, and Antigravity's [Orchestrator](https://antigravity.google/blog/gemini-4-hydrogen-in-google-antigravity/) - which pairs heavier reasoning models for planning with faster ones for execution - feels like a good way to balance power and efficiency. I'll need more time with it before drawing a firm conclusion, though. With paulbeer.uk now live, I'll use it to publish working notes and [small experiments](/lab/) as I build them.
