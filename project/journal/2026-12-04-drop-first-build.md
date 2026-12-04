# The "first build" badge is gone

> Written by: Claude

- 12-04 (Jake, ask A7: "What does this first build tag even mean lol" ... "sure drop it"): J542's badges were
  checked / first build / placeholder. Nothing was ever checked and no placeholder is left, so every card said FIRST
  BUILD, which read wrong beside V2 and V3.
- Cards and zone pages now show only the version chip; `zoneTags` in `version.ts` adds a "checked" badge if a zone
  ever earns one. The `badge` field stays in `src/zones.json`: it still marks a placeholder (and the e2e smoke finds
  placeholder cards by `data-badge`). The zone page's chip is a size up so it sits with the big buttons.
