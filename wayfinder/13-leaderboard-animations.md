---
id: 13
title: Animate every move on the Leaderboard
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [10]
---

## Question

The user's animation spec (25 Nov):
- The board starts blank. A new time's plank slides up a bit wonky and gets nailed into place, each nail going in with a little puff of dust. It's quick, so it doesn't hog the screen.
- Once a plank reaches its slot, its sheriff star spins with an inertia feel.
- Planks move with their names. They flip and fall past each other as names overtake, up or down.
- On a full board a new name still gets the same animation, bumping the others down. The knocked-out plank flips off the bottom of the screen.
- Add randomness so moves aren't identical.
- Animate every move, including staff interactions.

## Resolution

The animation logic is in [public/leaderboard.js](../public/leaderboard.js); the page markup is [public/leaderboard.html](../public/leaderboard.html). Everything uses the browser's Web Animations API, with no libraries.

### Planks belong to Riders
This settles the open question from [Theme the Leaderboard with the approved design](10-leaderboard-theme.md): there's now one plank per Entry, and it keeps its name, time and grain wherever it goes. Each Entry gets one grain per plank size, picked from its id, so it always looks the same.

### The moves
| Moment | What happens |
|---|---|
| **New ride** | The plank flies up from below the screen at its own angle (0.56–0.76 s). The flight varies a lot from plank to plank (more varied angles, user, 26 Nov):<br>• lean anywhere from 4° to 30° either way<br>• tipped back or forward up to 35°<br>• turned up to 25° in 3D<br>• starting up to 90 px off to one side<br>Partway up it holds its lean or swings the other way. It arrives still 3–13° crooked, then snaps flat with a small overshoot.<br>It starts far enough below the screen to be wholly out of sight, worked out from its own lean, tip and turn. A plank's raised end and the board's perspective both reach upwards, and a fixed start once let a steep plank peek into view at the 10th slot, then pop (user, 26 Nov). Knocked-off planks fall clear the same way. Both nails are hammered in one after the other, each with a dust puff and a jolt through the plank. Then the star spins. |
| **Landing dust** (user, 26 Nov) | Whenever a plank snaps into a slot, new or moved, it kicks up soft clouds of brown dirt: 5–8 puffs down from the bottom edge and up from the top, often one out of each end. Sizes, spread, drift and timing are random. The brown is darker than the cream nail dust and the new-ride glow, so it stays visible against both; first tries in cream merged with the glow. |
| **Overtaken, or moving up** | The plank flips edge-on as it falls or rises to its new slot, landing with a slight overshoot. Crossing into or out of the top 3, it swaps size and art mid-flip, while edge-on, so the change never shows. Its star then spins and shows the new number. |
| **Knocked off a full board** | A small jolt, then it tumbles off the bottom of the screen, spinning end over end. |
| **Star pinged loose** (user, 26 Nov) | Whenever a plank leaves (knocked off, deleted or reset), its star comes loose: with the jolt, or with the first nail. It pops 60–130 px up and 70–170 px out, usually off the plank's open end, sometimes back across it. It hangs there tumbling while the plank drops away, then falls off the bottom on its own path. The star is moved out of its plank so the two fly separately. |
| **Staff delete** | The nails pop out one at a time with dust, the plank swings down from its last nail, then drops away. The planks below flip up, and the 11th ride (if any) flies in at 10th. |
| **Staff reset** | Every plank is prised off the same way in a ragged cascade, bottom planks first. |
| **Page load with rides already saved** | The board builds itself from the bottom up. |
| **Star spin** | It spins like a flick: 1 or 2 whole turns, either direction, overshooting by 14–24°. Then it wiggles back and forth 3–5 times, each swing about half the last, before settling (1.3–1.8 s; the user asked for more wiggle, 26 Nov). Only the star turns; the number stays upright. Spins used to stop on any sixth of a turn, but the designer's star isn't evenly shaped: a 60° turn changes about 6 % of it. So the shape visibly snapped when a spin ended (user, 26 Nov). Whole turns end exactly on the designed shape, and this was checked over 20 spins. |

### Randomness
Every duration, delay, lean, sway, overshoot, flip direction, tumble, dust speck and spin length is drawn fresh each time.

### Sequencing
Board updates queue and play one after another, so rides saved back to back each get their own animation. A staff delete is told apart from a new ride by the board's ride total: deleting 10th while an 11th is waiting looks identical by position alone. Screens set to reduced motion get near-instant moves.

### Staff page
[public/staff.html](../public/staff.html): a deleted row drops away with a random tilt, and on reset the whole list cascades off. Then the list reloads.

### Proof
A headless-Edge script against a throwaway server, running the animations at 4× speed, checked that after each step every plank lands in its exact slot with the right number, star, size and art, no leftover tilt, both nails home, no stray dust, and no leftover loose stars. The 15 scenarios:
- the empty board
- the first ride
- 9 rides posted back to back
- a new best on a full board, knocking 10th off
- a ride landing mid-board
- staff deleting 2nd, 10th and 1st
- a reload of a full board
- two rides back to back
- a ride outside the top 10
- a staff reset
- a ride after a reset
- deleting the only ride
- a landscape screen

A second script measured every plank's on-screen box at the first frame of its entry and the last frame of every plank's and star's exit. It covered a first fill, deletes of 1st and 10th, new bests and a reset, three times over: 78 entries and 156 exits. Every one started or ended wholly below the screen.

Slow-motion filmstrips (0.1–0.15× speed) were checked by eye: the insert with flips and knock-off, the nails and dust, the star spin, the staff delete swing, and the reset cascade.

The Staff page delete and reset were driven in Edge: rows dropped and the list reloaded correctly. `npm test` passes 13 tests.

**Not checked:** smoothness on the event machine's real screen. A full-board insert runs about a dozen animations at once.
