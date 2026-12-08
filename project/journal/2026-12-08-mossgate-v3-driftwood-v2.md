# Mossgate is V3, Driftwood is V2

> Written by: Claude

- 12-08 (Jake, ask A11): Driftwood's clean room had new commits, so the pin bump ran by hand (run 48146532132,
  8c29eb3, a1567fc -> 1151cc4) and deployed. Jake then pointed out the version chips hadn't moved: "whenever we do
  this kind of stuff, we have to update the version numbers. So Mossgate's on version 3, Driftwood's on version 2."
- The pin bump only rewrites `pin` on purpose; a version is Jake's call, not a commit count. So the fix is a rule, not
  code: a deploy Jake asks for carries the version he names, and docs/dev.md now says so.
- `src/zones.json` stays in card order: Cratefall and Mossgate (V3), Brasscap, Pine Hollow, Driftwood (V2), then V1s.
