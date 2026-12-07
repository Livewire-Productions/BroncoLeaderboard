---
id: 1
title: Which fonts can we bundle for offline use?
labels: [wayfinder:research]
parent: map
status: closed
assignee:
blocked_by: []
---

## Question

The design pack uses three fonts:
- **Rye** and **Sancreek** for the "BUCKIN' BRONCO" title.
- **Rozanova HUM** for the wide-tracked "LEADERBOARD" line.

For each font, answer:
- Where can its files be obtained?
- Does its licence allow embedding it in a web page served locally, offline, at a commercial event?
- Which file format should be bundled?

If Rozanova HUM can't be used that way, what is the closest freely licensed alternative for a thin, wide-tracked, all-caps subtitle?

## Resolution

Full findings and sources: branch `research/fonts`, file `research/fonts.md` (commit `ca45102`).

- **Rye: usable.** It's SIL OFL 1.1. Take `ofl/rye/Rye-Regular.ttf` from the google/fonts GitHub repo and convert it to woff2 *without subsetting*.
  - "Rye" is a reserved font name, and subsetting counts as modifying the font, which would force a rename.
  - Google's CSS service serves subsets, so don't take Rye from there.
- **Sancreek: usable.** It's OFL 1.1 with no reserved name. An official woff2 is in the `googlefonts/sancreek` repo.
- **Rozanova HUM: not usable as a web font** under any licence we can confirm:
  - The Desktop licence forbids embedding it in a web page.
  - The Webfont licence assumes a domain and tracked page views, and we have neither.
  - The free DaFont demo is for non-commercial use only.
  - The Desktop licence *does* allow static artwork. The "LEADERBOARD" lettering never changes, so it can ship as outlined vector art made from licensed font files.
- **Free fallback for wide-tracked caps:** Outfit (OFL, variable woff2). Urbanist came second.
- Ship each OFL font's `OFL.txt` alongside it. No on-screen credit is needed.

Found after the research ran: `RozanovaHUM/` (the full family, Regular included) and `DM Sans/` (OFL) have appeared untracked in the repo root, presumably added by the team. That makes the outlined-lettering route practical. It doesn't change the web-embedding answer.

### Decision (the team, after the research)

- **DM Sans Regular** for general text (OFL; files in `DM Sans/`).
- **Rozanova HUM Black** for times, names and titles, bundled as a web font from `RozanovaHUM/RozanovaHUM-Black.otf`.
  - The team holds a Rozanova licence and the server is local-only.
  - The research flagged the Desktop licence's no-embedding clause; the team accepted that.
  - Keep the Rozanova files out of any public repo.
- The "BUCKIN' BRONCO" wordmark keeps its design-pack faces (Rye/Sancreek).
- **Rye on the Plinth's START / STOP badge (user, 26 Nov):** bundled unmodified as `public/fonts/Rye-Regular.ttf` with `OFL-Rye.txt`, from the google/fonts repo, as the research advised. "Rye" is a reserved font name, so it must never be subset or renamed.
- **Star numbers in Sancreek (user, 26 Nov):** the numbers on the sheriff stars use Sancreek, the title's serif, on all three pages, replacing Rozanova HUM Bold. They were compared on the real board against Rye, Ultra, Alfa Slab One and Abril Fatface; renders are in `prototype/serif-numbers/`.
