---
id: 2
title: How do we lock each screen into its page, fullscreen and touch-safe?
labels: [wayfinder:research]
parent: map
status: open
assignee:
blocked_by: []
---

## Question

Cover three device setups:

- **(a)** A Windows 11 PC with two monitors, running Edge or Chrome. How do we open two fullscreen kiosk windows at login, each pinned to a specific display (Leaderboard on one, Plinth on the other)?
- **(b)** An iPad in Safari.
- **(c)** An Android tablet in Chrome.

For each one, answer:
- How do we keep the device locked to the one page?
- How do we keep the screen from sleeping or dimming?
- How do we stop touch gestures from breaking the page? The gestures to cover are pinch zoom, double-tap zoom, the long-press menu, text selection, pull-to-refresh, and swipe-back/forward.

Separate what the page can do itself (CSS, JS, the Screen Wake Lock API, a web app manifest) from what must be set on the device or browser.
