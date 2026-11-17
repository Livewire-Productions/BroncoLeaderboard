# Which fonts can we bundle for offline use?

Research for wayfinder ticket 01. Checked 2026-11-17.

Use case: `@font-face` in pages served from one local PC on a closed network, offline, at a single commercial event.

## Answer

| Font | Usable? | Licence | Get the files from | Bundle as |
|---|---|---|---|---|
| **Rye** | **Yes** | SIL OFL 1.1, Reserved Font Name "Rye" | `google/fonts` repo: `ofl/rye/Rye-Regular.ttf` + `OFL.txt` | WOFF2 made by lossless conversion (no subsetting), plus `OFL.txt` |
| **Sancreek** | **Yes** | SIL OFL 1.1, no Reserved Font Name | Upstream `googlefonts/sancreek`: `fonts/webfonts/Sancreek-Regular.woff2` + `OFL.txt` | That WOFF2 as it is, plus `OFL.txt` |
| **Rozanova HUM** | **No, as things stand** (the free files are personal-use only). A paid route exists but it is **unclear** whether it covers us. | Commercial (Monotype EULAs via MyFonts) | MyFonts only | n/a |
| **Outfit** (replaces Rozanova) | **Yes** | SIL OFL 1.1, no Reserved Font Name | Upstream `Outfitio/Outfit-Fonts`: `fonts/variable/Outfit[wght].woff2` + `OFL.txt` | That variable WOFF2 (weights 100 to 900), plus `OFL.txt` |

Recommendation: bundle Rye, Sancreek and Outfit. Use Outfit in place of Rozanova HUM for the "LEADERBOARD" line.

There is a second way to keep the exact Rozanova look. "LEADERBOARD" is fixed text, so someone who holds a paid Rozanova *Desktop* licence could export it as outlines (a static image). The Desktop EULA allows that (see below). No font file would ship.

## Rye

- **Licence.** SIL Open Font License 1.1. The repo copy reads: "Copyright (c) 2011 by Sorkin Type Co (www.sorkintype.com), with Reserved Font Name "Rye"." Google Fonts' metadata lists `license: "OFL"`, designer Nicole Fally. [google/fonts `ofl/rye/OFL.txt`, `ofl/rye/METADATA.pb`]
- **Commercial, offline and local use are allowed.** OFL: "Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies". The only restriction on sale is that the font may not be "sold by itself". [OFL 1.1 text]
  - OFL FAQ 2.1 "Can I make webpages using these fonts? Yes! … loading the fonts dynamically as webfonts through CSS @font-face declarations is a much better method." [OFL FAQ]
  - OFL FAQ 1.9 "Can I host the fonts on a server for use over our internal network? Yes." [OFL FAQ]
- **Format caveat (the Reserved Font Name).** OFL defines "Modified Version" to include "changing formats". A Modified Version may not use the Reserved Font Name (condition 3). [OFL 1.1 text]
  - OFL FAQ 2.2/2.2.1: a WOFF/WOFF2 copy is *not* a modification, and may keep the name, only if the font data is "unchanged except for WOFF compression" and metadata is kept.
  - OFL FAQ 2.6: subsetting *is* a modification. [OFL FAQ]
  - **Upshot:** do not take Rye's WOFF2 from the Google Fonts CSS API or from mirrors. The CSS API serves files split by `unicode-range` into "latin" and "latin-ext" subsets (checked in its CSS output).
- **How to make the WOFF2.** Convert the full TTF with `fonttools ttLib.woff2 compress Rye-Regular.ttf` (fontTools + brotli). This is a dev-machine step only; the app gets no runtime dependency.
  - Verified here: 183 KB TTF to 47 KB WOFF2. A round trip back to TTF gave the same 17 tables, the same name table, the same 271 glyphs and identical outlines.
  - Shipping the TTF as it is would also be compliant; every current browser accepts TTF in `@font-face`.
