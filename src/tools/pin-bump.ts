// The daily pin bump (meta showcase plan SC8, J542 (6)). For each playable zone: read its clean room's main; when it
// moved, build the new commit and boot it headless; on a clean boot move the zone's pin in src/zones.json, on a boot
// error leave the pin and say why. `.github/workflows/pin-bump.yml` runs it daily, then commits and redeploys.
// `node src/tools/pin-bump.ts [--write] [--summary <file>]` prints one line per zone; --write saves src/zones.json.
import { appendFile, readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'

import { bootBuild } from './boot.ts'
import { buildAt, DEFAULT_CACHE, headOf, repoUrl } from './pins.ts'
import { isPlayable, MANIFEST, parseZones } from './zones.ts'

import type { PinnedBuild } from './pins.ts'
import type { PlayableZone } from './zones.ts'

const ARGV_SCRIPT = 1
const JSON_INDENT = 2
const SHORT_SHA = 7
const START = 0

/** The three steps a bump takes; the CLI uses the real ones, the tests a made-up repo and a fake boot. */
interface BumpSteps {
  readonly head: (zone: PlayableZone) => Promise<string>
  readonly build: (zone: PlayableZone, sha: string) => Promise<PinnedBuild>
  readonly boot: (
    build: PinnedBuild,
    zone: PlayableZone,
  ) => Promise<readonly string[]>
}

interface BumpResult {
  readonly slug: string
  readonly from: string
  readonly to: string
  readonly outcome: 'current' | 'bumped' | 'refused'
  /** Why a bump was refused: the build or boot errors. */
  readonly reason?: string
}

function short(sha: string): string {
  return sha.slice(START, SHORT_SHA)
}

/** Builds and boots `sha` of the zone; the errors, or none for a clean boot. */
async function tryCommit(
  zone: PlayableZone,
  sha: string,
  steps: BumpSteps,
): Promise<readonly string[]> {
  try {
    const built = await steps.build(zone, sha)
    return await steps.boot(built, zone)
  } catch (error) {
    return [`build: ${error instanceof Error ? error.message : String(error)}`]
  }
}

/** Checks one zone's main and decides its pin. */
async function bumpZone(
  zone: PlayableZone,
  steps: BumpSteps,
): Promise<BumpResult> {
  const head = await steps.head(zone)
  if (head === zone.pin) {
    return { slug: zone.slug, from: zone.pin, to: head, outcome: 'current' }
  }
  const errors = await tryCommit(zone, head, steps)
  if (errors.length > START) {
    return {
      slug: zone.slug,
      from: zone.pin,
      to: head,
      outcome: 'refused',
      reason: errors.join('; '),
    }
  }
  return { slug: zone.slug, from: zone.pin, to: head, outcome: 'bumped' }
}

/** The manifest's text with every bumped zone's pin moved (JSON with two-space indent, as oxfmt lays it out). */
function applyBumps(source: string, results: readonly BumpResult[]): string {
  const moved = new Map(
    results
      .filter((result): boolean => result.outcome === 'bumped')
      .map((result): [string, string] => [result.slug, result.to]),
  )
  const parsed: unknown = JSON.parse(source)
  const repinned = JSON.stringify(
    parsed,
    function repin(this: unknown, key: string, value: unknown): unknown {
      if (
        key !== 'pin' ||
        typeof this !== 'object' ||
        this === null ||
        !('slug' in this)
      ) {
        return value
      }
      return moved.get(String(this.slug)) ?? value
    },
    JSON_INDENT,
  )
  return `${repinned}\n`
}

function describe(result: BumpResult): string {
  switch (result.outcome) {
    case 'current': {
      return `${result.slug}: current at ${short(result.from)}`
    }
    case 'bumped': {
      return `${result.slug}: bumped ${short(result.from)} -> ${short(result.to)} (clean boot)`
    }
    case 'refused': {
      return `${result.slug}: kept ${short(result.from)}; ${short(result.to)} refused: ${result.reason ?? ''}`
    }
    default: {
      return result.slug
    }
  }
}

/** Runs the bump over every playable zone in the manifest text; returns the results and the new manifest text. */
async function bumpAll(
  source: string,
  steps: BumpSteps,
): Promise<{ results: readonly BumpResult[]; manifest: string }> {
  const zones = parseZones(source).filter((zone): zone is PlayableZone =>
    isPlayable(zone),
  )
  const results: BumpResult[] = []
  // One zone at a time: each boot is a browser with a WebGL game in it.
  for (const zone of zones) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- boots run one at a time on purpose (GPU, memory)
    results.push(await bumpZone(zone, steps))
  }
  return { results, manifest: applyBumps(source, results) }
}

const REAL_STEPS: BumpSteps = {
  head: async (zone: PlayableZone): Promise<string> =>
    await headOf(repoUrl(zone.repo)),
  build: async (zone: PlayableZone, sha: string): Promise<PinnedBuild> =>
    await buildAt({
      url: repoUrl(zone.repo),
      slug: zone.slug,
      sha,
      cache: DEFAULT_CACHE,
    }),
  boot: async (
    built: PinnedBuild,
    zone: PlayableZone,
  ): Promise<readonly string[]> => await bootBuild(built.dir, zone.slug),
}

if (process.argv[ARGV_SCRIPT] === import.meta.filename) {
  const { values } = parseArgs({
    options: { write: { type: 'boolean' }, summary: { type: 'string' } },
  })
  const { results, manifest } = await bumpAll(
    await readFile(MANIFEST, 'utf8'),
    REAL_STEPS,
  )
  const lines = results.map((result): string => describe(result))
  process.stdout.write(`${lines.join('\n')}\n`)
  if (values.write === true) {
    await writeFile(MANIFEST, manifest)
  }
  if (values.summary !== undefined) {
    await appendFile(
      values.summary,
      `## Pin bump\n\n${lines.map((line): string => `- ${line}`).join('\n')}\n`,
    )
  }
}

export { applyBumps, bumpAll, bumpZone, describe }
export type { BumpResult, BumpSteps }
