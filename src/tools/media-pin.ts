// A zone's media library at its pin (SHOWCASE-MEDIA SM2): `docs/media/` exported with `git archive` from the same
// bare clone pins.ts builds the game from, read once per pin and cached beside the game's build. A pin bump moves the
// game and its media together; a room with no `docs/media/` yet has no library.
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { readLibrary } from './library.ts'
import { DEFAULT_CACHE, ensureCommit, git, repoUrl } from './pins.ts'
import { run } from './run.ts'

import type { Library } from './media.ts'
import type { PlayableZone } from './zones.ts'

const MEDIA_DIR = 'docs/media'
const LIBRARY_FILE = 'library.json'
// 4: a cut's `-web` copy plays on a press and its `-loop` copy loops (A17).
const LIBRARY_VERSION = 4
const JSON_INDENT = 2

/** A zone's media at its pin: the library, the files it shows, and the folder they sit in (`<dir>/<file>`). */
interface PinnedMedia {
  readonly library: Library
  readonly files: readonly string[]
  readonly dir: string
}

interface Cached {
  readonly version: number
  readonly library?: Library
  readonly files?: readonly string[]
}

function isCached(value: unknown): value is Cached {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === LIBRARY_VERSION
  )
}

async function readCache(file: string): Promise<Cached | undefined> {
  try {
    await access(file)
  } catch {
    return undefined
  }
  const cached: unknown = JSON.parse(await readFile(file, 'utf8'))
  return isCached(cached) ? cached : undefined
}

/** Exports `docs/media/` at `sha` into `out`; false when the commit has none. */
async function exportMedia(
  gitDir: string,
  sha: string,
  out: string,
): Promise<boolean> {
  if ((await git(gitDir, 'ls-tree', '--name-only', sha, MEDIA_DIR)) === '') {
    return false
  }
  const tar = `${out}.tar`
  await rm(out, { recursive: true, force: true })
  await mkdir(out, { recursive: true })
  await git(gitDir, 'archive', '--format=tar', '-o', tar, sha, MEDIA_DIR)
  await run('tar', ['-xf', tar, '-C', out])
  await rm(tar)
  return true
}

/** Exports and reads the zone's library at its pin, and caches what it read. */
async function freshMedia(
  zone: PlayableZone,
  cache: string,
  work: string,
): Promise<Cached> {
  const gitDir = path.join(cache, zone.slug, 'repo.git')
  const target = {
    url: repoUrl(zone.repo),
    slug: zone.slug,
    sha: zone.pin,
    cache,
  }
  await ensureCommit(target, gitDir)
  const read = (await exportMedia(gitDir, zone.pin, work))
    ? await readLibrary(path.join(work, MEDIA_DIR))
    : undefined
  const cached: Cached = { version: LIBRARY_VERSION, ...read }
  await mkdir(work, { recursive: true })
  await writeFile(
    path.join(work, LIBRARY_FILE),
    `${JSON.stringify(cached, undefined, JSON_INDENT)}\n`,
  )
  return cached
}

/** The zone's media library at its pin, exported and read once per pin; undefined when the room has none. */
async function mediaAt(
  zone: PlayableZone,
  cache = DEFAULT_CACHE,
): Promise<PinnedMedia | undefined> {
  const work = path.join(cache, zone.slug, zone.pin, 'media')
  const cached =
    (await readCache(path.join(work, LIBRARY_FILE))) ??
    (await freshMedia(zone, cache, work))
  return cached.library === undefined || cached.files === undefined
    ? undefined
    : {
        library: cached.library,
        files: cached.files,
        dir: path.join(work, MEDIA_DIR),
      }
}

export { mediaAt }
export type { PinnedMedia }
