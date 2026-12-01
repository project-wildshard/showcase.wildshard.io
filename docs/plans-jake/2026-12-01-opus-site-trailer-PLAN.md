# The nine-room hype trailer on the home page (ST)

> Written by: Claude

> **State:** in progress, 2026-12-01: Jake's go in ask A1.
>
> **Progress:** 0 of 5

## Why

Jake, 2026-12-01 12:40 Cancún (ask A1; meta asks 12-01 row 12): *"alright put this trailer on the showcase
website"*. The trailer is the 45 s cut of all nine clean rooms that shard-showcase's
`src/scripts/hype-trailer/cut.mjs` renders (its CLEANROOM-MEDIA CM13 and CM14), 1920x1080 with sound.

## How

- **Where the bytes live.** The pre-commit caps a blob at 1 MB, so the video is not committed. It is a release asset
  of this repo (public), tag `trailer-1`: the video (H.264 + AAC, under the 25 MiB static assets cap) and a poster.
  `src/trailer.json` pins the tag, the file names and each file's sha256.
- **The build.** `src/tools/trailer.ts` downloads each file once into the pin cache, checks its sha256 and copies
  it to `dist/site/media/trailer/<first 12 of the video's sha256>/`. Under `/media/` the Worker already answers byte
  ranges (Safari needs them) and marks the file immutable; the content hash in the path makes that safe. No zone has
  the slug `trailer`. Tests pass a fake, so no test touches the network.
- **The page.** The home page shows the trailer between the intro and the zone cards: a full-width 16:9 player with
  the poster, native controls, sound on when played. Nothing autoplays.
- **A new cut** is a new release tag and a new `src/trailer.json`; the old path stays valid until the next deploy.

## Rows

| Row | Work | State |
|---|---|---|
| ST1 | Release `trailer-1`: the site encode and its poster, uploaded | open |
| ST2 | `src/trailer.json` and `src/tools/trailer.ts`: fetch, verify, cache | open |
| ST3 | The build copies it under `/media/trailer/<id>/`; the home page shows it | open |
| ST4 | Tests: the fetch and hash check, the page, the built path; e2e sees the player | open |
| ST5 | Ship and verify end to end: deployed, the page plays, a range answers 206 | open |

### ST1 Release `trailer-1`

Encode the master (`~/Movies/wildshard/nine-rooms-45s.mp4` on the MacBook) for the web: H.264 high, about 3.4 Mb/s,
AAC 192k, `+faststart`, under 24 MiB; a poster JPEG from its first second. `gh release create trailer-1` with both.

Done when: both assets download from the release URL and their sha256 match `src/trailer.json`.

### ST2 Fetch, verify, cache

`src/trailer.json`: `{ tag, video, poster, sha256: { video, poster } }`. `trailer.ts` reads it, downloads a missing
or mismatched file from `https://github.com/project-wildshard/showcase.wildshard.io/releases/download/<tag>/<file>`
into the pin cache, and fails the build on a hash mismatch. It returns the two local paths and the id.

Done when: unit tests cover a cached hit, a download, and a bad hash that fails.

### ST3 Build and page

`build()` takes `readTrailer` (default `trailerAt`) and writes the files under `media/trailer/<id>/`; `homePage`
takes the trailer and renders the section; `style.css` styles it in the site's Marquee look.

Done when: `pnpm build` writes the files and the home page has the player; `pnpm check` passes.

### ST4 Tests

`site.test.ts` passes a fake trailer and checks the path and the page; `pages.test.ts` checks the section, and no
section without a trailer; the e2e smoke sees the video element and gets a 206 for a range of it.

Done when: `pnpm check` and `pnpm test:e2e` pass.

### ST5 Ship and verify end to end

Push; the deploy workflow builds and deploys. Then on <https://showcase.wildshard.io/>: the page has the player, the
video answers `range: bytes=0-1` with a 206, and headless WebKit plays it past 1 s.

Done when: those three checks pass on the live site, and ask A1 and meta asks 12-01 row 12 close.
