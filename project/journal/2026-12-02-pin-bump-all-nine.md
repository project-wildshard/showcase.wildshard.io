# 2026-12-02: all nine pins moved by hand (A2)

Jake asked for the latest of all nine clean rooms on the site, Brasscap and The Showcase called out because they
have had the most progress. The daily bump had only been moving The Showcase today (three dispatches, one pin each);
the other eight rooms all pushed after the last run (their heads are from the past few hours), so nothing was stuck,
the bump just hadn't run since.

Ran `node src/tools/pin-bump.ts --write` locally: every new head built and booted headless with no error, so all nine
moved (showcase 298fc23, signal-dunes 4963f2d, sky-reach d50f8a3, driftwood 95453a3, nalati 4f917d9, pine-hollow
8bf41dd, mossgate 874c8b5, brasscap 8187d8d, nine-dragon e086975). `pnpm build` came in at 4831 files and 1072 MiB,
well under the Worker's 20,000-file cap with no file over 25 MiB, and `pnpm test:e2e` passed (78, one skipped). The
push to main fires the deploy workflow, as the CI bump's commits do.

Had to fast-forward with `git merge --ff-only origin/main` rather than `pull --rebase`: the tracked `tmp/.disk-line`
is always dirty from the session brief and rebase refuses a dirty tree.

A2's Status now names the commit, d235e8b. The deploy went out and the live /version.json matches all nine pins.
