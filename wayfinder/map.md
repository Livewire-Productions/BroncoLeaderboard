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
  - Colours (first pack): cyan `#00f0fa`, navy `#223942`, white.
  - **Built for animation (user, 25 Nov):** every plank is its own element, and so is each of its parts: wood, nails, star, number, name and time. Each can be moved and animated on its own. Animations and effects get designed with the user once the Leaderboard and Plinth base designs are ready.
  - **Approved (25 Nov):** `…_V2-01_approved` / `…_V2-02_approved`. The V2 parchment art carries flat illustrated wood planks with varied grain, and black-and-white sheriff stars (white for 1–3, black for 4–10). It has no Christmas additions. Ink is `#23160f`. Details are in [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md).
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
  - Names are typed on a themed on-screen keyboard: A–Z, 0–9, space and backspace, max 10 characters (12 until 25 Nov), uppercase. Cancel or 60 s of no input discards the Ride.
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
- [What should the Leaderboard and its Position cards look like?](04-leaderboard-look.md): the design team's approved artwork. It has wood planks with varied grain and black-and-white sheriff stars, and no Christmas extras. Brown background by default, with a one-line switch to white. Names are capped at 10 characters and shrink to fit, with no scrolling. New Entries glow for 15 s. Every plank part can be animated.
- [Pull reusable art layers out of the chosen design](03-art-layers.md): `tools/extract-art.mjs` splits the approved SVGs into `public/art/`: two backgrounds, 10 plank SVGs, 2 star SVGs, and `layout.js` with every position. The Leaderboard is the 1080×1920 artboard scaled to fit, with parchment margins; there's no separate landscape layout.
- [Theme the Leaderboard with the approved design](10-leaderboard-theme.md): `/leaderboard.html` now matches the approved artwork, checked against it with a difference blend. Each plank part is its own element, long names shrink to fit, and a new Entry's plank glows. The background switch lives in `theme.css`.
- [How should the Plinth look and flow?](05-plinth-look-and-flow.md): round 2 is adopted. It has a white-star START, a black-star STOP, plank panels and buttons, plank-offcut keys, a "RIDE TIMER" subtitle, and "OUT OF N RIDES" on the Placed screen.
- [Theme the Plinth with the approved style](11-plinth-theme.md): `/plinth.html` now carries that design over the unchanged flow. The server returns the ride total, and the title rules are drawn live.
- [Theme the staff page](12-staff-theme.md): `/staff.html` is in the same parchment-and-plank look, still a scrolling phone page. Names wrap and are never cut off.
- [Animate every move on the Leaderboard](13-leaderboard-animations.md): planks now belong to Riders.
  - A new ride's plank flies up wonky, gets nailed in with dust puffs, and its star spins.
  - Overtaken planks flip past each other, and 11th tumbles off the bottom.
  - Staff deletes pry planks off; a reset cascades.
  - Everything is randomised, and updates queue so each one plays.
- [Build the working Plinth flow, unstyled](08-plinth-skeleton.md): `/plinth.html` runs Ready → Riding → Naming → Saving → Placed. The flow logic lives in `plinth-machine.js` and is tested. Rides are debounced, a Ride left unnamed for 60 s is discarded, and saves retry with the same `id` until they get through.
- [Build a bare Leaderboard page wired to live updates](09-leaderboard-skeleton.md): `/leaderboard.html` shows the top 10 live over SSE. It marks the newest Entry using the board's `latestId` and reconnects by itself.

## Not yet specified

- **Plinth animations:** the Leaderboard and Staff page are animated, but the Plinth's screen changes still cut instantly. Its animations haven't been specified yet.
- **Portrait Plinth:** the Plinth is now a landscape 1920×1080 artboard scaled to fit (user, 10 Dec), with a full-width keyboard. On a portrait screen it's letterboxed and small. The portrait layout is in git history (before 10 Dec) if the Plinth turns out to be a portrait screen. The design team hasn't seen the landscape layout, and it hasn't been tried with real touch.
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
