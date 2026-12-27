---
title: A browser remake of Biplane Duel
description: A one-line prompt built a playable Biplane Duel remake. My son wanted more planes, which meant balancing nine aircraft across thousands of AI dogfights.
pubDate: 2026-12-27
category: Web & AI
tags:
  - ai
  - game-dev
  - canvas
  - web-development
draft: false
ogImage: ../../assets/lab/biplanes-og.png
ogImageAlt: Two biplanes dogfighting over Green Valley in the Biplanes browser game
---

Recreating [Biplane Duel](https://www.lemonamiga.com/game/biplane-duel), an Amiga dogfighting game I played as a child, seemed like a fun project. I expected an AI coding agent would need plenty of detail upfront and a lot of tweaking - so getting a playable remake straight away surprised me.

## A one-prompt remake

Biplanes started with a single line: "I want to build a simple browser based game called biplanes - can we get started?" I thought that would start a planning conversation. Instead, the agent built a playable dogfighting game. It even put the central barn between the two runways from the Amiga original.

The agent wrote Biplanes in plain HTML, CSS and vanilla JavaScript, with HTML5 Canvas for rendering and the Web Audio API for synthesised sound effects. I wanted to keep the setup free of external libraries as the project grew so it could sit directly on this site as a static playable demo.

![A Sopwith Camel and a Fokker Dr.I dogfighting over Green Valley in Biplanes, with the central red barn and runways below and the score HUD along the top](../../assets/lab/biplanes-gameplay.png)

*Screenshot from the later expanded build, showing WWI aircraft over Green Valley.*

## Why the prompt worked

A vague prompt worked on Biplanes probably because classic 2D dogfighting - stall physics, tight loops, runways and simple pacing - is well covered in the model's training data. The agent filled in the blanks and matched how I remembered the Amiga original, though it didn't feel very "me".

Wharton Generative AI Labs documented a similar shift in [*Pre-Obsoleted Report 1: Lessons from Six Months of Building Games with AI*](https://gail.wharton.upenn.edu/research-and-insights/pre-obsoleted-report-1/) (December 2026). Over those six months, newer models made much of their custom scaffolding unnecessary - though deciding what to build and judging what's fun stayed hard to automate.

Because it was based on an existing game, Biplanes was already fun - and keeping the remake simple gave me a solid base to expand on.

## Expanding the game

The initial remake of Biplanes worked from the start, so adding features was quick enough that scope could easily have got out of hand. To keep some discipline, I ranked ideas in a `TODO.md` across four tiers by desirability and feasibility.

Every addition stayed within the static browser setup. In the first wave, I added arcade touches such as steerable parachuting pilots (who can hijack an opponent's plane mid-air) and dynamic weather. I left online multiplayer in the lowest-priority tier. Networked rooms would need a signalling or relay server and lag compensation, which don't fit a simple static build. The full list of arenas, modes and controls is on [the Biplanes lab page](/lab/biplanes/).

Then my son tried playing it. He enjoyed it and asked for different eras and aircraft, taking the project well past a straight remake. That second wave brought in nine planes across three eras (WWI, WWII and the Jet Age), plus a Mixed Eras mode. It also added four pilot perks, a solo training mode and a Beginner AI option.

## Balancing the planes

Balancing Biplanes' nine planes and four pilot perks by hand wasn't practical. Instead, I asked the agent to help automate it by pitting AI pilots against each other across thousands of simulated dogfights with no graphics.

To run without a browser, the combat logic had to live apart from the rendering code. I pulled it into a DOM-free `src/combat.js` file so `scripts/balance.js` could share the exact same hit detection and damage maths as the live game. At the same time, I split the game and rendering files (54 KB and 38 KB) into smaller modules, making them easier for an agent to work on. Keeping the test script out of the shipped page left the live game lean, and skipping rendering let it run thousands of games in a few seconds.

Logging stats after each pass exposed problems immediately. In the baseline run, Jet Age AI pilots got stuck in head-on loops, with around 17 mid-air collisions per game. Twin-gun planes won 96% to 100% of decided rounds because their parallel bullet streams made head-on passes far more likely to hit. Adding head-on break-off behaviour and tuning brought each plane's average win rate within its era to between 45% and 56%.

## Misleading results

A closer look at the Biplanes balance logs showed the numbers were misleading. Those tidy era averages sat on top of rock-paper-scissors counters where the favoured plane won 60% to 71%, letting players counter-pick for an edge. Fire-rate caps on the top two AI tiers were also hiding real gun speeds, with Ace throttling seven of the nine planes and Baron throttling five. Quirks in the test harness even left identical planes split 43% to 57% over 400 games - the equivalent of a failed A/A test.

Lifting those caps and rebuilding the harness across eight CPU cores changed the standings completely, pushing some matchups to 8% against 92%. The parallel runner finished 20,000 games in under two seconds. Interim tuning brought all nine within-era matchups into 44.7% to 55.3% on an unseen holdout seed. A separate pass pulled the four pilot perks into 46.2% to 53.8% on another.

Here's how the four passes played out:

| Pass | Head-to-head win rate | Mirror check (Sopwith Camel) | What the logs showed |
| :--- | ---: | ---: | :--- |
| 1. Baseline | 0% to 100% | 50.1% / 49.9% | Head-on loops (17 mid-air collisions per game in two Jet Age pairs); twin guns dominated |
| 2. Early tuning (round 4) | 29.1% to 70.9% | 43.4% / 56.6% | Era averages looked even (45% to 56%), despite 60% to 71% counters and harness skew |
| 3. AI caps & harness fixed | 8.4% to 91.6% | 50.0% / 50.0% | Lifting Ace (0.18s) and Baron (0.145s) fire caps exposed real gun speeds and true imbalance |
| 4. Re-tuned (unseen seed) | 44.7% to 55.3% | 50.0% / 50.0% | All nine within-era matchups balanced; mid-air collisions below 10% |

Pass 1's mirror looked even only because most fights ended in two-second runway jousts; longer dogfights in pass 2 exposed the harness skew. Passes 3 and 4 ran mirrored paired games with alternating tick order, making 50.0% / 50.0% exact by design. Across passes, plane matchups grew from 1,000 to 2,000 games per pair, and the Sopwith Camel mirror check grew from 400 to 2,000.

![Dot plot of the nine within-era Biplanes matchups across balancing passes 2 to 4: win rates start at 29.1% to 70.9%, widen to 8.4% to 91.6% once the AI fire caps are lifted, then tighten to 44.7% to 55.3%](../../assets/notes/biplanes-balance-convergence.svg)

*Win rates across the nine within-era matchups from pass 2 to pass 4, excluding the stalemate-heavy baseline.*

## Take a test flight

Biplanes is live if you'd like to try it, with a few limits worth knowing. It's built for desktop browsers with keyboard or gamepad controls, there's no touch support for phones or tablets yet, and two-player matches stay local rather than online. You can [play Biplanes in the lab](/lab/biplanes/play/).
