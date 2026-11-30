// The showcase site's build (meta showcase plan SC4 to SC6): src/site/public/ as is, the home page and one page per
// zone rendered from src/zones.json, and each playable zone's game built at its pin and copied to /<slug>/.
// `node src/tools/site.ts` builds into dist/site/.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { homePage, zonePage } from './pages.ts'
import { buildPin } from './pins.ts'
import { isPlayable, loadZones, ROOT } from './zones.ts'

import type { ZoneView } from './pages.ts'
import type { PinnedBuild } from './pins.ts'
import type { PlayableZone, Zone } from './zones.ts'

const PUBLIC = path.join(ROOT, 'src', 'site', 'public')
const FRAMES = path.join(PUBLIC, 'frames')
const OUT = path.join(ROOT, 'dist', 'site')
const ARGV_SCRIPT = 1
const JSON_INDENT = 2

type BuildGame = (zone: PlayableZone) => Promise<PinnedBuild>

interface BuildOptions {
  readonly out?: string
  readonly zones?: readonly Zone[]
  /** Builds one zone's game; the default builds it at its pin. Tests pass a fake. */
  readonly buildGame?: BuildGame
}

async function listFrames(): Promise<readonly string[]> {
  try {
    return await readdir(FRAMES)
  } catch {
    return []
  }
}

/** A zone's frames, `<slug>.jpg` first, then `<slug>-<name>.jpg` by name. */
async function framesOf(slug: string): Promise<readonly string[]> {
  const lead = `${slug}.jpg`
  const names = await listFrames()
  const rest = names
    .filter(
      (name): boolean => name.startsWith(`${slug}-`) && name.endsWith('.jpg'),
    )
    .toSorted()
  return names.includes(lead) ? [lead, ...rest] : rest
}

async function viewOf(
  zone: Zone,
  game: PinnedBuild | undefined,
): Promise<ZoneView> {
  const frames = await framesOf(zone.slug)
  if (game !== undefined) {
    return { zone, frames, facts: game, description: game.description }
  }
  if (zone.description === undefined) {
    throw new Error(`${zone.slug}: no build and no description file`)
  }
  return {
    zone,
    frames,
    description: await readFile(path.join(ROOT, zone.description), 'utf8'),
  }
}

async function writePage(file: string, html: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, html)
}

/** Writes one zone's page and copies its game, when it has one, to /<slug>/. */
async function writeZone(
  out: string,
  view: ZoneView,
  game: PinnedBuild | undefined,
): Promise<void> {
  await writePage(
    path.join(out, 'zone', view.zone.slug, 'index.html'),
    zonePage(view),
  )
  if (game !== undefined) {
    await cp(game.dir, path.join(out, view.zone.slug), { recursive: true })
  }
}

/** /version.json: each playable zone's pin, so a deploy check can tell this build is the live one. */
function versionJson(views: readonly ZoneView[]): string {
  const pins = Object.fromEntries(
    views.flatMap((view): [string, string][] =>
      view.facts === undefined ? [] : [[view.zone.slug, view.facts.pin]],
    ),
  )
  return `${JSON.stringify({ pins }, undefined, JSON_INDENT)}\n`
}

/** A fresh `out` holding the public files, the home page and /version.json. */
async function writeTop(
  out: string,
  views: readonly ZoneView[],
): Promise<void> {
  await rm(out, { recursive: true, force: true })
  await cp(PUBLIC, out, { recursive: true })
  await writePage(path.join(out, 'index.html'), homePage(views))
  await writePage(path.join(out, 'version.json'), versionJson(views))
}

/** Builds the site into `out` and returns each zone's view. */
async function build(options: BuildOptions = {}): Promise<readonly ZoneView[]> {
  const out = options.out ?? OUT
  const zones = options.zones ?? (await loadZones())
  const buildGame = options.buildGame ?? buildPin
  const games = await Promise.all(
    zones.map(async (zone): Promise<PinnedBuild | undefined> =>
      isPlayable(zone) ? await buildGame(zone) : undefined,
    ),
  )
  const views = await Promise.all(
    zones.map(
      async (zone, index): Promise<ZoneView> =>
        await viewOf(zone, games[index]),
    ),
  )
  await writeTop(out, views)
  await Promise.all(
    views.map(async (view, index): Promise<void> => {
      await writeZone(out, view, games[index])
    }),
  )
  return views
}

if (process.argv[ARGV_SCRIPT] === import.meta.filename) {
  const views = await build()
  const playable = views.filter(
    (view): boolean => view.facts !== undefined,
  ).length
  process.stdout.write(
    `site: ${String(views.length)} zones, ${String(playable)} games, into ${OUT}\n`,
  )
}

export { build, framesOf, OUT, PUBLIC }
export type { BuildGame, BuildOptions }
