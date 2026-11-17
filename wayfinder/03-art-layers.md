---
id: 3
title: Pull reusable art layers out of the 8 designs
labels: [wayfinder:task]
parent: map
status: open
assignee:
blocked_by: []
---

## Question

The pages must adapt to any screen shape, so the 8 flat 9:16 designs in `DesignReference/SVGs/` need splitting into parts a page can rebuild at any aspect ratio:
- tileable icon pattern(s) (the `Grid_Repeat` layers)
- paisley border and corner pieces
- the chevron
- grain and scratch textures
- background colours and gradients
- the LIVEWIRE logo
- the "BUCKIN' BRONCO / LEADERBOARD" title lockup

Export the parts as optimised web assets into `assets/`. Use SVG where it stays small and WebP/PNG for textures.

Write a short index giving each of the 8 designs as a recipe of those parts.

This is done when every design can be described as a recipe and no asset is unreasonably heavy for a page. The SVGs are 3–47 MB each.
