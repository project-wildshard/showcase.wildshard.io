// A media library's README text (SHOWCASE-MEDIA SM2). Each clean room's `docs/media/` holds a top README (the game in
// one paragraph, a table of its sections) and one README per section, every picture inline under a `## <title>`
// heading with What, Where and Why bullets. These functions read that text; library.ts reads the files.
import path from 'node:path'

const NONE = 0
const ONE = 1
const CAPTION_KEYS = new Set(['what', 'where', 'why'])
const REF =
  /\[!\[(?<lalt>[^\]]*)\]\((?<lsrc>[^)\s]+)\)\]\((?<ltarget>[^)\s]+)\)|!\[(?<alt>[^\]]*)\]\((?<src>[^)\s]+)\)|<img\b[^>]*?\bsrc="(?<tag>[^"]+)"[^>]*>/gu
const BULLET =
  /^- (?:\*\*)?(?<key>What|Where|Why|Weak):(?:\*\*)?\s*(?<rest>.*)$/u
const TABLE_ROW =
  /^\|\s*\[[^\]]*\]\((?<link>[^)\s]+)\)\s*\|\s*(?<blurb>[^|]*?)\s*\|/gmu

/** A still picture: its path inside `docs/media/`, its size in pixels and its alt text. */
interface Still {
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: string
}

/** A silent clip with the still it shows before it plays. */
interface Clip {
  readonly video: string
  readonly poster: Still
}

interface Caption {
  readonly what?: string
  readonly where?: string
  readonly why?: string
}

/** One `## ` heading of a section README: its pictures and its caption. */
interface Item extends Caption {
  readonly id: string
  readonly title: string
  readonly stills: readonly Still[]
  readonly clips: readonly Clip[]
}

interface Section {
  /** The folder inside `docs/media/`, such as `golden` or `combat/elites`. */
  readonly key: string
  readonly title: string
  readonly blurb: string
  readonly items: readonly Item[]
}

/** One trailer cut in one shape. */
interface Cut {
  readonly video: string
  readonly poster?: Still
}

interface Trailer {
  readonly landscape?: Cut
  readonly portrait?: Cut
}

interface Library {
  /** "The game in one paragraph", as markdown. */
  readonly intro: string
  readonly sections: readonly Section[]
  /** The loop copy (else the shortest cut), which the site loops, and the main (else the longest) cut, its web copy
   * when it has one, which plays on a press. */
  readonly short: Trailer
  readonly long: Trailer
  /** How many trailers the library holds, each counted once over its shapes and copies; unset counts short and long. */
  readonly cuts?: number
  /** The first paragraph about the cut that plays on a press, when the trailer README has one. */
  readonly trailerText?: string
}

interface Block {
  readonly title: string
  readonly lines: readonly string[]
}

/** A picture a README shows: its alt text, its file and, for a linked poster, the clip it opens. */
interface Ref {
  readonly alt: string
  readonly src: string
  readonly video?: string
}

/** A heading's anchor: lower case words joined by dashes. */
function slugOf(title: string): string {
  const slug = title
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-|-$/gu, '')
  return slug === '' ? 'item' : slug
}

function decoded(ref: string): string | undefined {
  try {
    return decodeURIComponent(ref)
  } catch {
    return undefined
  }
}

/** A reference resolved against the README's folder, or undefined when it leaves `docs/media/`. */
function resolveRef(folder: string, ref: string): string | undefined {
  const plain = decoded(ref)
  if (
    plain === undefined ||
    /^[a-z]+:/iu.test(plain) ||
    plain.startsWith('/')
  ) {
    return undefined
  }
  const joined = path.posix.normalize(path.posix.join(folder, plain))
  return joined === '..' || joined.startsWith('../') ? undefined : joined
}

type Groups = Readonly<Partial<Record<string, string>>>

function refOf(whole: string, groups: Groups): readonly Ref[] {
  const { lalt = '', lsrc, ltarget, alt = '', src, tag } = groups
  if (lsrc !== undefined && ltarget !== undefined) {
    return /\.mp4$/iu.test(ltarget)
      ? [{ alt: lalt, src: lsrc, video: ltarget }]
      : [{ alt: lalt, src: lsrc }]
  }
  if (src !== undefined) {
    return [{ alt, src }]
  }
  const tagAlt = /\balt="(?<value>[^"]*)"/u.exec(whole)?.groups?.['value']
  return tag === undefined ? [] : [{ alt: tagAlt ?? '', src: tag }]
}

/** Every picture a block of README text shows, in order: linked posters, markdown images and `<img>` tags. */
function refsOf(text: string): readonly Ref[] {
  const refs: Ref[] = []
  for (const match of text.matchAll(REF)) {
    refs.push(...refOf(match[NONE], match.groups ?? {}))
  }
  return refs
}

