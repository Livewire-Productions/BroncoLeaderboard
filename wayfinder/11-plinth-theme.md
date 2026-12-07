---
id: 11
title: Theme the Plinth with the approved style
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [5, 8, 10]
---

## Question

Apply the round 2 design from [How should the Plinth look and flow?](05-plinth-look-and-flow.md) to the working Plinth from [Build the working Plinth flow, unstyled](08-plinth-skeleton.md), keeping its tested flow.

## Resolution

[public/plinth.html](../public/plinth.html) is now the mock-up made live. It's built on the same 1080×1920 artboard and pieces as the Leaderboard (`theme.css`, `stage.js`, `art/`). The flow is still `plinth-machine.js`, unchanged apart from the item below.

### Screens
- **Ready:** the ink hint above a white-star START.
- **Riding:** a live clock on a plank above a black-star STOP, then CANCEL RIDE.
- **Badge details (user, 26 Nov):** START and STOP carry the bars and small stars of the sheriff's badge drawn in the background: three small stars arched over a round-ended bar, the word, a matching bar, and three more stars arched below. They're ink on the white START star and white on the black STOP star. They're drawn in the star art's own units, so they stay locked to it at any size.<br>Then spread out to fill the badge (user, 26 Nov): the bars are wider and further from the word, and the bigger stars reach up and down into the star's arms. The word is now **Rye**, the Western wood-type face of a sheriff's badge, at 104 px, centred with a 0.02 em nudge measured for its capitals.
- **One star position:** START and STOP share a size and position, 760 px wide at y=500, so the star doesn't jump when a ride starts and STOP lands exactly where START was tapped (user, 25 Nov). This was measured in Edge: both have the box [160, 500, 760, 857].
- **Naming:**
  - The name sits on a long plank with a caret and a count, and shrinks to fit (`fitText`, now shared with the Leaderboard in `stage.js`).
  - Keyboard keys are plank-offcut buttons.
  - SAVE is greyed out while the name is blank.
  - A rejected name shows its error in ink under the name.
- **Saving:** ink "SAVING…", plus a retry line while the server can't be reached.
- **Placed:** "YOU PLACED", then the Position in a star (white with a medal-coloured number for 1–3, black otherwise), the rider's plank, "OUT OF N RIDES", and NEXT RIDER.

### Behaviour
- Buttons nudge down when pressed, since touch has no hover.
- START, STOP and the keys fire on touch-down, as before.

### Supporting changes
- **Ride total:** `POST /api/entries` now also returns `total`, which `plinth-machine.js` passes to the Placed screen. The tests cover it.
- **Title rules:** the short rules beside the title are no longer baked into the backgrounds. The extraction tool records them in `layout.js`, and both pages draw them with the live title (`titleRules` in `stage.js`).
- **Scrolling:** `theme.css` no longer stops pages scrolling; that rule moved to `kiosk.css`, so the Staff page can scroll.

### Proof
- `npm test` passes 13 tests.
- A headless Edge run against a throwaway server, using simulated taps, went through START, STOP, typing, a long name, SAVE, Placed, NEXT RIDER and a second Ride. SAVE was disabled while the name was blank, a 12-W name shrank to fit, and Placed showed "6 | HOWDY HANNAH | OUT OF 6 RIDES".

### Not yet tested
- real touch on the target screen
- a landscape tablet: the artboard scales to fit, so on a 1180×820 landscape tablet the keys would be about 37 px wide, too small to tap comfortably
