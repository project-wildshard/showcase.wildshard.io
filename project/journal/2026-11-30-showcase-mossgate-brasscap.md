# 2026-11-30: Mossgate Hollow and Brasscap Mesa go playable

> Written by: Claude (meta asks 11-30 row 39)

Jake: "put mossgate & brasscap on there too". Both clean rooms started 11-30 (`Raynos/mossgate-clean-room`,
`Raynos/brasscap-clean-room`) and are pinned at their main of 15:50 Cancún, `afc2ac0` and `c374dea`. Their commits
carry Fable 5.2 and Opus 5.5 trailers, so both are "Fable 5.2, with Opus helpers", badge "first build". Their
placeholder description files go; every zone now has a game.

Brasscap first booted to a stuck loading screen: it bakes its terrain into `public/world/` in its `prebuild` script,
and the pin build called `vite build` directly, so the terrain 404'd. The pin build now runs a game's own `prebuild`
when it has one (`prebuildCommand` in `src/tools/pins.ts`, with a test).

Frames shot as before: headless Chromium, Metal ANGLE, 1600 × 1000, 15 s after load. Neither game logged an error.
