# The daily pin bump's commits run CI (PB)

> Written by: Claude

> **State:** ready for review, 2026-12-16. Agent-proposed (found during A14); one row, PB1, waits on Jake's go.

## Why

Agent-proposed, no ask. Found 2026-12-16 while closing A13 (Nalati V2)
and fixed in A14 (`4082b8f`): the Mossgate clean room re-cut its
trailers (its `badf747`, no 15 s cut), the daily bump moved the Mossgate
pin to `354d83a` (`6eca11d`, 12-09), and `media.spec.ts` "mossgate: its
media all answers" went red on main. Nobody saw it until the next human
push on 12-13 (`c59143a`), and it stayed red through 12-15 (`e6e4d06`)
and 12-16 (`2620aee`). The live Mossgate page had no hero trailer from
12-09 to 12-16.

The cause: `.github/workflows/pin-bump.yml` pushes with the workflow's
own token, and such a push starts no other workflow (its own header says
so). It calls `deploy.yml` by hand
(`uses: ./.github/workflows/deploy.yml` with `ref: main`), but never
`ci.yml`. So a pin bump is booted headless (`src/tools/boot.ts`) and
nothing else: no `media.spec.ts`, no `takes.spec.ts`, no unit tests
against the new library.

## Context a fresh executor needs

Surveyed 2026-12-16 at `4082b8f`:

1. `.github/workflows/pin-bump.yml`: job `bump` sets output `bumped`;
   job `deploy` (`needs: bump`,
   `if: needs.bump.outputs.bumped == 'true'`) calls `deploy.yml` with
   `ref: main`, `secrets: inherit`.
2. `.github/workflows/deploy.yml`: the pattern to copy. It has
   `workflow_call` with input `ref` (default `main`), and its checkout
   reads `ref: ${{ inputs.ref || github.sha }}`.
3. `.github/workflows/ci.yml`: `on: push (main), pull_request`; two
   jobs, `check` (line 16) and `e2e` (line 67), each with a plain
   `actions/checkout` (no `ref`); workflow-level
   `concurrency: group: ci-${{ github.ref }}`,
   `cancel-in-progress: true`.

## Rows

| Row | Work                                 | Done when     | State |
|-----|--------------------------------------|---------------|-------|
| PB1 | pin-bump calls ci.yml on its commits | see PB1 below | open  |

### PB1

- **Work.** `ci.yml` gains `workflow_call` with a `ref` input (default
  `main`); both checkouts read `ref: ${{ inputs.ref || github.sha }}`.
  Its concurrency group takes the ref too, so a called run neither
  cancels nor is cancelled by a push run on main (for example
  `ci-${{ inputs.ref && 'pin-bump' || github.ref }}`). `pin-bump.yml`
  gains a job `ci`: `needs: bump`, the same `if`,
  `uses: ./.github/workflows/ci.yml`, `with: ref: main`,
  `permissions: contents: read`.
- **Done when.** A `gh workflow run pin-bump.yml` that bumps a pin shows
  `ci / check` and `ci / e2e` in that run, on the bumped commit, green;
  a push to main during it does not cancel it. With no bump, the `ci`
  job is skipped.

## Seams

- Main only (D36), no worktree. PB1 owns `.github/workflows/ci.yml` and
  `.github/workflows/pin-bump.yml`; no live plan touches them
  (`docs/plans-jake/` holds only the done trailer plan).
- Nothing must land before it. It needs a day with a bump to verify, or
  a manual run right after a clean room's main moves.

## Verification

- Live: the pin-bump run's page lists the `ci` jobs, green, on the
  bump's SHA (`gh run view <id>`).
- Red path: the same mistake as 12-13 (a clean room whose library the
  site can't read) turns that pin-bump run red the day it lands, not at
  the next human push.

## Sync

- `docs/dev.md`: the pin-bump paragraph ("It commits moved pins to main
  and calls the deploy") adds "and CI".
- PRD, `docs/decisions.md`: none; this repo has neither.
- `AGENTS.md` agent section: none; the rule "if main's CI goes red,
  whoever pushed last fixes it" still holds, the bot is just seen
  sooner.

## Open decisions for Jake

- **Should the deploy wait for CI?** Today the bump deploys right after
  the boot. With `deploy` `needs: [bump, ci]`, a bump that breaks the
  site's tests is pinned on main but not deployed. Recommendation: no,
  not in PB1. A red `media.spec.ts` usually means a missing trailer or
  tile, not a broken game, and holding the deploy would also hold back
  every other zone's new build. Run CI beside the deploy and fix
  forward, as on a human push.
