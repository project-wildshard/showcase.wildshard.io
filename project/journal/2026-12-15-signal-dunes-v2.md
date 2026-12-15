# Signal Dunes is V2

> Written by: Claude

- 12-15 (Jake, ask A12): "deploy the latest version of dunes it's a V2
  now". The clean room's main had moved to `6c24d35` ("Finish Signal
  Dunes V2 demo…", then the NEXT.md consolidation), past the pin
  `81e97dd`.
- Moved only the Dunes pin by hand, not a full pin bump, so no other
  zone shipped unasked. Same gate as the daily bump: `buildAt` the new
  commit and `bootBuild` it headless; clean boot, no errors.
- Version 1 -> 2 in the same change, per the rule from A11. Dunes
  already sits after Driftwood in `src/zones.json`, so card order still
  reads V3s, then V2s, then V1s.
