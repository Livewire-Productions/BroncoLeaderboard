---
id: 4
title: What should the Leaderboard and its Position cards look like?
labels: [wayfinder:prototype]
parent: map
status: closed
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

**The design team's answer (19 Nov):**
- Card structure: **Sheriff stars** (variant 5).
- Backgrounds: a new western direction replaces all 8. The new art is `LiveWire_CowboyChristmas_Leaderboard_V2-01` and `V2-02` in `DesignReference/`: aged parchment in dark-brown ink `#23160f`.
  - V2-01 draws its icons in brown ink.
  - V2-02 draws them in white chalk, and its art is slightly wider than 9:16.

### Round 2: Sheriff stars in the western scheme

The Position stars are now sheriff's badges with ball tips, matching the badge in the art. Positions 1–3 are gold, silver and bronze, and the "NEW" glow is warm gold.

- **Open locally:** `prototype/leaderboard-v2/index.html`. Switch with ←/→ or `?variant=1`…`4`.
- **Images:** `prototype/leaderboard-v2/renders/`
  - `variant-1.png`…`variant-4.png`
  - `all-variants.jpg`, all 4 side by side
- **The 4 variants:**

| # | Background | Colourway |
|---|---|---|
| 1 | V2-01 | Ink & brass: dark ink cards, cream names, gold times, brass stars |
| 2 | V2-01 | Parchment & ink: cream cards outlined in ink, ink stars |
| 3 | V2-02 | Ink & brass |
| 4 | V2-02 | Chalk & ink: dark ink cards with white chalk outlines, white stars |

### Round 3: Christmas touches and new card materials (on V2-01)

Requested: a few small Christmas elements, and rows that look like wood planks or square paper while staying distinct from the parchment. All three variants add a Santa hat on the #1 star and a holly sprig on the #1 card's corner.

| # | Cards |
|---|---|
| 5 | **Wood planks:** procedural grain (no image files), nail heads, branded-look text |
| 6 | **Worn snowy planks:** every plank has its own tilt, nudge, length and thickness; chipped corners, ends sawn off-square, V-notches and square bites from the bottom edge, a knot in the grain, and snow covering only part of each plank |
| 7 | **Worn pinned paper:** every note has its own tilt, nudge and length; torn jagged edges with random deeper tears, a folded-over right corner on about 60% of notes, a coffee-ring stain on about half (kept clear of the time), and the tack in a different place each time; times in Christmas red |

The wear in 6 and 7 is random per row but seeded, so it looks the same on every load. In the real page it could be seeded from each Entry's id, so an Entry keeps its look as it moves up and down the board.

They're in the same prototype (`?variant=5`…`7`). Images: `renders/variant-5.png`…`variant-7.png` and `renders/christmas-variants.jpg`, all three side by side.

### Approved (25 Nov)

The design team's approved artwork is `DesignReference/SVGs/LiveWire_CowboyChristmas_Leaderboard_V2-01_approved.svg` and `V2-02_approved.svg`, with PNGs in `JPEGs/`. The two differ only in the background drawings: V2-01's are in brown ink, V2-02's in white chalk.

- **No Christmas additions:** no hats, holly or snow. The background drawings stay as they are.
- **Planks:** flat, illustrated wood. Each of the 10 has its own grain, drawn as vector art in the SVG, with two grey nails at the right end. They are straight and clean, with no tilt and no notches.
  - Plank colours: `#8f5d39`, `#694326`, `#4a2c17`.
- **Sheriff stars:**
  - Positions 1–3 are white stars outlined in black. Their numbers are gold `#d7a844`, silver `#a7aeb4` and bronze `#a56736`.
  - Positions 4–10 are black stars with white numbers.
- **Type:**
  - Names: Rozanova HUM Black, colour `#f7e7d7`, 58 px on the top 3 and 43 px on the rest.
  - Times: Rozanova HUM Black, colour `#fbce83`, same sizes as the names.
  - Positions: Rozanova HUM **Bold**, 71 px on the top 3 and 57 px on the rest.
  - Title: Sancreek, 95 px.
  - "LEADERBOARD": Rozanova HUM Regular.
- **Layout:** the SVG keeps all text live, so every coordinate can be read straight from the file.

**Checked against real data** (measured in Edge with the real font):
- On planks 4–10, every 12-character name fits, and times up to 123.45 s fit.
- On the top 3, there are 454 px for the name. "HOWDY HANNAH" needs 482 px and "WWWWWWWWWWWW" needs 644 px, so either would run into the time. A time of 100 s or more reaches the nails.

## Resolution

The look is the approved design above, and the user settled the open points on 25 Nov:
- **Background:** V2-01 (brown ink) is the default. One switch line changes it to V2-02 (white chalk), so the user can compare them now and then.
- **Long names:** names are capped at 10 characters and shrink to fit their plank. The user dropped the scrolling (25 Nov). The widest possible 10-character names shrink to about 84 % at worst (measured: "WWWWWWWWWW" 49.0 px, "MMMMMMMMMM" 48.6 px on a 58 px plank), so they stay legible from across the room. The first plan was a 12-character cap, an 80 % floor, then scrolling.
- **A new Entry:** its plank glows for 15 s, then fades out. Gold barely showed against the parchment, and the user rejected grey (26 Nov). It's now the names' cream, brightened: picked from amber, lantern, ember and cream by comparing them at peak brightness.
- **Built for animation:** every plank must be its own element that can be moved. So must every part of a plank (wood, each nail, star, number, name, time), so each can be animated on its own. Animations themselves come later and are planned with the user.

Fonts are already settled in [Which fonts can we bundle for offline use?](01-fonts.md): Rozanova HUM Black for names, times and titles, and DM Sans Regular for everything else.
