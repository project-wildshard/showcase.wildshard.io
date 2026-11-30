# Developing showcase.wildshard.io

> Written by: Claude

> **State:** living doc, 2026-11-29 (meta showcase plan SC4 to SC8). The site builds the nine zone pages and all nine
> pinned clean room games; the Worker and its deploy are SC7, the daily pin bump SC8.

## What this is

A sister site to wildshard.io (J542) that shows every zone's clean room game, each playable in the browser, with a
placeholder card for each zone whose game isn't built yet. The plan is meta's
`docs/plans/2026-11-29-opus-showcase-site-PLAN.md` (or `project/archive/` once it closes). The look is "A: Marquee"
(Jake's pick, SC3): dark, with big wide frames.

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Installs and points git at `.githooks`. |
| `pnpm build` | Builds the site into `dist/site/`: pages, public files and every pinned game. |
| `pnpm serve` | Serves `dist/site/` on 127.0.0.1:4604, the way the Worker serves it. |
| `pnpm test:e2e` | Builds, serves and runs the smoke: nine cards, every zone page, each game's boot. |
| `pnpm dev:cf` | Serves `dist/site/` with `wrangler dev`, as the Worker will. |
| `pnpm deploy:cf` | Uploads `dist/site/` to the Worker `wildshard-showcase` (run `pnpm build` first). |
| `node src/tools/pin-bump.ts` | Says which pins would move (add `--write` to move them). |
| `pnpm check` | Everything the push gate runs: pins, types, lint, format, tests, agent files. |
| `pnpm fix` | Lint fixes, then formats `src/`. |

## How the site is built

- `src/zones.json` lists the nine zones in card order. A zone with a clean room names its repo
  (`Raynos/<slug>-clean-room`), the full commit it is pinned to, its badge and how it was made. A placeholder names
  its description file in `src/zones/`.
- `src/tools/pins.ts` builds each pin: a bare clone in `~/.cache/wildshard/showcase-pins/<slug>/repo.git`, the commit
  exported with `git archive`, the game's own install (npm or pnpm, by its lockfile, outside this workspace), its `prebuild` script when it has one, and
  `vite build --base /<slug>/`. A built pin is cached, so only a moved pin rebuilds.
- `src/tools/site.ts` copies `src/site/public/`, renders the home page and `/zone/<slug>/` for each zone
  (`src/tools/pages.ts`), and copies each game to `/<slug>/`. A zone page shows `ZONE-DESCRIPTION.md` as it reads at
  the pin, and the How it was made facts from the clean room's own history at the pin.
- `/version.json` names each playable zone's pin; the deploy workflow reads it back from the live site.
- The Worker `wildshard-showcase` (`src/site/wrangler.jsonc`) is static assets only and owns the custom domain
  `showcase.wildshard.io`. `.github/workflows/deploy.yml` builds, dry-runs and deploys on every site change to main,
  with the org secret `CLOUDFLARE_API_TOKEN`.
- The daily pin bump (`.github/workflows/pin-bump.yml`, 06:17 Cancún, or `gh workflow run pin-bump.yml`) runs
  `src/tools/pin-bump.ts`: for each playable zone whose main moved it builds the new commit and boots it headless
  (`src/tools/boot.ts`); a clean boot moves the pin, a boot error keeps it and the run summary says why. It commits
  moved pins to main and calls the deploy. It also names each placeholder whose `Raynos/<slug>-clean-room` exists;
  pinning a new game stays a hand step, once Jake says it is ready. Badges and frames stay hand-set (the cleanroom
  saga owns them).
- Frames are `src/site/public/frames/<slug>.jpg` (the lead) and `<slug>-<name>.jpg`; see the README there.

## Layout

- `src/site/public/`: the files served as they are (style, fonts, frames, 404).
- `src/tools/`: the build, the server, with their tests beside them.
- `src/e2e/`: the Playwright smoke (headless Chromium for the games, headless WebKit at 402 × 874 for the pages).
- `src/scripts/.kit/`, `src/test/.kit/`: repo-kit's tooling (lean layout); never edit by hand.

## Flow

Main only, one checkout, commits by pathspec, then `git pull --rebase origin main` and a plain `git push origin main`
through the pre-push gate (`AGENTS.md`). No pull requests.
