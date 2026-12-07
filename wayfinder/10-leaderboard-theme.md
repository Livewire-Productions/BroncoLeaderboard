---
id: 10
title: Theme the Leaderboard with the approved design
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [3, 4]
---

## Question

Rebuild the bare live Leaderboard from [Build a bare Leaderboard page wired to live updates](09-leaderboard-skeleton.md) with the approved design and the pieces from [Pull reusable art layers out of the chosen design](03-art-layers.md). It must apply the decisions in [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md):
- the brown background, with a switch to white
- long names shrinking to fit (scrolling was dropped, with names capped at 10 characters)
- the 15 s glow on a new Entry
- every plank part a separate element that can be animated

## Resolution

[public/leaderboard.html](../public/leaderboard.html), styled by the shared [public/theme.css](../public/theme.css) and [public/stage.js](../public/stage.js).

### Structure
- **Planks:** 10, one per Position, built once from `art/layout.js`. A live update only rewrites the text on them.
- **Parts:** each plank (`.plank`, `data-position`) holds its own `.wood`, two `.nail`s, a `.star` with its `.number`, a `.name` and a `.time`. Each is a separate absolutely-placed element, so any of them can be animated later.
- **Ownership:** planks belong to Positions, not to Entries, matching how each grain belongs to a place in the design. Whether an Entry's plank should travel when it changes Position is left to the animation discussion.

### Behaviour
- **Background switch:** one line at the top of `theme.css` (`--background`) switches brown to white for both pages.
- **Long names:**
  - Text sits on the design's own baselines, worked out from the real font's metrics once it loads.
  - A long name shrinks to fit (`fitText` in `stage.js`). With names capped at 10 characters, the worst case is about 84 %, so nothing needs to scroll (user, 25 Nov).
- **Glow:** a new Entry's plank pulses with a three-layer cream halo, the names' colour brightened (`--glow` in `theme.css`). After 15 s, or when a newer ride takes the highlight, it fades out from wherever its pulse has got to instead of snapping off. History: warm gold was too faint against the parchment, and grey was rejected (user, 26 Nov).
- **Empty board:** shows all 10 planks with their stars and numbers, and no names.
- **Reconnecting:** a small ink "Reconnecting to the server…" note shows while the live connection is down.

### Star numbers (user, 26 Nov)
The star numbers are now Sancreek instead of the design's Rozanova HUM Bold, since the look has moved away from the company branding. The Leaderboard sets each number's baseline from Sancreek's own metrics. The Plinth's Placed star and the Staff badges centre their digits with a 0.03 em nudge, measured for Sancreek; Rozanova needed 0.115 em.

### Change to the artwork (user, 25 Nov)
The approved planks have small triangular notches cut into their dark bottom edges, and the user asked for them to go. The extraction tool now draws a strip of each plank's darkest brown along its bottom edge, behind the plank. That fills the notches and leaves the grain and the shaped ends as designed. Re-running the tool keeps the change.

### Fonts
They're in `public/fonts/`:
- Sancreek: OFL, committed with its licence.
- Rozanova HUM Regular, Bold and Black: copied from `RozanovaHUM/` and gitignored, so they have to be copied onto the event machine.

### Proof
A headless Edge run against a throwaway server, using the design's own sample data:
- **Match with the design:** a difference-blend comparison with the approved PNG is near-black everywhere. Planks, nails, stars, title and text all land on the design. Star numbers are centred and within a couple of pixels of the designer's hand-placing.
- **Long names:** after the 10-character cap, "WWWWWWWWWW" at #1 shrank to 49.0 px and "MMMMMMMMMM" at #2 to 48.6 px. Both fit without scrolling, and the newest carried the new-Entry mark.
- **Landscape (1920×1080):** the board is scaled to fit and centred, with parchment either side.

`npm test` still passes 13 tests. The glow mid-pulse wasn't caught in the screenshots, since a still frame can miss it.
