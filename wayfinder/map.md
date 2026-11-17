---
id: map
title: Buckin' Bronco Leaderboard
labels: [wayfinder:map]
status: open
---

## Destination

Both pages running offline on the event machine and ready for a dry run at the venue. The Leaderboard shows the top 10 Entries in the Buckin' Bronco art. On the touch Plinth, a Timekeeper times a Ride and then the name is entered. A PIN-protected staff page completes the set.

## Notes

- **Domain:** event tech for one LiveWire event (Cowboy Christmas). [GLOSSARY.md](../GLOSSARY.md) holds the vocabulary; use its terms.
- **This map carries the build.** Once a look or flow is decided, its build ticket graduates and is worked inside the map. The map doesn't stop at a spec.
- **Tracker (local markdown):**
  - Each ticket is a file in this folder. Its frontmatter carries `title`, `labels`, `status`, `assignee` and `blocked_by` (ticket ids).
  - To claim a ticket, set `assignee` first.
  - The frontier is every ticket with `status: open`, an empty `assignee`, and every `blocked_by` ticket closed.
  - To resolve a ticket, append `## Resolution`, set `status: closed`, and add a line to Decisions so far.
- **Design pack:** `DesignReference/` (gitignored, about 330 MB).
  - Eight portrait 1080×1920 Illustrator SVGs with named layers, plus JPEG renders.
  - Fonts: Rye and Sancreek for titles, Rozanova HUM for the spaced "LEADERBOARD" line.
  - Colours: cyan `#00f0fa`, navy `#223942`, white.
  - The Plinth and Position cards take their look from this pack.
- **Skills:**
  - Prototype tickets call `prototype`.
  - Grilling calls `grilling` and `domain-modeling`.
  - Build tickets stay lean: the smallest complete change, no speculative options.
- **Settled while charting:**
  - Any audience member can be the Timekeeper and tap START/STOP on the Plinth. It runs on the honour system, with no anti-cheat.
  - The longest Ride wins, timed in seconds to hundredths. On a tie, the earlier Ride ranks higher. Every Ride is its own Entry.
  - The Leaderboard shows the top 10, with the top 3 Position cards larger. The Plinth tells off-board Riders their Position.
  - The Leaderboard changes only when an Entry is saved; there's no live clock.
  - Names are typed on a themed on-screen keyboard: A–Z, 0–9, space and backspace, max 12 characters, uppercase. Cancel or 60 s of no input discards the Ride.
  - A small Cancel button shows during a Ride. There's no time cap.
  - Timing runs on the Plinth device. Only the finished, named Entry goes to the server, retried until it's saved.
  - One PC (probably this laptop) serves everything. The Plinth may instead be a tablet (iPad or Android, not yet known) on the team's own Wi-Fi. Everything works offline, with fonts and art bundled.
  - Both pages adapt to any screen size and orientation. Backgrounds are rebuilt from art layers, not stretched from a 9:16 image.
  - The staff page has lower priority: a PIN, a delete button per Entry, and a board reset that makes a backup first.
  - Stack default (proposed by the agent; override if wanted):
    - Node (v24 on this machine) with no framework
    - Entries stored in a JSON file on disk
    - Leaderboard updates via server-sent events

## Decisions so far

<!-- the index: one line per closed ticket, enough to judge relevance, then zoom the link for the detail the ticket holds -->

- [Which fonts can we bundle for offline use?](01-fonts.md): DM Sans Regular for general text. Rozanova HUM Black (team licence, local server) for times, names and titles. Rye/Sancreek for the "BUCKIN' BRONCO" wordmark.
- [How do we lock each screen into its page, fullscreen and touch-safe?](02-screen-lockdown.md): each platform needs some device settings plus shared page CSS/JS. On Windows, two Edge kiosk windows with separate data dirs open at login. iPad uses Home Screen plus Guided Access; Android uses an installed app plus App pinning. The PC opens both pages via `localhost`, since Wake Lock and `randomUUID` don't work over a LAN IP. Nothing is verified on hardware yet.
- [Build the local server that stores and ranks Entries](06-server.md): `server.js` uses Node 24 with no dependencies and saves Entries to `data/entries.json`. The Plinth posts finished Entries to `POST /api/entries`, retried by `id`. Leaderboards get the top 10 from `GET /api/board` and live updates from `GET /api/events`. The server serves `public/` and is tested.
- [Build the staff page](07-staff-page.md): `/staff.html` takes a PIN from `STAFF_PIN`, lets staff delete Entries, and resets the board after writing a backup to `data/`. 5 wrong PINs within a minute lock it.
- [Build the working Plinth flow, unstyled](08-plinth-skeleton.md): `/plinth.html` runs Ready → Riding → Naming → Saving → Placed. The flow logic lives in `plinth-machine.js` and is tested. Rides are debounced, a Ride left unnamed for 60 s is discarded, and saves retry with the same `id` until they get through.
- [Build a bare Leaderboard page wired to live updates](09-leaderboard-skeleton.md): `/leaderboard.html` shows the top 10 live over SSE. It marks the newest Entry using the board's `latestId` and reconnects by itself.

## Not yet specified

- **Theming the Leaderboard page:** applies the chosen design to the bare page. Graduates once [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md) settles the look and [Pull reusable art layers out of the chosen design](03-art-layers.md) settles the reflow.
- **Theming the Plinth page:** applies the chosen look to the working flow. Graduates once [How should the Plinth look and flow?](05-plinth-look-and-flow.md) settles the screens.
- **Event-machine setup:** booting straight into both pages on the right screens, keeping the screens awake, and a dry-run checklist. The recipe is in [How do we lock each screen into its page, fullscreen and touch-safe?](02-screen-lockdown.md). This graduates once the pages exist; the build will include a hardware check of that ticket's "Verify on hardware" list.
- **The tablet route, if chosen:** which device, and how it finds the server on the network (address shown on the PC, a QR code, or something else).

## Out of scope

- **A re-skinnable theme for future events.** It's built for this event only; a later event copies and edits.
- **Integration with the bronco machine's controller.** Timing is manual on the Plinth.
- **Contact details for prize winners.** Riders give a name only, which avoids collecting personal data.
- **Exporting results.**
- **A live running clock on the Leaderboard.** Nobody asked for it; it's a fresh decision if it's wanted later.
- **Anti-cheat or time verification.** It's an honour system.
- **Network provisioning.** The team runs its own Wi-Fi.
