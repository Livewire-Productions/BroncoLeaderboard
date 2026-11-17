---
id: 3
title: Pull reusable art layers out of the chosen design
labels: [wayfinder:task]
parent: map
status: open
assignee:
blocked_by: [4]
---

## Question

The pages must adapt to any screen shape, so the design picked in [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md) needs splitting into parts a page can rebuild at any aspect ratio. The source is that design's file in `DesignReference/SVGs/`; only the chosen one needs splitting. The parts that apply include:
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
