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

## The home trailer: trailer-3

- The 45 s home trailer (`trailer-2`, 12-04) doesn't ride the pins. It is cut by shard-showcase's
  `src/scripts/hype-trailer/cut.mjs` from each room's 30 s trailer, every shot hand-timed into one shot of that
  room's `tools/media/trailer/cuts.json`. Diffing the trailer folders, trailer-2 pins against today's: Cratefall,
  Brasscap, Pine Hollow and Nine Dragon are byte-identical; five rooms are new.
- Sky Reach, Nalati, Signal Dunes and Driftwood re-shot on the same edit: the same shot names, lengths and card
  start (Dunes moved `slide`'s in-point, Driftwood `through-the-floor` and `pearl-warden`'s). Every hype time still
  falls inside its named shot, so those times stay.
- Mossgate's 12-08 re-cut (main 45 s, world 30 s, action 30 s) has no 30 s trailer, and the old times point at
  shots that no longer exist. Most of its new shots carry title text, so the picks avoid the titles: the morning
  breaking over the land (main 36.0 s, it replaces "the hollow at dawn", whose new shot is under "The hills are
  asleep."), the millrace (main 13.0 s), the Burning Arc (action 5.35 s, just after "Hold the flame." fades; its last
  0.4 s is the greatsword's heavy on two rams, the next shot), Old Hush (main 29.9 s), and the grid's card from
  main 40.0 s. Frame counts and sounds are unchanged, so the beat, whooshes and booms land where they did.
- The run used a copy of `cut.mjs` with the file name per room instead of a fixed `-30s` (so one room can name two
  cuts). The shard-showcase script is untouched; a next re-cut needs this change, or it stops at "no trailer" for
  Mossgate:

```diff
-  moss: ['mossgate-clean-room', 'mossgate', 25.0],
+  moss: ['mossgate-clean-room', 'mossgate-main-45s', 40.0],
+  mossAction: ['mossgate-clean-room', 'mossgate-action-30s', 25.0],
   (every other room: '<name>' -> '<name>-30s'; file() drops its `-30s`)
-  ['moss', 0.6, 36, 'the hollow at dawn'],      +  ['moss', 36.0, 36, 'the morning breaks'],
-  ['moss', 12.2, 42, 'the millrace'],           +  ['moss', 13.0, 42, 'the millrace'],
-  ['moss', 8.4, 48, 'the fire staff'],          +  ['mossAction', 5.35, 48, 'the Burning Arc'],
-  ['moss', 21.6, 12, 'the Old Hush'],           +  ['moss', 29.9, 12, 'the Old Hush'],
   AUDIO: moss 12.2 -> 13.0; moss 8.4 -> mossAction 5.35
```

- Checked on contact sheets of every shot's first, middle and last frame against trailer-2's: each shot is on its
  subject, no title text bleeds in, and the grid holds all nine cards (Mossgate's is its new one). A seek to a
  shot's last frame lands one frame late; `select=eq(n,N)` is exact.
- Site encode as A9 (slow, ABR 3400k, maxrate 4500k, AAC 192k, faststart): 19.5 MB, -12.4 LUFS. The poster is the
  grid's last frame. Release `trailer-3`, and `src/trailer.json` points at it; trailer-2 stays as the earlier cut.
