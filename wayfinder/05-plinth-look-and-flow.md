---
id: 5
title: How should the Plinth look and flow?
labels: [wayfinder:prototype]
parent: map
status: closed
assignee: Max
blocked_by: [4]
---

## Question

The working flow already exists, unstyled: see [Build the working Plinth flow, unstyled](08-plinth-skeleton.md). This prototype restyles its screens and may still change the flow.

Decide the screens a Timekeeper and Rider walk through:

1. **Ready**
2. **Riding**, with a big STOP and a small Cancel
3. **Name entry**, on the themed keyboard
4. **"You placed #N"**
5. Back to **Ready**

Settle these by reacting to a rough clickable page:
- How these screens look in the same art language as the Leaderboard and its Position cards.
- Button sizes for someone tapping in a hurry.
- How an accidental double tap is kept from starting and instantly stopping a Ride.
- How the layout holds on both a tablet and a portrait screen.

## Progress

Started on request ahead of the Leaderboard pick: its direction is already set (sheriff stars on the V2 parchment art). The double-tap guard is already settled in [Build the working Plinth flow, unstyled](08-plinth-skeleton.md).

### Round 1 mock-ups

These are static mock-ups of Ready, Riding, Naming and Placed on V2-01, with sheriff-star START and STOP buttons. Nothing on them is wired up.

- **Open locally:** `prototype/plinth-v2/index.html`. Switch with ←/→, or with `?v=a|b&s=ready|riding|naming|placed`.
- **Images:**
  - `prototype/plinth-v2/renders/plinth-mockups.jpg` has both directions, all screens.
  - `renders/<a|b>-<screen>.png` has each screen at 1080×1920.
- **The two directions:**

| | A · Wood & brass | B · Paper & ink |
|---|---|---|
| START | Gold sheriff star wearing a Santa hat | Ink-stamped star on a pinned, torn notice, with holly |
| STOP | Red-enamel star | Red rubber-stamp star |
| Clock, name, Placed card | Worn, snowy planks | Torn, pinned paper notes |
| Keyboard | Little wood blocks | Paper tiles |
| SAVE | Brass plaque | Red paper tag |

Both directions use the same Position card style as Leaderboard variants 6 and 7.

**Title handling:** the art's title lockup was removed from the V2-01 SVG and laid back on as live text at the art's own coordinates. Sancreek comes from `googlefonts/sancreek` (OFL); the subtitle is Rozanova HUM Regular. The subtitle reads "RIDE TIMER" instead of "LEADERBOARD".

**Placed screen:** it also shows "OUT OF N RIDES", using the board's existing `total`.

**Superseded (25 Nov):** the approved Leaderboard drops every Christmas addition and the worn planks and paper. The next round of Plinth mock-ups should use its style instead: flat illustrated wood planks, black-and-white sheriff stars, and Rozanova HUM, all in the parchment art. See [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md).

### Round 2 mock-ups: the approved style (25 Nov)

These are built from the Leaderboard's extracted pieces (`public/art/`, `theme.css`), with no Christmas extras.

- **Open locally:** `prototype/plinth-v3/index.html`. Switch with ←/→ or `?s=ready|riding|naming|placed`.
- **Images:** `prototype/plinth-v3/renders/plinth-mockups.png` has all four screens; each screen is also in `renders/<screen>.png`.
- **The screens:**
  - **Ready:** a big white sheriff-star START, with an ink hint underneath.
  - **Riding:** the clock on a plank, a big black-star STOP, and a small CANCEL RIDE plank.
  - **Naming:** the ride time on a plank, then the name on a long plank with a 9 / 12 counter. Keyboard keys are offcuts of the real planks, each showing different grain. Below them are a CANCEL plank and a bigger SAVE plank with gold text.
  - **Placed:** "YOU PLACED", the Position in a sheriff star (white for 1–3, black otherwise), the rider's plank as it appears on the Leaderboard, "OUT OF N RIDES", and a NEXT RIDER plank.
- **Title:** "BUCKIN' BRONCO / RIDE TIMER", centred between the design's rules.
- **Halo:** ink text has a soft parchment halo so it stays clear of the drawings behind it.

## Resolution

The user asked to see the round 2 design on the live Plinth (25 Nov), so it was adopted and built in [Theme the Plinth with the approved style](11-plinth-theme.md):
- START is a white sheriff star and STOP a black one.
- Panels and buttons are planks, and keyboard keys are plank offcuts.
- The subtitle reads "RIDE TIMER".
- The Placed screen shows the star, the rider's plank and "OUT OF N RIDES".

The flow didn't change; the double-tap guard and the rest are in [Build the working Plinth flow, unstyled](08-plinth-skeleton.md). The design team hasn't formally signed off on the Plinth; the user approved it by asking for it live.
- the landscape tablet layout (only 1080×1920 portrait has been mocked)
- button sizes, to be checked on the real touch screen