/** The bullets of a block by key, each joined across its wrapped lines. */
function bulletsOf(lines: readonly string[]): ReadonlyMap<string, string> {
  const found = new Map<string, string>()
  let current = ''
  for (const line of lines) {
    const bullet = BULLET.exec(line)?.groups
    if (bullet !== undefined) {
      current = (bullet['key'] ?? '').toLowerCase()
      found.set(current, bullet['rest'] ?? '')
    } else if (current !== '' && /^\s+\S/u.test(line)) {
      found.set(current, `${found.get(current) ?? ''} ${line.trim()}`)
    } else {
      current = ''
    }
  }
  return found
}

/** A caption with a leading "Weak:" taken off (the site leaves the library's self-criticism out), capitalised. */
function unweak(text: string): string {
  const rest = text.replace(/^Weak:\s*/iu, '')
  return `${rest.charAt(NONE).toUpperCase()}${rest.slice(ONE)}`
}

/** The What, Where and Why of a block; Weak stays in the library, off the site. */
function captionOf(lines: readonly string[]): Caption {
  const caption: Record<string, string> = {}
  for (const [key, value] of bulletsOf(lines)) {
    if (CAPTION_KEYS.has(key) && value.trim() !== '') {
      caption[key] = unweak(value.trim())
    }
  }
  return caption
}

const H2 = /^## (?<title>.+?)\s*$/u
const H2_OR_H3 = /^#{2,3} (?<title>.+?)\s*$/u

/** Splits markdown into its `## ` blocks (and its `### ` ones when `deep`): each heading and the lines under it. */
function blocksOf(markdown: string, deep = false): readonly Block[] {
  const headings = deep ? H2_OR_H3 : H2
  const blocks: { title: string; lines: string[] }[] = []
  for (const line of markdown.split('\n')) {
    const heading = headings.exec(line)?.groups?.['title']
    if (heading === undefined) {
      blocks.at(-ONE)?.lines.push(line)
    } else {
      blocks.push({ title: heading, lines: [] })
    }
  }
  return blocks
}

/** A README's `# ` title. */
function titleOf(markdown: string, fallback: string): string {
  return /^# (?<title>.+?)\s*$/mu.exec(markdown)?.groups?.['title'] ?? fallback
}

interface Listed {
  readonly key: string
  readonly blurb: string
}

function folderOf(link: string): string {
  const folder = link.endsWith('/')
    ? link.slice(NONE, -ONE)
    : path.posix.dirname(link)
  return folder.replace(/^\.\//u, '')
}

/** The sections the top README's table lists, in its order: the folder of each link and the blurb beside it. */
function listedSections(top: string): readonly Listed[] {
  const listed: Listed[] = []
  for (const row of top.matchAll(TABLE_ROW)) {
    const key = folderOf(row.groups?.['link'] ?? '')
    if (key !== '' && key !== '.') {
      listed.push({ key, blurb: row.groups?.['blurb'] ?? '' })
    }
  }
  return listed
}

/** The text under "The game in one paragraph", or the empty string. */
function introOf(top: string): string {
  const block = blocksOf(top).find((each): boolean =>
    /^the game in one paragraph$/iu.test(each.title),
  )
  return block === undefined ? '' : block.lines.join('\n').trim()
}

/** The first plain paragraph under the trailer README's heading for a cut of `seconds` s. */
function trailerTextOf(markdown: string, seconds: number): string | undefined {
  const length = new RegExp(String.raw`\b${String(seconds)}\s*s\b`, 'u')
  // A cut may sit under a `###` (Driftwood's "Main, 45 s" under "Three more").
  const block = blocksOf(markdown, true).find((each): boolean =>
    length.test(each.title),
  )
  return (block?.lines.join('\n') ?? '')
    .split(/\n\s*\n/u)
    .map((each): string => each.trim())
    .find((each): boolean => each !== '' && !/^[!<|[-]/u.test(each))
}

/** Every still and clip in a library by section. */
function countsOf(
  library: Readonly<Library>,
): Readonly<Record<string, number>> {
  return Object.fromEntries(
    library.sections.map((section): readonly [string, number] => [
      section.key,
      section.items.reduce(
        (sum, item): number => sum + item.stills.length + item.clips.length,
        NONE,
      ),
    ]),
  )
}

export {
  blocksOf,
  countsOf,
  captionOf,
  introOf,
  listedSections,
  refsOf,
  resolveRef,
  slugOf,
  titleOf,
  trailerTextOf,
}
export type {
  Block,
  Caption,
  Clip,
  Cut,
  Item,
  Library,
  Listed,
  Ref,
  Section,
  Still,
  Trailer,
}
