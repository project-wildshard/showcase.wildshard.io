// Publishing each zone's media library beside its game (SHOWCASE-MEDIA SM3). Files go to
// /media/<slug>/<pin7>/<path>, so the pin is in every URL and the Worker may serve them as immutable. The Worker's
// static assets take at most 25 MiB a file and 20,000 files a version: the build fails on either, naming what broke.
import { cp, mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { PinnedMedia } from './media-pin.ts'

const SHORT_SHA = 7
const START = 0
const ONE = 1
const MIB = 1_048_576
const MAX_FILE_MIB = 25
/** Workers static assets: the most bytes one file may have and the most files one version may hold. */
const LIMITS = { fileBytes: MAX_FILE_MIB * MIB, files: 20_000 } as const
const HEADERS = `# Media paths carry the pin, so a file under them never changes (SHOWCASE-MEDIA SM3).
/media/*
  Cache-Control: public, max-age=31536000, immutable
`

interface Limits {
  readonly fileBytes: number
  readonly files: number
}

interface Totals {
  readonly files: number
  readonly bytes: number
}

/** The URL folder a zone's media is served from, with a trailing slash. */
function mediaBase(slug: string, pin: string): string {
  return `/media/${slug}/${pin.slice(START, SHORT_SHA)}/`
}

/** Copies every file the library shows to `out` + its media base. */
async function publishMedia(
  out: string,
  base: string,
  media: Readonly<PinnedMedia>,
): Promise<void> {
  const target = path.join(out, ...base.split('/'))
  await Promise.all(
    media.files.map(async (file): Promise<void> => {
      const to = path.join(target, file)
      await mkdir(path.dirname(to), { recursive: true })
      await cp(path.join(media.dir, file), to)
    }),
  )
}

async function writeHeaders(out: string): Promise<void> {
  await writeFile(path.join(out, '_headers'), HEADERS)
}

/** Every file under `dir`, with its size. */
async function sizes(dir: string): Promise<ReadonlyMap<string, number>> {
  const names = await readdir(dir, { recursive: true })
  const found = await Promise.all(
    names.map(async (name): Promise<readonly [string, number]> => {
      const info = await stat(path.join(dir, name))
      return [name, info.isFile() ? info.size : -ONE]
    }),
  )
  return new Map(found.filter(([, bytes]): boolean => bytes >= START))
}

/** Each file over `cap` bytes, with its size. */
function oversized(
  files: ReadonlyMap<string, number>,
  cap: number,
): readonly string[] {
  const over: string[] = []
  for (const [file, bytes] of files) {
    if (bytes > cap) {
      over.push(`${file} (${String(Math.ceil(bytes / MIB))} MiB)`)
    }
  }
  return over
}

/** Each file the library shows that is over the Worker's cap a file, with its size; a pin bump refuses a pin with any. */
async function oversizedMedia(
  media: Readonly<PinnedMedia>,
  limits: Readonly<Limits> = LIMITS,
): Promise<readonly string[]> {
  const found = await Promise.all(
    media.files.map(async (file): Promise<readonly [string, number]> => {
      const info = await stat(path.join(media.dir, file))
      return [file, info.size]
    }),
  )
  return oversized(new Map(found), limits.fileBytes)
}

/** Fails when a file under `dir` or the number of files passes the Worker's limits; else the totals. */
async function checkLimits(
  dir: string,
  limits: Readonly<Limits> = LIMITS,
): Promise<Totals> {
  const files = await sizes(dir)
  const over = oversized(files, limits.fileBytes)
  if (over.length > START) {
    throw new Error(
      `over the Worker's ${String(limits.fileBytes / MIB)} MiB a file: ${over.join(', ')}`,
    )
  }
  if (files.size > limits.files) {
    throw new Error(
      `${String(files.size)} files, over the Worker's ${String(limits.files)} a version`,
    )
  }
  const bytes = [...files.values()].reduce(
    (sum, each): number => sum + each,
    START,
  )
  return { files: files.size, bytes }
}

export {
  checkLimits,
  LIMITS,
  mediaBase,
  MIB,
  oversizedMedia,
  publishMedia,
  writeHeaders,
}
export type { Limits, Totals }
