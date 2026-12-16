// A home page card's media (SHOWCASE-MEDIA SM6): its lead still as the card's frame, the 15 s landscape trailer that
// plays muted on hover (site.js, a mouse only), and a line saying what the zone's library holds.
import { fileUrl } from './gallery.ts'
import { leadImage } from './zone-media.ts'

import type { Library } from './media.ts'
import type { ZoneView } from './pages.ts'

const NONE = 0
const ONE = 1

function plural(count: number, word: string): string {
  return `${String(count)} ${word}${count === ONE ? '' : 's'}`
}

/** "170 stills, 18 clips, 2 trailers": what a library holds. */
function holdings(library: Readonly<Library>): string {
  const items = library.sections.flatMap(
    (section): Library['sections'][number]['items'] => section.items,
  )
  const stills = items.reduce(
    (sum, item): number => sum + item.stills.length,
    NONE,
  )
  const clips = items.reduce(
    (sum, item): number => sum + item.clips.length,
    NONE,
  )
  const trailers =
    library.cuts ??
    [library.short, library.long].filter(
      (cut): boolean =>
        cut.landscape !== undefined || cut.portrait !== undefined,
    ).length
  return [
    plural(stills, 'still'),
    plural(clips, 'clip'),
    plural(trailers, 'trailer'),
  ].join(', ')
}

/** The card's frame: its library's lead still, after the frame style so it wins. */
function cardFrame(view: Readonly<ZoneView>): string {
  const lead = view.media === undefined ? undefined : leadImage(view.media)
  return lead === undefined ? '' : `;--frame:url('${lead}')`
}

/** The hover trailer and the holdings line, or nothing for a zone without a library. */
function cardMedia(view: Readonly<ZoneView>): {
  readonly video: string
  readonly counts: string
} {
  const { media } = view
  if (media === undefined) {
    return { video: '', counts: '' }
  }
  const cut = media.library.short.landscape
  const video =
    cut === undefined
      ? ''
      : `<video class="card-video" muted loop playsinline preload="none" data-hover aria-hidden="true"><source src="${fileUrl(media.base, cut.video)}" type="video/mp4"></video>`
  return {
    video,
    counts: `<span class="counts">${holdings(media.library)}</span>`,
  }
}

export { cardFrame, cardMedia, holdings }
