---
id: 4
title: What should the Leaderboard and its Position cards look like?
labels: [wayfinder:prototype]
parent: map
status: open
assignee: Max
blocked_by: []
---

## Question

Decide by reacting to a rough page filled with fake Entries:
- Which of the 8 background designs to use.
- How a Position card looks: its Position, name and time, with the top 3 larger.
- How a newly saved Entry announces itself.


## Progress

The prototype is ready for the design team: one example Leaderboard per reference design, each with its own Position card structure and fake Entries. The 4th Position shows the "NEW" highlight.

- **Open locally:** `prototype/leaderboard/index.html`. Switch designs with ←/→ or `?variant=1`…`8`.
- **Images:** `prototype/leaderboard/renders/`
  - `design-1.png`…`design-8.png` at 1080×1920
  - `all-designs.jpg`, all 8 side by side
- **Branch:** `prototype/leaderboard-look`, commit `6184a14` (throwaway, never merged).
- **The 8 variants:**
  1. Stitched tags
  2. Dotted ledger
  3. Podium + list
  4. Scoreboard panel
  5. Sheriff stars
  6. Paper tags
  7. Champion spotlight
  8. Chevron tabs

**Waiting on:** the design team's pick. Mixing is fine, e.g. "background 4 with the cards from 5". This resolves when they choose.

Fonts are already settled in [Which fonts can we bundle for offline use?](01-fonts.md): Rozanova HUM Black for names, times and titles, and DM Sans Regular for everything else.
