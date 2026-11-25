---
id: 6
title: Build the local server that stores and ranks Entries
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: []
---

## Question

Build a local Node server with no framework that:
- Serves the pages and assets to the local network.
- Keeps Entries in a JSON file that survives a restart or power cut.
- Ranks Entries: longest Ride first, earlier Ride first on a tie.
- Accepts a finished Entry from the Plinth idempotently, so a retried save never creates a duplicate.
- Pushes changes to every open Leaderboard.

Constraints from [How do we lock each screen into its page, fullscreen and touch-safe?](02-screen-lockdown.md):
- The server listens on the LAN interface as well as localhost, for the tablet route.
- Pages use relative URLs.
- The Plinth's idempotency key will come from `crypto.getRandomValues()`, so the server must accept it in that form.

This is done when a scripted check can post Entries (including a repeated post) and read back the top 10 in the right order, with the Position of an Entry outside the top 10.

## Resolution

Built as [server.js](../server.js): Node 24 with no dependencies. Start it with `npm start`; the port is 8080, or set `PORT`.

### API
- `GET /api/board` returns `{ top: [10 Entries with position], total }`.
- `GET /api/events` is the same board as server-sent events: once on connect, then after every change.
- `POST /api/entries` takes `{ id, name, hundredths }`:
  - `id` is 32 hex characters, from 16 random bytes.
  - `name` must match `^[A-Z0-9 ]{1,10}$` after trimming (the limit was 12 until 25 Nov).
  - `hundredths` is an integer from 1 to 24 h.
  - It returns `{ entry, position }`: status 201 when the Entry is new, 200 when a retry repeats an `id`.
- Any other `GET` serves a file from `public/`, which `../` can't escape.

### Storage
- Entries are kept in `data/entries.json` (gitignored).
- Each save writes a temp file with flush and then renames it, so a power cut can't leave a half-written file.
- A new Entry is only adopted after it's on disk. A failed write therefore makes the Plinth retry instead of losing the Ride.
- A corrupt file stops the server rather than being replaced with an empty board.

### Ranking
- More hundredths ranks higher.
- On a tie, the earlier `savedAt` ranks higher, with the stable sort keeping save order when the timestamps are equal.
- Ties are judged at hundredths, the precision shown on screen.

### Network
- The server listens on all interfaces for the tablet route.
- At start it prints the `localhost` URL and the LAN URLs.

### Proof
[server.test.js](../server.test.js) (`npm test`) passes 4 tests:
- ranking, the tie-break, a retried save, the Position outside the top 10, and a restart
- rejection of bad Entries
- the SSE push
- path-escape blocking

A smoke run of the real server saved an Entry and read it back.
