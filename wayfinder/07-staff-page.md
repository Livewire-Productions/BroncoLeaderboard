---
id: 7
title: Build the staff page
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [6]
---

## Question

Build a PIN-protected page, reachable from the PC or a staff phone on the same network, that:
- Lists every Entry with a delete button.
- Has a "reset board" that writes a backup of all Entries to a file before clearing them.

This is lower priority than the Leaderboard and the Plinth.

## Resolution

The page is [public/staff.html](../public/staff.html), served at `/staff.html`. It's plain and phone-friendly, with no theming because only staff see it. It asks for the PIN, lists every Entry with its Position and a Delete button, and has a "Reset board" button. Both actions ask for confirmation.

### Server routes
These are in [server.js](../server.js), and all need the `X-Staff-Pin` header:
- `GET /api/entries` lists every Entry.
- `DELETE /api/entries/:id` deletes one Entry.
- `POST /api/reset` first writes `data/backup-<timestamp>.json`, then clears the board.

Deletes and resets reach open Leaderboards straight away.

### PIN rules
- The PIN comes from the `STAFF_PIN` environment variable. If it isn't set, the staff routes answer 503, and the server warns about it at startup.
- After 5 wrong PINs within a minute, every staff route answers 429, even to the right PIN.

### Proof
`npm test` passes 6 tests. The two new ones cover:
- the wrong-PIN rejections
- deleting an Entry
- reset writing a correct backup
- the lockout
- the case where no PIN is configured

The page itself hasn't been tried in a browser yet.
