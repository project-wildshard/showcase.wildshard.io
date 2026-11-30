# 2026-11-29: the daily pin bump

> Written by: Claude (lane showcase-site-2, meta showcase plan SC8)

The clean rooms keep moving under Jake's Fable runs, so the site's pins would go stale in a day. Once a day a
workflow reads each clean room's main with `git ls-remote`, builds any new commit the same way the site does, and
boots it in headless Chromium on SwiftShader (the same boot the e2e smoke trusts). A clean boot moves the pin; an
error keeps the old pin and lands in the run summary. The bump only touches pins: badges and frames belong to the
cleanroom saga.

The workflow's own pushes start no other workflow, so it calls deploy.yml as a reusable workflow on main. Its commit
skips the repo's agent hooks: there is no agent in it, and its gate was the boot.

Proof: a tiny made-up git repo whose game is one index.html (pin-bump.test.ts) moves the pin on a clean commit,
leaves it when main didn't move, and refuses a commit whose boot logs an error. The real boot is proven on two tiny
pages in src/e2e/boot.spec.ts: one boots clean, one throws at start and is reported.

The first deploy's live check couldn't resolve the new name on the runner for a minute, so the check now waits
three minutes and carries the agent marker.
