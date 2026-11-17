---
id: 8
title: Build the working Plinth flow, unstyled
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [6]
---

## Question

Make the Plinth work end to end before its look is decided. Its screens run in this order:

1. **Ready**: START.
2. **Riding**: a running clock, a big STOP and a small Cancel.
3. **Naming**: the on-screen keyboard (A–Z, 0–9, space, backspace, max 12 characters) with Save and Cancel. 60 s of no input discards the Ride.
4. **Saving**: retried with the same `id` until the server accepts the Entry.
5. **Placed**: "You placed #N".
6. Back to **Ready**.

It must also:
- Ignore an accidental double tap, so START can't be followed instantly by STOP.
- Apply the touch-safety and wake-lock rules from [How do we lock each screen into its page, fullscreen and touch-safe?](02-screen-lockdown.md).

Its look is left to [How should the Plinth look and flow?](05-plinth-look-and-flow.md).

## Resolution

### Logic
The flow lives in [public/plinth-machine.js](../public/plinth-machine.js), with no DOM, so it can be tested on a fake clock. [plinth.test.js](../plinth.test.js) has 7 tests.

- **Timing:** each Ride is timed with `performance.now()`, which a system clock change can't upset, and rounded down to hundredths.
- **Debounce:** START and STOP ignore taps within 800 ms of the last one.
- **Idle discard:** 60 s with no key pressed while naming discards the Ride.
- **Saving:**
  - A save is retried every 2 s with the same `id` until it gets through, while the screen shows "Can't reach the server, retrying…".
  - A 4xx response goes back to naming and keeps the Ride.
- **After saving:** "You placed #N" shows for 8 s, or until someone taps "Next rider".
- **IDs:** they come from `crypto.getRandomValues`, which works over plain http on a LAN IP.

### Page
[public/plinth.html](../public/plinth.html) is unstyled apart from the brand colours.

- START and STOP fire on `pointerdown`, so the tap registers on touch rather than on release.
- The on-screen keyboard is a QWERTY layout with ⌫ and SPACE. A physical keyboard also works while naming.
- [kiosk.css](../public/kiosk.css) and [kiosk.js](../public/kiosk.js) apply the touch-safety and wake-lock rules. The Leaderboard uses them too.

### Proof
An end-to-end run in headless Edge, driven through the DevTools protocol against a throwaway server, covered:
- two complete Rides
- the server being killed while TEX was saving: the Plinth showed it was retrying, then placed TEX at #2 once the server came back
- the naming screen fitting both 1080×1920 portrait and a 1180×820 landscape tablet

That run is how the keyboard-overflow bug was found and fixed. The browser-driving script was throwaway and isn't committed.