- **Source.** No upstream repo ships Rye as WOFF2. Its METADATA points at the legacy `googlefontdirectory-hg` repo. Use `https://github.com/google/fonts/tree/main/ofl/rye`, or "Get font → Download" on `https://fonts.google.com/specimen/Rye` (a ZIP of the TTF plus OFL.txt).

## Sancreek

- **Licence.** SIL OFL 1.1, "Copyright 2011 The Sancreek Project Authors (https://github.com/googlefonts/sancreek)". There is **no Reserved Font Name** line, so converting or subsetting needs no rename. Designer Vernon Adams. [google/fonts `ofl/sancreek/OFL.txt`, `METADATA.pb`]
- **Commercial, offline and local use:** as for Rye (same licence).
- **Source and format.** The upstream repo ships an official WOFF2: `https://github.com/googlefonts/sancreek/blob/main/fonts/webfonts/Sancreek-Regular.woff2` (43 KB), with `OFL.txt` at the repo root. The google/fonts METADATA names this repo as the source of the Google Fonts build. A TTF is also at `ofl/sancreek/Sancreek-Regular.ttf` in google/fonts, and at `https://fonts.google.com/specimen/Sancreek`.

## Rozanova HUM

- **Who makes it.** Lole Román, Variable Type Foundry (Spain). Rozanova has a GEO (geometric) and a HUM (humanist) version, each in 9 weights with italics; 36 styles in all. "Rozanova HUM Regular" is a retail style. [MyFonts family page]
  - The foundry's own site (`variabletypefoundry.com`, linked from its MyFonts images) is now a parked domain with no licence page. **MyFonts is the only official channel.**
  - The foundry's sample sheet shows that GEO and HUM differ in lowercase forms (e.g. the "a"). For all-caps "LEADERBOARD", the two are effectively the same face.
- **Free files: not usable.** DaFont's download holds `RozanovaHUM-Demo-Thin.otf` and `RozanovaHUM-Demo-SemiBold.otf` (no Regular). The author's note says: "This font is for PERSONAL/NON-COMMERCIAL USE ONLY! To see the full family and acquire the commercial license please visit" MyFonts. A commercial event is outside that. [DaFont Rozanova page]
  - The SVGs name `RozanovaHUM-Regular`, which is not in the demo set. So whoever made the design pack likely has a retail copy, and that copy is probably under a Desktop licence.
- **Paid licences sold on MyFonts.** These are Monotype's standard EULAs, linked from the Rozanova page's licensing section (Desktop `eula_2275`, Webfont `eula_2277`, App `eula_2280`):
  - **Desktop.** Allows use "to create, edit, view, print and distribute materials, provided that, (a) the materials do not contain the Font Software embedded". It also allows a "static graphic image", provided the image does not correspond to glyphs "individually addressed by software, a website …".
    - So it does **not** allow `@font-face`.
    - It **does** allow a designer to supply "LEADERBOARD" as outlined paths or a bitmap.
  - **Webfont ("Font Software For Web Content").** Allows installing the font "on a Server, solely to generate content on a Website for up to the number of Page Views indicated".
    - "Server" includes one "maintained on your premises". That much fits.
    - But "Website means one web site domain name (i.e., … hosted on one or more web servers, accessed from a common root Uniform Resource Identifier (URI))".
    - And Page Views "must be recorded by a commonly accepted or recognized performance tracking system".
    - An offline LAN page served by IP or `localhost` has no domain name and no page-view tracking. **Whether this licence covers our setup is ambiguous.** Only written confirmation from MyFonts/Monotype would settle it. The EULA also sets a licence Term "as set forth in your Account".
  - **App.** Only for "an iOS, Android or Windows Phone Application". It does not fit a browser page.
- **Verdict:** not usable as a bundled webfont without buying a Webfont licence *and* getting MyFonts/Monotype to confirm that it covers an offline, domain-less local server. **Use the alternative below.**

## Alternative to Rozanova HUM: Outfit

