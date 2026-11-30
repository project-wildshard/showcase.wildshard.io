# Developing showcase.wildshard.io

> Written by: Claude

> **State:** living doc, 2026-11-29 (meta showcase plan SC1). The repo holds one empty page; the plan's later rows
> add the zone manifest, the pinned clean room builds, the Worker and the deploy.

## What this is

A sister site to wildshard.io (J542) that shows every zone's clean room game, each playable in the browser, with a
placeholder card for each zone whose game isn't built yet. The plan is meta's
`docs/plans/2026-11-29-opus-showcase-site-PLAN.md` (or `project/archive/` once it closes).

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Installs and points git at `.githooks`. |
| `pnpm build` | Copies `src/site/` to `dist/site/`. |
| `pnpm check` | Everything the push gate runs: pins, types, lint, format, tests, agent files. |
| `pnpm fix` | Lint fixes, then formats `src/`. |

## Layout

- `src/site/`: the pages.
- `src/tools/`: the build, with its tests beside it.
- `src/scripts/.kit/`, `src/test/.kit/`: repo-kit's tooling (lean layout); never edit by hand.

## Flow

Main only, one checkout, commits by pathspec, then `git pull --rebase origin main` and a plain `git push origin main`
through the pre-push gate (`AGENTS.md`). No pull requests.
