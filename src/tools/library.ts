// Reads one exported media library from disk (SHOWCASE-MEDIA SM2): the sections the top README lists, each item's
// stills and clips with their sizes, the trailer cuts, and the list of files the site publishes. Only files inside
// `docs/media/` that a README shows are kept.
import { access, readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { sizeOf } from './image-size.ts'
import {
  blocksOf,
  captionOf,
  introOf,
  listedSections,
  refsOf,
  resolveRef,
  slugOf,
  titleOf,
  trailerTextOf,
} from './media.ts'
import { loopOf, mainOf, pressOf, reelsOf } from './trailers.ts'

import type {
  Block,
  Clip,
  Cut,
  Item,
  Library,
  Ref,
  Section,
  Still,
  Trailer,
} from './media.ts'
import type { Shapes } from './trailers.ts'

const NONE = 0
const STILL = /\.(?:jpe?g|png|webp)$/iu
const VIDEO = /\.mp4$/iu
const FIRST_SECTIONS: readonly string[] = ['golden', 'clips']
const LATER = 99

async function exists(file: string): Promise<boolean> {
  try {
    await access(file)
    return true
  } catch {
    return false
  }
}

/** One library folder on disk, and every file of it the library shows. */
class Reader {
  public readonly files = new Set<string>()
  readonly #root: string

  public constructor(root: string) {
    this.#root = root
  }

  public async text(file: string): Promise<string | undefined> {
    const full = path.join(this.#root, file)
    return (await exists(full)) ? await readFile(full, 'utf8') : undefined
  }

  /** The still at `src`, or undefined when it is missing or not a picture. */
  public async still(src: string, alt: string): Promise<Still | undefined> {
    const full = path.join(this.#root, src)
    if (!STILL.test(src) || !(await exists(full))) {
      return undefined
    }
    const { width, height } = await sizeOf(full)
    if (width === NONE || height === NONE) {
      return undefined
    }
    this.files.add(src)
    return { src, width, height, alt }
  }

  public async video(src: string): Promise<string | undefined> {
    if (!VIDEO.test(src) || !(await exists(path.join(this.#root, src)))) {
      return undefined
    }
    this.files.add(src)
    return src
  }

  public async names(folder: string): Promise<readonly string[]> {
    try {
      const names = await readdir(path.join(this.#root, folder))
      return names.toSorted()
    } catch {
      return []
    }
  }
}

/** A portrait clip's landscape take (`x-p.mp4` beside `x-l.mp4` and `x-l.jpg`), which a README may leave unlisted. */
async function landscapeTake(
  reader: Reader,
  clip: Readonly<Clip>,
): Promise<readonly Clip[]> {
  if (!clip.video.endsWith('-p.mp4')) {
    return []
  }
  const base = clip.video.replace(/-p\.mp4$/u, '-l')
  const video = await reader.video(`${base}.mp4`)
  const poster =
    video === undefined
      ? undefined
      : await reader.still(`${base}.jpg`, `${clip.poster.alt}, landscape`)
  return video === undefined || poster === undefined ? [] : [{ video, poster }]
}

interface Pictures {
  readonly stills: readonly Still[]
  readonly clips: readonly Clip[]
}

const NOTHING: Pictures = { stills: [], clips: [] }

/** Where a reference is read: the library, and the README's folder inside it. */
interface Place {
  readonly reader: Reader
  readonly folder: string
}

/** A linked poster's clip and its landscape take, or nothing when the clip is missing. */
async function clipOf(
  { reader, folder }: Readonly<Place>,
  ref: string,
  poster: Readonly<Still>,
): Promise<Pictures> {
  const target = resolveRef(folder, ref)
  const video = target === undefined ? undefined : await reader.video(target)
  if (video === undefined) {
    return NOTHING
  }
  const clip = { video, poster }
  return { stills: [], clips: [clip, ...(await landscapeTake(reader, clip))] }
}

/** One reference read: a still, or a clip and its landscape take, or nothing. */
async function pictureOf(
  place: Readonly<Place>,
  ref: Readonly<Ref>,
  fallbackAlt: string,
): Promise<Pictures> {
  const { reader, folder } = place
  const src = resolveRef(folder, ref.src)
  const alt = ref.alt === '' ? fallbackAlt : ref.alt
  const still = src === undefined ? undefined : await reader.still(src, alt)
  if (still === undefined) {
    return NOTHING
  }
  return ref.video === undefined
    ? { stills: [still], clips: [] }
    : await clipOf(place, ref.video, still)
}

async function picturesOf(
  reader: Reader,
  folder: string,
  block: Readonly<Block>,
): Promise<Pictures> {
  const found: Pictures[] = []
  for (const ref of refsOf(block.lines.join('\n'))) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- one at a time keeps the README's order
    found.push(await pictureOf({ reader, folder }, ref, block.title))
  }
  return {
    stills: found.flatMap((each): readonly Still[] => each.stills),
    clips: found.flatMap((each): readonly Clip[] => each.clips),
  }
}

/** A section README's items, each with an anchor unique in the section. */
async function sectionItems(
  reader: Reader,
  key: string,
  markdown: string,
): Promise<readonly Item[]> {
  const items: Item[] = []
  const blocks = blocksOf(markdown).filter(
    (block): boolean => block.title.toLowerCase() !== 'contents',
  )
  for (const block of blocks) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- items keep the README's order
    const { stills, clips } = await picturesOf(reader, key, block)
    if (stills.length + clips.length > NONE) {
      const taken = items.filter(
        (item): boolean => item.id === slugOf(block.title),
      ).length
      const id =
        taken === NONE
          ? slugOf(block.title)
          : `${slugOf(block.title)}-${String(items.length)}`
      items.push({
        id,
        title: block.title,
        stills,
        clips,
        ...captionOf(block.lines),
      })
    }
  }
  return items
}

function rank(key: string): number {
  const at = FIRST_SECTIONS.indexOf(key)
  return at < NONE ? LATER : at
}

async function sectionOf(
  reader: Reader,
  key: string,
  blurb: string,
): Promise<readonly Section[]> {
  const markdown =
    key === 'trailer' ? undefined : await reader.text(`${key}/README.md`)
  if (markdown === undefined) {
    return []
  }
  const items = await sectionItems(reader, key, markdown)
  return items.length === NONE
    ? []
    : [{ key, title: titleOf(markdown, key), blurb, items }]
}

/** One file of a cut with the cut's own poster, which its web and loop copies share. */
async function cutOf(reader: Reader, file: string): Promise<Cut | undefined> {
  const video = await reader.video(file)
  if (video === undefined) {
    return undefined
  }
  const poster = await reader.still(
    file.replace(/(?:-web|-loop)?\.mp4$/u, '-poster.jpg'),
    'Trailer poster',
  )
  return poster === undefined ? { video } : { video, poster }
}

async function trailerOf(reader: Reader, files: Shapes): Promise<Trailer> {
  const trailer: Record<string, Cut> = {}
  for (const [shape, name] of Object.entries(files)) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- two files at most
    const cut = await cutOf(reader, `trailer/${name}`)
    if (cut !== undefined) {
      trailer[shape] = cut
    }
  }
  return trailer
}

async function sectionsOf(
  reader: Reader,
  top: string,
): Promise<readonly Section[]> {
  const sections: Section[] = []
  for (const { key, blurb } of listedSections(top)) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- sections keep the table's order
    sections.push(...(await sectionOf(reader, key, blurb)))
  }
  return sections.toSorted((one, two): number => rank(one.key) - rank(two.key))
}

async function trailersOf(
  reader: Reader,
): Promise<Pick<Library, 'short' | 'long' | 'cuts' | 'trailerText'>> {
  const readme = (await reader.text('trailer/README.md')) ?? ''
  const reels = reelsOf(await reader.names('trailer'), readme)
  const main = mainOf(reels)
  const short = await trailerOf(reader, loopOf(reels))
  const long = await trailerOf(reader, pressOf(main))
  const text =
    main === undefined ? undefined : trailerTextOf(readme, main.seconds)
  const cuts = reels.length
  return text === undefined
    ? { short, long, cuts }
    : { short, long, cuts, trailerText: text }
}

/** Reads the library at `root` (the folder holding `docs/media/`'s files), or undefined without one. */
async function readLibrary(
  root: string,
): Promise<{ library: Library; files: readonly string[] } | undefined> {
  const reader = new Reader(root)
  const top = await reader.text('README.md')
  if (top === undefined) {
    return undefined
  }
  const sections = await sectionsOf(reader, top)
  const trailers = await trailersOf(reader)
  const library: Library = { intro: introOf(top), sections, ...trailers }
  return { library, files: [...reader.files].toSorted() }
}

export { readLibrary }
