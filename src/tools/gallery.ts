// A library section's gallery on a zone page (SHOWCASE-MEDIA SM4, cleanroom media three views MV11): one tile per
// item, its lead still or clip with a count of what the lightbox holds beyond it. A shot taken three times shows all
// three takes in one row (style.css shows the one that matches a phone's orientation on a phone); any other item
// shows its first still as before, so a half re-shot or old-format library still renders.
import { esc, renderInline } from './html.ts'
import { VIEWS, takesOf } from './takes.ts'

import type { Item, Section, Still } from './media.ts'
import type { Takes } from './takes.ts'

const START = 0
const ONE = 1
const ALL_TAKES = VIEWS.length
const RATIO_DIGITS = 4
const NO_STILL: Still = { src: '', width: 0, height: 1, alt: '' }

/** A library file's URL under the zone's media folder. */
function fileUrl(base: string, file: string): string {
  return `${base}${file
    .split('/')
    .map((part): string => encodeURIComponent(part))
    .join('/')}`
}

function isWide(still: Readonly<Still>): boolean {
  return still.width > still.height
}

function leadOf(item: Readonly<Item>): Still | undefined {
  return item.clips.at(START)?.poster ?? item.stills.at(START)
}

function tileMedia(
  base: string,
  item: Readonly<Item>,
  lead: Readonly<Still>,
): string {
  const size = `width="${String(lead.width)}" height="${String(lead.height)}"`
  const [clip] = item.clips
  if (clip === undefined) {
    return `<a href="${fileUrl(base, lead.src)}" data-open><img src="${fileUrl(base, lead.src)}" alt="${esc(lead.alt)}" ${size} loading="lazy" decoding="async"></a>`
  }
  return `<a href="${fileUrl(base, clip.video)}" data-open><video muted loop playsinline preload="none" poster="${fileUrl(base, lead.src)}" ${size} data-inview aria-label="${esc(item.title)}"><source src="${fileUrl(base, clip.video)}" type="video/mp4"></video></a>`
}

/** A shot's three takes in one row, each linking to its file. Each grows by its width over height (`--r`), so all
    three stand one height. */
function takesMedia(base: string, takes: Takes): string {
  const links = VIEWS.map((view): string => {
    const still = takes[view]
    const url = fileUrl(base, still.src)
    const ratio = (still.width / still.height).toFixed(RATIO_DIGITS)
    return `<a class="take take-${view}" href="${url}" data-open style="--r:${ratio}"><img src="${url}" alt="${esc(still.alt)}" width="${String(still.width)}" height="${String(still.height)}" loading="lazy" decoding="async"></a>`
  })
  return `<div class="takes">${links.join('')}</div>`
}

function badge(more: number, kind: string): string {
  return more > START ? `<span class="more${kind}">+${String(more)}</span>` : ''
}

/** "+N" for what the lightbox holds beyond the tile; a row of three has one count for the row and one for a phone,
    which shows a single take. */
function countOf(item: Readonly<Item>, takes: Takes | undefined): string {
  const total = item.stills.length + item.clips.length
  return takes === undefined
    ? badge(total - ONE, '')
    : `${badge(total - ALL_TAKES, ' more-all')}${badge(total - ONE, ' more-one')}`
}

/** An item's three takes, when it has them and no clip leads it. */
function tileTakes(item: Readonly<Item>): Takes | undefined {
  return item.clips.length > START ? undefined : takesOf(item.stills)
}

function tileClass(item: Readonly<Item>, takes: Takes | undefined): string {
  if (takes !== undefined) {
    return 'tile three'
  }
  return item.clips.length > START ? 'tile clip' : 'tile'
}

function tile(
  base: string,
  section: Readonly<Section>,
  item: Readonly<Item>,
): string {
  const lead = leadOf(item)
  if (lead === undefined) {
    return ''
  }
  const takes = tileTakes(item)
  const media =
    takes === undefined ? tileMedia(base, item, lead) : takesMedia(base, takes)
  const what =
    item.what === undefined
      ? ''
      : `<span class="what">${renderInline(item.what)}</span>`
  return `<figure class="${tileClass(item, takes)}" id="${section.key.replaceAll('/', '-')}-${item.id}" data-item="${esc(`${section.key}/${item.id}`)}">
${media}${countOf(item, takes)}
<figcaption><strong>${esc(item.title)}</strong>${what}</figcaption>
</figure>`
}

/** A section's tiles: shots with three takes in rows of their own, then wide ones so the frames stay big, then tall. */
function gallery(base: string, section: Readonly<Section>): string {
  const three = section.items.filter(
    (item): boolean => tileTakes(item) !== undefined,
  )
  const rest = section.items.filter((item): boolean => !three.includes(item))
  const wide = rest.filter((item): boolean => isWide(leadOf(item) ?? NO_STILL))
  const tall = rest.filter((item): boolean => !wide.includes(item))
  const grid = (items: readonly Item[], kind: string): string =>
    items.length === START
      ? ''
      : `<div class="gallery ${kind}">
${items.map((item): string => tile(base, section, item)).join('\n')}
</div>
`
  return `${grid(three, 'three')}${grid(wide, 'wide')}${grid(tall, 'tall')}`
}

export { fileUrl, gallery, isWide }
