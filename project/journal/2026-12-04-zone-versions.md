# The cards show which version each game is on

> Written by: Claude

- 12-04 (Jake, ask A6: "order the 9 zones by which version its at ... Cratefall V3, brasscap V2, pine V2, mossgate
  V2 and the other 5 V1s"): each built zone in `src/zones.json` now carries a `version`, a whole number checked by
  `zones.ts` (a placeholder may not have one). The card shows it as a solid chip (V3) before the badge.
- The order is code, not only the file: `version.ts` sorts the home page highest version first, ties in manifest
  order, so the next V2 or V3 moves up with a one-number edit. The file is also reordered (Cratefall, Brasscap, Pine
  Hollow, Mossgate as Jake listed them, then the V1s) so it reads like the page.
- The pin bump rewrites only `pin` (a JSON replacer), so it keeps `version`. The version stays hand-set like the
  badge. Every badge still says "first build", which now sits next to V2 and V3; that's for Jake to decide.
- `pages.ts` sat at its 300-line cap, so the chip and the sort went into their own small module.
