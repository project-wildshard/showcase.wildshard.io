# The nine-room hype trailer on the home page (ST)

> Written by: Claude

> **State:** in progress, 2026-12-01: ST6 moves the trailer behind a button so the zone cards stay above the fold.
>
> **Progress:** 5 of 7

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
- **The page.** A "Watch the trailer" button in the intro opens the trailer in the dialog a zone page uses for its
  own: it starts muted and the player's controls add sound. The zone cards sit straight under the intro, above the
  fold (ST6). ST3 first put a full-width player there, which pushed the cards down.
- **A new cut** is a new release tag and a new `src/trailer.json`; the old path stays valid until the next deploy.

## Rows

| Row | Work | State |
|---|---|---|
| ST1 | Release `trailer-1` | done, release `trailer-1` |
| ST2 | Fetch, verify, cache | done 4821afa |
| ST3 | Build and page | done 4821afa |
| ST4 | Tests | done 4821afa |
| ST5 | Ship and verify end to end | done eea2407, deploy run 46710224372 |
| ST6 | The nine zones above the fold: the trailer behind a button | open |
| ST7 | Ship and verify ST6 end to end | open |

### ST6 The nine zones above the fold

Jake, 2026-12-01 13:11 Cancún (meta QA 12-01 row 1): *"wait lol you cant do that, the way you did the railer is
dumb"*, then *"we must have the 9 zones above the fold"*. The full-width player goes; a "Watch the trailer" button
(the zone pages' `.watch` look) sits under the intro's line and opens the cut in a `dialog.trailer` after the cards,
which the page script already opens and closes.

Done when: e2e in Chromium and phone-sized WebKit sees the button, the first card's top inside the first screen, and
the click opening the dialog with the video muted; `pnpm check` passes.

### ST7 Ship and verify ST6 end to end

Done when: on the live home page the first card starts inside the first screen at 1280x800 and at 402x874, the button
opens the dialog, and the video plays past 1 s in headless WebKit; then QA 12-01 row 1 closes.
