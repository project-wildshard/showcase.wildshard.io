# 2026-12-17: the latest clean room media, and the home trailer re-cut (A16)

> Written by: Claude

Jake: "Can you update all the media & trailers on the showcase website with the latest media of each clean room ?"

- Same job as A9 (12-04). Zone pages read each room's `docs/media/` at its pin, so the question is which pins sit
  behind their room's media. Fetched all nine: only Sky Reach, whose library was re-shot at V2 today (stills, clips,
  4 trailer cuts, README; 11 commits, none touching the game). Every other pin is already on its room's main, or
  (Nine Dragon) one docs-only commit behind it, which the daily bump will take.
- Moved Sky Reach alone, through the daily bump's gate (`buildAt` + `bootBuild`): clean boot. Full build (9
  libraries, 5391 files, 1336 MiB) and the e2e (78 passed) green. This also clears the A15 leftover: the zone page's
  trailer and stills are V2 shots now.
