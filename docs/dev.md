# Developing showcase.wildshard.io

> Written by: Claude

> **State:** living doc, 2026-12-01 (meta showcase plan SC4 to SC8; SHOWCASE-MEDIA SM10). The site builds the nine
> zone pages, all nine pinned clean room games and each pinned zone's media library.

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
| `pnpm test:e2e` | Builds, serves and runs the smoke: cards, zone pages, media, each game's boot. |
| `pnpm dev:cf` | Serves `dist/site/` with `wrangler dev`, as the Worker will. |
| `pnpm deploy:cf` | Uploads `dist/site/` to the Worker `wildshard-showcase` (run `pnpm build` first). |
| `node src/tools/pin-bump.ts` | Says which pins would move (add `--write` to move them). |
| `pnpm check` | Everything the push gate runs: pins, types, lint, format, tests, agent files. |
| `pnpm fix` | Lint fixes, then formats `src/`. |

## How the site is built

- `src/zones.json` lists the nine zones. A zone with a clean room names its repo (`Raynos/<slug>-clean-room`), the full
  commit it is pinned to, its `version` (1 for V1, 3.1 for V3.1; hand-set, like the badge), its badge and how it was
  made. A placeholder names its description file in `src/zones/`. Each card shows its version chip, and the home page orders
  the cards highest version first, ties in manifest order (`src/tools/version.ts`; Jake, 2026-12-04). Moving a zone to
  a new version is one edit to its `version`; the file is kept in card order so it reads the way the page does.
  Versions are static and never follow a pin: when Jake asks to deploy a clean room's new work, set its `version`
  as he says in the same change (Jake, 2026-12-08, A11: Mossgate V3, Driftwood V2); ask him if he doesn't say.
- `src/tools/pins.ts` builds each pin: a bare clone in `~/.cache/wildshard/showcase-pins/<slug>/repo.git`, the commit
  exported with `git archive`, the game's own install (npm or pnpm, by its lockfile, outside this workspace), its `prebuild` script when it has one, and
  `vite build --base /<slug>/`. A built pin is cached, so only a moved pin rebuilds. A game with a `site` script in its
  package.json builds itself instead (`src/tools/own-site.ts`; Nine Dragon V2): `tools/site.mjs` writes the game, every
  address relative, and `tools/films.mjs` fetches its city file from the room's `films` release. The build fails without
  that file, since the title would load and no street would.
- `src/tools/site.ts` copies `src/site/public/`, renders the home page and `/zone/<slug>/` for each zone
  (`src/tools/pages.ts`), and copies each game to `/<slug>/`. A zone page shows `ZONE-DESCRIPTION.md` (at the
  room's top or in its `docs/`) as it reads at the pin, and the How it was made facts from the clean room's own history at the pin.
- `/version.json` names each playable zone's pin; the deploy workflow reads it back from the live site.
- The Worker `wildshard-showcase` (`src/site/wrangler.jsonc`) is static assets only and owns the custom domain
  `showcase.wildshard.io`. `.github/workflows/deploy.yml` builds, dry-runs and deploys on every site change to main,
  with the org secret `CLOUDFLARE_API_TOKEN`.
- The daily pin bump (`.github/workflows/pin-bump.yml`, 06:17 Cancún, or `gh workflow run pin-bump.yml`) runs
  `src/tools/pin-bump.ts`: for each playable zone whose main moved it builds the new commit and boots it headless
  (`src/tools/boot.ts`); a clean boot moves the pin, a boot error keeps it and the run summary says why. It commits
  moved pins to main and calls the deploy. A zone with a `held` line (the reason) in `src/zones.json` keeps its pin
  until that line is removed: Pine Hollow, while its V3.1 media is pushed in parts. It also names each placeholder whose `Raynos/<slug>-clean-room` exists;
  pinning a new game stays a hand step, once Jake says it is ready. Badges and frames stay hand-set (the cleanroom
  saga owns them).
- Media (SHOWCASE-MEDIA, `project/archive/2026-12-01-opus-showcase-media-PLAN.md`): each clean room keeps a library
  in `docs/media/` (a README per section, the stills and clips, `trailer/` with its cuts,
  `<stem>-<seconds>s.mp4`, each with its `<cut>-poster.jpg`). A cut may have a `-portrait` twin with its own poster, and
  two copies made for this site that use the cut's poster: `-web.mp4` (with sound, under the 25 MiB cap) and
  `-loop.mp4` (silent, no title card).
  `src/tools/media-pin.ts` exports that folder from the pin with `git archive` into the pin cache;
  `src/tools/library.ts` and `media.ts` read its READMEs into sections, items, captions and trailers. The build copies
  every file as it is (no re-encoding) to `/media/<slug>/<pin7>/<path>` on the same Worker, writes `_headers` so
  `/media/*` is cached a year (the pin is in the path), and fails over the Worker's 25 MiB a file or 20,000 files a
  version (`src/tools/publish.ts`). No R2. Only the trailer files a page plays are published, so a master over the cap is
  fine once it has a `-web` copy; without one the build fails and names it.
- A zone with a library: the hero loops its `-loop` copy muted, else its shortest trailer cut; "Watch the trailer" opens
  the cut named `main`, else the longest, muted with controls, playing its `-web` copy when it has one
  (`src/tools/trailers.ts`; a tie goes to the cut the trailer README names first; Jake, A14 and A17). A tall screen
  gets a cut's portrait twin where there is one, else the landscape file: cropped to its middle in the hero, whole in
  the dialog. The words under the trailer are the first plain paragraph under the trailer README's first heading that
  names the cut's length ("30 s"), shown to visitors as they are. Then the game in one paragraph and a gallery per section with the library's
  captions (`src/tools/zone-media.ts`, tiles in `gallery.ts`); the zone description folds under them. A shot taken
  three times (`<name>-p`, `-l`, `-d`, the rooms' three-view re-shoot; `src/tools/takes.ts`) shows all three takes
  in one row at one height on a wide screen and the take that matches a phone's orientation on a phone, the lightbox
  holding the rest; any other item shows its first still. Home cards lead with the first wide golden still (its
  desktop take when it has three) and play the hero's landscape loop muted under a mouse (`src/tools/card-media.ts`); their "N trailers" counts a cut and
  its twins once.
- The page script is `src/site/client/*.ts`; `src/tools/client.ts` strips its types with Node into `/client/*.js`.
  It plays every video muted, clips only while on screen, nothing under reduced motion or Data Saver, and runs the
  trailer dialog and the lightbox.
- Frames, `src/site/public/frames/`, are only for a zone with no library yet (Nine Dragon V2); see the README there.

## Layout

- `src/site/public/`: the files served as they are (style, fonts, frames, 404).
- `src/site/client/`: the page script, in TypeScript.
- `src/tools/`: the build, the server, with their tests beside them.
- `src/e2e/`: the Playwright smoke (headless Chromium for the games, headless WebKit at 402 × 874 for the pages; `media.spec.ts` for every library).
- `src/scripts/.kit/`, `src/test/.kit/`: repo-kit's tooling (lean layout); never edit by hand.

## Flow

Main only, one checkout, commits by pathspec, then `git pull --rebase origin main` and a plain `git push origin main`
through the pre-push gate (`AGENTS.md`). No pull requests.
