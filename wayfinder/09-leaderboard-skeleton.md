---
id: 9
title: Build a bare Leaderboard page wired to live updates
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [6]
---

## Question

Build a plain Leaderboard page that:
- Shows the top 10 Entries from the server's live updates.
- Marks the Entry that was just saved.
- Recovers on its own if the server restarts.

Its look is left to [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md).

## Resolution

The page is [public/leaderboard.html](../public/leaderboard.html).

- **Data:** it listens on `EventSource("/api/events")`. EventSource reconnects by itself, and the server re-sends the whole board on connect.
- **New-Entry mark:** the server's board now includes `latestId`. The page marks that Entry for 15 s when it changes after the page loaded, so a reload doesn't re-mark an old Entry.
- **Status:** it shows "Reconnecting to the server…" while the connection is down.
- **Empty board:** it shows "No rides yet. Be the first!"

In the end-to-end run it updated live on each save. It reconnected after the server was killed and restarted, then showed TEX as new.

`/` now serves [public/index.html](../public/index.html), which links to the Leaderboard, Plinth and Staff pages.
