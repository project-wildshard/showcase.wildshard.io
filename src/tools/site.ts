// The showcase site's build (meta showcase plan SC4 to SC6): src/site/public/ as is, the home page and one page per
// zone rendered from src/zones.json, and each playable zone's game built at its pin and copied to /<slug>/.
// `node src/tools/site.ts` builds into dist/site/.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { writeClient } from './client.ts'
import { mediaAt } from './media-pin.ts'
import { homePage, zonePage } from './pages.ts'
import { buildPin } from './pins.ts'
import {
  checkLimits,
  mediaBase,
  MIB,
  publishMedia,
  writeHeaders,
} from './publish.ts'
import { trailerAt, trailerPaths } from './trailer.ts'
import { isPlayable, loadZones, ROOT } from './zones.ts'

import type { PinnedMedia } from './media-pin.ts'
import type { ZoneView } from './pages.ts'
import type { PinnedBuild } from './pins.ts'
import type { Limits } from './publish.ts'
import type { Trailer } from './trailer.ts'
import type { PlayableZone, Zone } from './zones.ts'

const PUBLIC = path.join(ROOT, 'src', 'site', 'public')
const FRAMES = path.join(PUBLIC, 'frames')
const OUT = path.join(ROOT, 'dist', 'site')
const ARGV_SCRIPT = 1
const JSON_INDENT = 2

type BuildGame = (zone: PlayableZone) => Promise<PinnedBuild>
type ReadMedia = (zone: PlayableZone) => Promise<PinnedMedia | undefined>
type ReadTrailer = () => Promise<Trailer | undefined>

interface BuildOptions {
  readonly out?: string
  readonly zones?: readonly Zone[]
  /** Builds one zone's game; the default builds it at its pin. Tests pass a fake. */
  readonly buildGame?: BuildGame
  /** Reads one zone's media library; the default reads it at its pin. Tests pass a fake. */
  readonly readMedia?: ReadMedia
  /** The Worker's limits the build is held to; tests pass small ones. */
  readonly limits?: Limits
  /** The home page's trailer; the default fetches the pinned release (src/trailer.json). Tests pass a fake. */
  readonly readTrailer?: ReadTrailer
}

/** What one zone brings to the build: its game and its media library, each when it has one. */
interface Built {
  readonly game?: PinnedBuild
  readonly media?: PinnedMedia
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

async function viewOf(zone: Zone, built: Readonly<Built>): Promise<ZoneView> {
  const frames = await framesOf(zone.slug)
  const { game, media } = built
  if (game !== undefined) {
    const view = { zone, frames, facts: game, description: game.description }
    return media === undefined
      ? view
      : {
          ...view,
          media: {
            library: media.library,
            base: mediaBase(zone.slug, game.pin),
          },
        }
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

/** Writes one zone's page, and copies its game to /<slug>/ and its media under /media/, when it has them. */
async function writeZone(
  out: string,
  view: ZoneView,
  built: Readonly<Built>,
): Promise<void> {
  await writePage(
    path.join(out, 'zone', view.zone.slug, 'index.html'),
    zonePage(view),
  )
  if (built.game !== undefined) {
    await cp(built.game.dir, path.join(out, view.zone.slug), {
      recursive: true,
    })
  }
  if (built.media !== undefined && view.media !== undefined) {
    await publishMedia(out, view.media.base, built.media)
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

/** The trailer's two files at their site paths under `out`; undefined when there is no trailer. */
async function writeTrailer(
  out: string,
  trailer: Trailer | undefined,
): Promise<ReturnType<typeof trailerPaths> | undefined> {
  if (trailer === undefined) {
    return undefined
  }
  const links = trailerPaths(trailer)
  const dir = path.join(out, path.dirname(links.video))
  await mkdir(dir, { recursive: true })
  await cp(trailer.video, path.join(out, links.video))
  await cp(trailer.poster, path.join(out, links.poster))
  return links
}

/** A fresh `out` holding the public files, the trailer, the home page and /version.json. */
async function writeTop(
  out: string,
  views: readonly ZoneView[],
  trailer: Trailer | undefined,
): Promise<void> {
  await rm(out, { recursive: true, force: true })
  await cp(PUBLIC, out, { recursive: true })
  const links = await writeTrailer(out, trailer)
  await writePage(path.join(out, 'index.html'), homePage(views, links))
  await writePage(path.join(out, 'version.json'), versionJson(views))
  await writeHeaders(out)
  await writeClient(out)
}

/** One zone's game and media; a placeholder has neither. Games build first, so a fresh cache clones once. */
async function buildZone(
  zone: Zone,
  buildGame: BuildGame,
  readMedia: ReadMedia,
): Promise<Built> {
  if (!isPlayable(zone)) {
    return {}
  }
  const game = await buildGame(zone)
  const media = await readMedia(zone)
  return media === undefined ? { game } : { game, media }
}

/** Builds the site into `out` and returns each zone's view; fails when the site passes the Worker's limits. */
async function build(options: BuildOptions = {}): Promise<readonly ZoneView[]> {
  const out = options.out ?? OUT
  const zones = options.zones ?? (await loadZones())
  const built = await Promise.all(
    zones.map(
      async (zone): Promise<Built> =>
        await buildZone(
          zone,
          options.buildGame ?? buildPin,
          options.readMedia ?? mediaAt,
        ),
    ),
  )
  const views = await Promise.all(
    zones.map(
      async (zone, index): Promise<ZoneView> =>
        await viewOf(zone, built[index] ?? {}),
    ),
  )
  const trailer = await (options.readTrailer ?? trailerAt)()
  await writeTop(out, views, trailer)
  await Promise.all(
    views.map(async (view, index): Promise<void> => {
      await writeZone(out, view, built[index] ?? {})
    }),
  )
  await checkLimits(out, options.limits)
  return views
}

if (process.argv[ARGV_SCRIPT] === import.meta.filename) {
  const views = await build()
  const playable = views.filter(
    (view): boolean => view.facts !== undefined,
  ).length
  const libraries = views.filter(
    (view): boolean => view.media !== undefined,
  ).length
  const totals = await checkLimits(OUT)
  process.stdout.write(
    `site: ${String(views.length)} zones, ${String(playable)} games, ${String(libraries)} media libraries, ${String(totals.files)} files, ${String(Math.round(totals.bytes / MIB))} MiB, into ${OUT}\n`,
  )
}

export { build, framesOf, OUT, PUBLIC }
export type { BuildGame, BuildOptions, ReadMedia }
