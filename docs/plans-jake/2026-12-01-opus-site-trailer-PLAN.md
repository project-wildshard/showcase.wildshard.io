# The nine-room hype trailer on the home page (ST)

> Written by: Claude

> **State:** done, 2026-12-01: the trailer plays on https://showcase.wildshard.io/ (deploy run 46710224372).
>
> **Progress:** 5 of 5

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
| ST1 | Release `trailer-1` | done, release `trailer-1` |
| ST2 | Fetch, verify, cache | done 4821afa |
| ST3 | Build and page | done 4821afa |
| ST4 | Tests | done 4821afa |
| ST5 | Ship and verify end to end | done eea2407, deploy run 46710224372 |