- **Why Outfit.** It is a geometric sans with round O/D, a straight-legged R and a pointed A. I rendered "LEADERBOARD" with wide tracking in Rozanova HUM Thin (demo, scratch use only) next to six OFL faces at several weights: Outfit, Urbanist, Lexend, Jost, Montserrat and Raleway.
  - Outfit had the closest letter shapes and almost exactly the same overall set width.
  - **Outfit 200 ≈ Rozanova HUM Thin** and **Outfit 600 ≈ Rozanova HUM SemiBold** in stroke weight.
  - The SVGs ask for Rozanova *Regular*, which the demo lacks. Expect roughly Outfit 300 to 500 for it, and pick by eye against the design pack.
  - Runner-up: Urbanist (similar, slightly narrower caps).
- **Licence.** SIL OFL 1.1, "Copyright 2021 The Outfit Project Authors (https://github.com/Outfitio/Outfit-Fonts)". No Reserved Font Name. Designers Smartsheet Inc and Rodrigo Fuenzalida. Variable `wght` axis 100 to 900. [google/fonts `ofl/outfit/OFL.txt`, `METADATA.pb`]
- **Source and format.** Use `https://github.com/Outfitio/Outfit-Fonts/blob/main/fonts/variable/Outfit%5Bwght%5D.woff2` (45 KB; one file, every weight). Static per-weight WOFF2s are in `fonts/webfonts/`. The repo is archived (read-only) but still downloadable. Also available at `https://fonts.google.com/specimen/Outfit`.

## Bundling notes (all three OFL fonts)

- Put each font's `OFL.txt` next to its font file. OFL condition 2 requires the copyright notice and licence to go with redistributed copies. FAQ 1.9 says that when fonts are served over a network in a form usable offline, "the full package (copyright notices, licensing information, etc.) should be included". Font files must not be "sold by itself", which does not apply to us.
- No attribution is needed on screen (OFL FAQ 1.1.2).
- Self-hosting is the right model for an offline event. Do not link to `fonts.googleapis.com`: it needs internet access, and Rye's files there are subsets (see above).

## Sources

- SIL Open Font License 1.1, as shipped in each font's directory: https://github.com/google/fonts/blob/main/ofl/rye/OFL.txt, https://github.com/google/fonts/blob/main/ofl/sancreek/OFL.txt, https://github.com/google/fonts/blob/main/ofl/outfit/OFL.txt. Official text: https://openfontlicense.org/open-font-license-official-text/
- OFL FAQ (entries 1.1.2, 1.9, 1.10, 2.1, 2.2 to 2.2.2, 2.6): https://openfontlicense.org/ofl-faq/
- Google Fonts metadata: https://github.com/google/fonts/blob/main/ofl/rye/METADATA.pb, …/ofl/sancreek/METADATA.pb, …/ofl/outfit/METADATA.pb
- Google Fonts specimens (the pages render client-side, so licence facts were taken from the repo above): https://fonts.google.com/specimen/Rye, https://fonts.google.com/specimen/Sancreek, https://fonts.google.com/specimen/Outfit
- Upstream repos: https://github.com/googlefonts/sancreek, https://github.com/Outfitio/Outfit-Fonts
- Google Fonts CSS API output showing `unicode-range` subsets: https://fonts.googleapis.com/css2?family=Rye&family=Sancreek&family=Outfit:wght@100..900
- Rozanova on DaFont (demo licence note): https://www.dafont.com/rozanova.font
- Rozanova on MyFonts (family, styles, licence types): https://www.myfonts.com/collections/rozanova-font-variable-type-foundry
- Monotype EULAs linked from that page: Desktop https://www.myfonts.com/pages/license-agreement?id=eula_2275&eula_lang=en, Webfont https://www.myfonts.com/pages/license-agreement?id=eula_2277&eula_lang=en, App https://www.myfonts.com/pages/license-agreement?id=eula_2280&eula_lang=en
