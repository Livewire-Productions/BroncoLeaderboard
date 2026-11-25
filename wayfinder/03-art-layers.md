---
id: 3
title: Pull reusable art layers out of the chosen design
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [4]
---

## Question

The pages must adapt to any screen shape, so the design picked in [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md) needs splitting into parts a page can rebuild at any aspect ratio. The source is the approved file, `DesignReference/SVGs/LiveWire_CowboyChristmas_Leaderboard_V2-0?_approved.svg`. Its planks and stars are vector art, and all its text is live. Removing the `<text>` elements leaves clean art. The parts that apply include:
- tileable icon pattern(s) (the `Grid_Repeat` layers)
- paisley border and corner pieces
- the chevron
- grain and scratch textures
- background colours and gradients
- the LIVEWIRE logo
- the "BUCKIN' BRONCO / LEADERBOARD" title lockup

The title lockup can stay live text, because all its fonts get bundled. See [Which fonts can we bundle for offline use?](01-fonts.md).

Export the parts as optimised web assets into `assets/`. Use SVG where it stays small and WebP/PNG for textures.

Then decide how the Leaderboard reflows from a portrait TV to a landscape one using those parts.

This is done when the chosen design rebuilds from its parts at both 9:16 and 16:9 and no asset is unreasonably heavy for a page. The SVGs are 3–47 MB each.

## Resolution

[tools/extract-art.mjs](../tools/extract-art.mjs) (`node tools/extract-art.mjs`) drives headless Edge over the DevTools protocol, without adding any dependency. It loads each approved SVG and writes the results to `public/art/`.

**What it writes:**
- `background-brown.jpg` and `background-white.jpg`: the parchment and drawings of V2-01 and V2-02, with every plank, star, nail and text removed. They're rendered at 2160×3840 for 4K screens, about 1.7 MB each.
- `plank-1.svg`…`plank-10.svg`: each plank's own wood and grain, about 4.6 KB each. They stretch to fill any box (`preserveAspectRatio="none"`).
- `star-white.svg` and `star-black.svg`.
- `layout.js`: for each Position, the plank's box on the 1080×1920 artboard. Nails, star, name and time are given relative to their plank, so a plank and its parts move as a unit. It also holds the title's text positions.

**How it finds the pieces:** each design row is a group of [plank, star, nail, nail]. The tool refuses to run unless it finds exactly 10 of them. It also refuses if the white design's planks have moved, because both backgrounds share one set of planks. Re-run it whenever the design team updates the files.

**Reflow:** the Leaderboard stays the designers' 1080×1920 artboard, scaled to fit the screen, with any space around it filled in parchment colour. Nothing gets cropped. A separate landscape layout isn't built; the approved design is portrait only.
