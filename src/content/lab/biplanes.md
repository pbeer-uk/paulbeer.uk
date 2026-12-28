---
title: Biplanes
description: An Amiga-inspired 2D dogfighting game for desktop browsers, with nine planes across three eras, four arenas, four AI tiers and local two-player.
status: active
pubDate: 2026-12-27
stack:
  - Vanilla JavaScript
  - HTML5 Canvas
  - Web Audio API
tags:
  - ai
  - game-dev
  - canvas
  - web-development
demoUrl: https://paulbeer.uk/lab/biplanes/play/
applicationCategory: GameApplication
featured: true
order: 1
draft: false
ogImage: ../../assets/lab/biplanes-og.png
ogImageAlt: Two biplanes dogfighting over Green Valley in the Biplanes browser game
---

Biplanes started as a test to see how well an AI coding agent could recreate [Biplane Duel](https://www.lemonamiga.com/game/biplane-duel), an Amiga game I played as a child. It kept growing from there with ideas from my son.

It's plain JavaScript on an HTML5 Canvas, with sound synthesised in the browser. The flight physics, terrain, AI and combat logic are kept separate from rendering and browser controls. That lets the same code run both in the live game and in headless AI-vs-AI tournaments (2,000 games per plane pairing) to balance planes and pilot perks.

![A Sopwith Camel and a Fokker Dr.I dogfighting over Green Valley in Biplanes, with the central red barn and runways below and the score HUD along the top](../../assets/lab/biplanes-gameplay.png)

## How to play

Biplanes has three modes: solo training against drifting hot-air balloons, matches against four AI tiers (Beginner, Cadet, Ace and Baron), and local two-player.

There are nine planes, three per era: WWI (Sopwith Camel, Fokker Dr.I, SPAD XIII), WWII (Spitfire Mk IX, P-51 Mustang, P-47 Thunderbolt) and Jet Age (F-86 Sabre, MiG-21, F-4 Phantom). A Mixed Eras option puts them all in the same sky.

Matches play across four arenas: Green Valley, Aircraft Carriers, Red Canyon and Alpine Night. Optional weather adds wind, storms or fog. Supply drops like the Repair Wrench and Spread Cannon appear mid-match, and four pilot perks change how your plane handles, shoots or recovers.

When shot down, your pilot ejects into steerable free-fall, and pressing fire opens the parachute. Land on your runway and you scramble straight into a new plane. Drop onto an opponent's wing and you hijack it mid-air, as long as you miss the propeller.

## Controls

Biplanes is built for desktop browsers with a keyboard or gamepads.

| Action | Player 1 | Player 2 | Gamepad |
| :--- | :--- | :--- | :--- |
| Steer and loop | A / D (or Left / Right in solo) | Left / Right | Left stick or D-pad (left / right) |
| Throttle and brake | W / S (or Up / Down in solo) | Up / Down | RT / LT (R2 / L2), or left stick / D-pad (up / down) |
| Fire / parachute | Space or F | Enter or Slash (/) | A or X (Xbox), Cross or Square (PlayStation), or RB (R1) |

During a match, P or Esc pauses (Start / Options on gamepad), M mutes audio and R restarts.

There aren't any touch controls yet, so phones and tablets aren't a good fit, and two-player matches are local-only rather than networked.

## Related notes

- [A browser remake of Biplane Duel](/notes/biplanes/) - the one-line prompt behind the first build, expanding the game and automating the plane balancing.
