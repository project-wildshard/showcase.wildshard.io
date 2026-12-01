# The showcase site, rebuilt around each zone's media library (SM)

> Written by: Claude

> **State:** complete, 2026-12-01: approved by Jake by name at 11:24 Cancún; live on showcase.wildshard.io since
> deploy run 46696131673 (11:52 Cancún). Brasscap shows its library on its own once one is pinned.
>
> **Progress:** 11 of 11

## Why

Jake, 2026-12-01, 11:06 Cancún (meta `docs/plans-jake/asks/2026-12-01-opus-asks-PLAN.md` rows 2 to 4):

- *"Can you update the showcase website, use the latest commit of each showcase"* (SM1).
- *"Also each showcase has a whole new media directory"* (SM2 to SM8).
- *"Can you have a subagent rewrite and replan the whole showcase website to use all those media assets in there."*
  (this plan, SM2 to SM11).

Jake, 2026-12-01, 11:24 Cancún (meta asks row 5): *"oh that opus showcase media plan whatever it is, yeah approved if
you have artifact or something else to show cool open them in chrome"*. So the board (SM9) is published as soon as a
zone page shows its media, opened in Chrome, and republished as rows land.

The look stays "A: Marquee", Jake's pick (meta `project/archive/2026-11-29-opus-showcase-site-PLAN.md`, SC3): dark,
big wide frames. The media replaces the interim screenshots in `src/site/public/frames/`.

## What is in the media libraries (surveyed 2026-12-01)

Each clean room's `docs/media/` was made by shard-showcase's CLEANROOM-MEDIA plan (CM2 to CM9), one generated layout
per room, read from the bare clones in `~/.cache/wildshard/showcase-pins/<slug>/repo.git` at each room's main:

| Zone         | Pin       | Files | MB | Largest file          |
|--------------|-----------|-------|----|-----------------------|
| showcase     | `26d30fc` | 236   | 94 | 30 s portrait, 13 MB  |
| signal-dunes | `5c25392` | 245   | 60 | 30 s trailer, 12 MB   |
| sky-reach    | `7dfbbcf` | 243   | 75 | 30 s trailer, 13 MB   |
| driftwood    | `8e44c79` | 249   | 73 | 30 s portrait, 13 MB  |
| nalati       | `62b9bfe` | 201   | 72 | 30 s trailer, 13 MB   |
| pine-hollow  | `3602db8` | 216   | 67 | 30 s trailer, 12 MB   |
| mossgate     | `3fa7f64` | 229   | 70 | 30 s trailer, 13 MB   |
| brasscap     | `61b5ae6` | 0     | 0  | none yet (CM9 runs)   |
| nine-dragon  | `344f9b5` | 222   | 77 | 30 s portrait, 14 MB  |

About 1,840 files and 590 MB in all. Every room has the same sections, each with a `README.md` that holds every
picture inline under a `## <title>` heading with What, Where and Why bullets (and Weak where the shot is weak):

- `golden/`: fixed lenses, HUD off (landscape 874x402; Cratefall's are portrait 402x874 in `golden/now/`, written as
  `<img src>` tags beside start and target images that live outside `docs/media/`).
- `clips/`: silent gameplay videos of 10 s or less, portrait 402x874, H.264 with `+faststart`, each with a poster.
- `zone/`, `combat/`, `features/`: captioned stills at phone size.
- `hud/`: every panel in portrait, landscape (874x402) and desktop (1440x900), several images under one heading.
- `trailer/`: a 30 s and a 15 s cut, each landscape 1920x1080 and portrait 1080x1920, with sound, and a poster each
  (the title card).
- `README.md`: "The game in one paragraph", a table of the sections with a one-line blurb each, and how it was shot.

Brasscap has no library at its pin yet (CLEANROOM-MEDIA CM9 is shooting it); the daily pin bump brings it in when it
lands, with no change here.

## How media is sourced and hosted (decided here, reversible)

