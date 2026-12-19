// The home page's trailer (SITE-TRAILER ST2): the 60 s reel of eight worlds, too big for git (blobs over 1 MB are refused),
// so a release asset of this repo pinned by tag and sha256 in src/trailer.json. Each file downloads once into the
// pin cache and is checked against its hash; a mismatch fails the build. The site serves it under
// /media/trailer/<id>/, where the Worker answers byte ranges and the hash in the path makes it safe to cache for good.
import { createHash } from 'node:crypto'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { DEFAULT_CACHE } from './pins.ts'

const MANIFEST = path.join(import.meta.dirname, '..', 'trailer.json')
const RELEASES =
  'https://github.com/project-wildshard/showcase.wildshard.io/releases/download'
const ID_LENGTH = 12
const START = 0

/** The manifest in src/trailer.json: the release that holds the trailer and the sha256 of each file. */
interface TrailerManifest {
  readonly tag: string
  readonly video: string
  readonly poster: string
  readonly sha256: { readonly video: string; readonly poster: string }
}

/** The trailer on disk: its two files, and the id its site path carries. */
interface Trailer {
  readonly id: string
  readonly video: string
  readonly poster: string
}

/** Fetches a URL's bytes; tests pass a fake so no test touches the network. */
type Download = (url: string) => Promise<Uint8Array>

interface TrailerOptions {
  readonly manifest?: TrailerManifest
  readonly cache?: string
  readonly download?: Download
}

function isManifest(value: unknown): value is TrailerManifest {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const { tag, video, poster, sha256 } = value as Partial<
    Record<keyof TrailerManifest, unknown>
  >
  return (
    typeof tag === 'string' &&
    typeof video === 'string' &&
    typeof poster === 'string' &&
    typeof sha256 === 'object' &&
    sha256 !== null &&
    'video' in sha256 &&
    typeof sha256.video === 'string' &&
    'poster' in sha256 &&
    typeof sha256.poster === 'string'
  )
}

async function readManifest(): Promise<TrailerManifest> {
  const value: unknown = JSON.parse(await readFile(MANIFEST, 'utf8'))
  if (!isManifest(value)) {
    throw new Error(
      `trailer: ${MANIFEST} is not { tag, video, poster, sha256: { video, poster } }`,
    )
  }
  return value
}

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a byte buffer is a live handle
function hashOf(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url, {
    headers: { 'user-agent': 'WildshardAgent/1 (showcase-build)' },
  })
  if (!response.ok) {
    throw new Error(`trailer: ${url} answered ${String(response.status)}`)
  }
  return new Uint8Array(await response.arrayBuffer())
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file)
    return true
  } catch {
    return false
  }
}

/** One release file in the cache, downloaded when missing or changed, and always checked against its hash. */
async function ensureFile(
  target: {
    readonly url: string
    readonly file: string
    readonly hash: string
  },
  download: Download,
): Promise<void> {
  if (
    (await exists(target.file)) &&
    hashOf(await readFile(target.file)) === target.hash
  ) {
    return
  }
  const bytes = await download(target.url)
  const got = hashOf(bytes)
  if (got !== target.hash) {
    throw new Error(
      `trailer: ${target.url} has sha256 ${got}, src/trailer.json pins ${target.hash}`,
    )
  }
  await mkdir(path.dirname(target.file), { recursive: true })
  await writeFile(target.file, bytes)
}

/** The pinned trailer, fetched into the cache once and checked; its id is the start of the video's hash. */
async function trailerAt(options: TrailerOptions = {}): Promise<Trailer> {
  const manifest = options.manifest ?? (await readManifest())
  const download = options.download ?? fetchBytes
  const dir = path.join(options.cache ?? DEFAULT_CACHE, 'trailer', manifest.tag)
  const video = path.join(dir, manifest.video)
  const poster = path.join(dir, manifest.poster)
  const base = `${RELEASES}/${manifest.tag}`
  await ensureFile(
    {
      url: `${base}/${manifest.video}`,
      file: video,
      hash: manifest.sha256.video,
    },
    download,
  )
  await ensureFile(
    {
      url: `${base}/${manifest.poster}`,
      file: poster,
      hash: manifest.sha256.poster,
    },
    download,
  )
  return { id: manifest.sha256.video.slice(START, ID_LENGTH), video, poster }
}

/** Where the trailer's files sit on the site. */
function trailerPaths(trailer: Trailer): {
  readonly video: string
  readonly poster: string
} {
  const dir = `/media/trailer/${trailer.id}`
  return {
    video: `${dir}/${path.basename(trailer.video)}`,
    poster: `${dir}/${path.basename(trailer.poster)}`,
  }
}

export { trailerAt, trailerPaths }
export type { Download, Trailer, TrailerManifest }
