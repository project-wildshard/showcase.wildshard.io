# Trailer cuts by any name: Mossgate's hero back, main CI green

> Written by: Claude

- 12-16: after the Nalati V2 push (A13), main's CI was red, and had
  been since 12-13 (`chore(test): cap test and lint workers`, then the
  Dunes V2 push). Always the same e2e: `mossgate: its media all
  answers`, no `video[data-hero]`. Pin-bump commits come from the bot
  and run no CI, so the red only showed on the next human push.
- Cause: the Mossgate room re-cut its trailers (`badf747`): main 45 s,
  world 30 s, action 30 s, no 15 s. The library reader only knew
  `-15s` / `-30s`, so Mossgate lost its hero loop on the live page and
  the 45 s cut was never published. Driftwood had a `main-45s` too,
  never shown.
- Jake picked "teach the site" (A14) over asking the room for a 15 s
  or rolling the pin back: loop the shortest cut, play `main` (else the
  longest) on a press. A tie goes to the cut the trailer README names
  first; that is what makes Mossgate loop "world", not "action" (the
  file sort would have picked action).
- The pick lives in `src/tools/trailers.ts`, pure; `library.ts` was at
  the 300-line cap. The card's "N trailers" now counts every cut
  (Mossgate 3, Driftwood 5).
- Driftwood's dialog changes too: it played `world-30s` (the old regex
  let the last `-30s` file win) and now plays `main-45s`. Its words sit
  under a `###`, so the caption lookup reads `###` headings as well.
- `LIBRARY_VERSION` 2 -> 3, so every cached `library.json` (local and
  CI) is read again under the new rules.
- Leftover: the daily bump's own commits run no CI (a push with the
  workflow token starts no workflow), which is why this sat red from
  12-09's Mossgate bump to the next human push. Queued as plan PB,
  `docs/plans-jake/0review-2026-12-16-opus-pin-bump-runs-ci-PLAN.md`,
  ready for Jake's review rather than built: it changes ci.yml for every
  run and can only be proven on a day with a bump.