- **Same pin as the game.** The build exports `docs/media/` from the zone's pinned commit with `git archive`, from the
  same bare clone `src/tools/pins.ts` already keeps, cached by pin. A pin bump moves the game and its media together.
  Only files a section README shows inside `docs/media/` are published; a picture a README links from outside it
  (Cratefall's painted golden targets and its start baseline) is left out, since the site shows the game as it is.
- **Served by the same Worker, as static assets.** Files go to `/media/<slug>/<pin7>/<path>`. Workers static assets
  allow 25 MiB a file and 20,000 files a version: the largest file is 14 MB and the whole site comes to about 2,300
  files (about 1,840 media and 455 site and game files). Static asset requests are free and Cloudflare has no egress
  charge, so this adds no cost; R2 is not used, which keeps clear of the live R2 storage billing alarm. A deploy
  uploads only files whose hash is new, so an unchanged library is not re-sent.
- **No transcode.** Every file is already web-sized at the source: stills are phone-size JPEG q80 (about 60 KB),
  clips are under 3 MB with `+faststart`, trailers under 15 MB. Re-encoding would add ffmpeg to every build for little
  gain. A build guard fails on any file over 25 MiB or a site over 20,000 files, so a future library that outgrows the
  Worker stops the build rather than the deploy.
- **Cheap pages.** The pin is in every media path, so `/media/*` is served `immutable` for a year (a `_headers` file).
  Stills carry their real width and height (read from the JPEG at build time) and `loading="lazy"`. Clips are
  `preload="none"` with their poster, and play muted only while on screen. The zone hero plays the 15 s cut, muted and
  looped (landscape on a wide screen, portrait on a tall one); the 30 s cut opens on a press, and sound is the
  visitor's own button. Data Saver and reduced motion get the poster and a play button instead of autoplay.

## Rows

| Row  | Work                                         | State            |
|------|----------------------------------------------|------------------|
| SM1  | Pins at the latest commit of each room       | done `efd35d1`   |
| SM2  | Read a pinned media library                  | done `ada2f32`   |
| SM3  | Publish media under the Worker, with guards  | done `f834909`   |
| SM4  | The zone page rebuilt around the library     | done `52cb6f2`   |
| SM5  | Lightbox and in-view clip playback           | done `0a58d81`   |
| SM6  | The home page: lead stills, hover trailers   | done `544bc18`   |
| SM7  | Retire the interim frames                    | done `7ad22a8`   |
| SM8  | The e2e: desktop and phone, every media URL  | done `7ef429f`   |
| SM9  | A board of the new site for Jake             | done, the board  |
| SM10 | `docs/dev.md` says how media works           | done `352657e`   |
| SM11 | **Ship and verify end to end**               | done `bb949c8`   |

### SM1 Pins at the latest commit of each room

Done when every zone's pin in `src/zones.json` equals `gh api repos/<repo>/commits/main`. Done 2026-12-01: the pin
bump moved signal-dunes, mossgate and brasscap (`5d40f70`, `186493e`, `efd35d1`, run 46687268950, every new build
booted clean) and its deploy saw the live pins match. All nine pins equal their room's main.

### SM2 Read a pinned media library

`src/tools/media.ts`: export `docs/media/` at the pin into the pin cache (`<slug>/<sha>/media/`), then parse it into a
typed library: the paragraph under "The game in one paragraph", the sections in the order of the top README's table
with their blurbs, and per section its items (a `## ` heading: title; stills, each with path, width and height read
from the JPEG; clips, each with its video and poster; What, Where, Why). Markdown images, `<img src>` tags and
`[![poster](x.jpg)](x.mp4)` links are all read; paths resolve against the README and anything outside `docs/media/` is
dropped. The trailer section yields the four cuts and their posters by name (`*-15s.mp4`, `*-15s-portrait.mp4`,
`*-30s*.mp4`, `*-poster.jpg`). A room with no `docs/media/` yields no library.

Done when `src/tools/media.test.ts` passes on a tiny made-up library (J507: no copy of a real zone) covering each
reference form, a wrapped bullet, a dropped outside path and a missing library, and a dry run over the nine pins
prints per-zone counts that match each README's "In all" line.

### SM3 Publish media under the Worker, with guards

`src/tools/site.ts` copies each library's referenced files to `dist/site/media/<slug>/<pin7>/`, writes
`dist/site/_headers` (`/media/*` immutable for a year), and fails the build on a file over 25 MiB or a site over
20,000 files, naming the file or the count. `src/tools/serve.ts` serves `.mp4` as `video/mp4` with byte ranges (WebKit
plays video only from a server that answers `Range`), the way Workers static assets do.

Done when `pnpm build` writes the media of the eight rooms that have one and prints the totals, `site.test.ts` shows
the guard failing on a fake file over the cap, and `serve.test.ts` shows a `Range` request answered 206.

### SM4 The zone page rebuilt around the library

`src/tools/pages.ts`: a zone with a library gets, in order: the hero (the 15 s cut muted and looped behind the name,
badge and Play full screen, with `<source media="(orientation: portrait)">` for the portrait cut and a `<picture>` of
the matching poster under it; a "Watch the trailer" button for the 30 s cut); the game in one paragraph; Golden frames;
Clips; then the library's other sections in its own order (zone, combat, features, HUD), each with its blurb and a
gallery of items, the first image of each item as the tile and the title and What line as its caption; then the zone
description as given (folded), How it was made, and a line on how the media was shot with a link to the library at the
pin. Landscape tiles take two columns and portrait one (a dense grid), so the frames stay big and wide. A zone without a
library keeps today's page. Caption text is markdown rendered inline with raw HTML escaped; Weak notes are left off
the public page (reversible default).

Done when `pages.test.ts` covers a zone with a library (hero sources, every section in order, a caption escaped) and
one without, and the built Nine Dragon page holds every item its READMEs list.

### SM5 Lightbox and in-view clip playback

`src/site/public/site.js`, no framework: a press on a tile opens a `<dialog>` with every image of the item (the HUD's
three layouts side by side), its What, Where and Why, and previous and next (buttons, arrow keys, Escape closes).
Clips play muted while at least half on screen and pause off it. The hero's sound button unmutes on the visitor's
press only; nothing unmutes on its own. Without JavaScript every tile links to its file.

Done when the e2e (SM8) opens and closes the lightbox by keyboard and finds an on-screen clip playing and muted.

### SM6 The home page: lead stills, hover trailers

Each card leads with the zone's first landscape golden still, else its 15 s poster, else its interim frame. On a
mouse (`(hover: hover)`), hovering a card plays the 15 s landscape cut muted (`preload="none"`). Each card says what
its library holds ("18 golden, 18 clips, 2 trailers"). The page's `og:image` is a lead still.

Done when `pages.test.ts` checks the lead pick and the counts, and the e2e sees nine cards with a hover video playing
muted on desktop.

### SM7 Retire the interim frames

Delete `src/site/public/frames/<slug>*.jpg` for every zone with a library; the frames stay for a zone without one
(Brasscap today) and `frames/README.md` says so.

Done when the build serves no `/frames/` file for a zone with a library and Brasscap's page still shows its frames.

### SM8 The e2e: desktop and phone, every media URL

`src/e2e/smoke.spec.ts`, in headless Chromium (1280x800) and headless WebKit at 402x874 (Jake's iPhone 17 Pro, held
upright): no page scrolls sideways; the hero plays the landscape cut on desktop and the portrait cut on the phone;
every `src` and `poster` on each zone page answers 200; every `<video>` is muted. The games' `@boot` tests stay as
they are. No test presses the sound button.

Done when `pnpm test:e2e` passes on both projects.

### SM9 A board of the new site for Jake

A claude.ai artifact with screenshots of the home page, the Nine Dragon page on desktop and the phone view, opened for
Jake with `open -a "Google Chrome" <url>`.

Done when the board is published and opened; its URL is in this row. Done 2026-12-01: published from the local build
after SM5, https://claude.ai/artifact/UtQqJK8KLrD264dxVytrQd, opened in Chrome; republished with the live site at
SM11.

### SM10 `docs/dev.md` says how media works

Done when `docs/dev.md` says where media comes from (the pin), where it is served (`/media/<slug>/<pin7>/`), the
guards and caps, and how a zone without a library looks.

### SM11 Ship and verify end to end

Push to main; the deploy workflow builds, deploys and checks `/version.json`.

Done when the deploy run is green and live `showcase.wildshard.io` shows: the new home page with nine cards; a zone
page whose hero trailer, a still and a clip each answer 200 with `immutable` caching; the phone view (headless WebKit
402x874, agent marker on) with the portrait trailer and no sideways scroll.

Done 2026-12-01. Shipping found that Workers static assets answer a video `Range` with the whole file and a 200, which
iPhone Safari won't play: `5d0e9dd` adds a Worker run first for `/media/` videos that answers a 206, and the deploy
workflow now fails when a live video doesn't (`bb949c8` retries it while the Worker reaches every edge). Deploy run
46696131673 green: live pins match, ranges answered 206. Live check (agent marker on): nine cards, eight with a hover
trailer; Nine Dragon's 178 media URLs all 200 with `public, max-age=31536000, immutable`; desktop Chromium plays
`nine-dragon-stack-15s.mp4` muted, WebKit 402x874 plays `nine-dragon-stack-15s-portrait.mp4` muted, scroll width 402;
seven other library zones render their galleries, Brasscap keeps its frames. Board republished from the live site.

## Seams

- shard-showcase CLEANROOM-MEDIA (CM9, Brasscap) is shooting Brasscap's library now. This plan reads libraries and
  never writes a room (that plan's standalone rule: no room may know about this repo).
- The daily pin bump (`.github/workflows/pin-bump.yml`) commits `src/zones.json`; this plan never edits a pin by hand.
- Files this plan owns: `src/tools/media.ts` (new), `src/tools/site.ts`, `src/tools/pages.ts`, `src/tools/serve.ts`,
  their tests, `src/site/public/` (`style.css`, `site.js`, `frames/`), `src/e2e/smoke.spec.ts`, `docs/dev.md`.

## Verification

`pnpm check` and `pnpm test:e2e` (headless Chromium and headless WebKit 402x874, muted, mock keychain) on every row;
the live checks in SM11.

## Sync

- meta `docs/plans-jake/asks/2026-12-01-opus-asks-PLAN.md` rows 2 to 4 point here and close with their owner rows.
- meta `docs/architecture/`: none: the site was already a Worker with static assets on the `wildshard.io` zone; this
  adds files to it, no new hosting, R2 or DNS.
- `AGENTS.md`: none: no new rule.

## Open decisions for Jake

None blocking. Reversible defaults taken: Weak notes off the public captions; Cratefall's painted golden targets left
out; the hero loops the 15 s cut and the 30 s plays on a press.
