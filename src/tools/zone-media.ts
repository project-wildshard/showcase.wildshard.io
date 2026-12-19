// A zone page's media (SHOWCASE-MEDIA SM4), from the zone's library at its pin: the hero's looping trailer
// (portrait on a tall screen when the zone has that cut, else landscape), the main trailer in a dialog, the game in one paragraph, and
// one gallery per library section with its captions. site.js plays clips while on screen and opens the lightbox from
// the JSON this writes; without it every tile still links to its file.
import { fileUrl, gallery, isWide } from './gallery.ts'
import { esc, renderInline, renderMarkdown } from './html.ts'
import { takesOf } from './takes.ts'

import type { Clip, Cut, Item, Library, Section, Still } from './media.ts'
import type { ZoneMedia, ZoneView } from './pages.ts'

const PORTRAIT = '(orientation: portrait)'
/** `<` as a JSON escape, so no caption can close the script tag the data sits in. */
const LT_ESCAPE = `\\u003c`

/** An item's best wide still: its desktop take (16:10, the card's own shape) when it has three, else its first wide one. */
function wideStillOf(item: Readonly<Item>): Still | undefined {
  return takesOf(item.stills)?.desktop ?? item.stills.find(isWide)
}

/** A library's lead picture as a site path: its first wide golden still, else the 15 s poster, else any wide still. */
function leadImage(media: Readonly<ZoneMedia>): string | undefined {
  const stills = media.library.sections.flatMap((section): readonly Still[] =>
    section.items.flatMap((item): readonly Still[] => item.stills),
  )
  const golden = media.library.sections.find(
    (section): boolean => section.key === 'golden',
  )
  const wideGolden = golden?.items
    .map(wideStillOf)
    .find((still): boolean => still !== undefined)
  const lead =
    wideGolden ??
    media.library.short.landscape?.poster ??
    stills.find((still): boolean => isWide(still))
  return lead === undefined ? undefined : fileUrl(media.base, lead.src)
}

/** A poster for each shape, the portrait one on a tall screen. */
function posterPicture(
  media: Readonly<ZoneMedia>,
  landscape?: Readonly<Cut>,
  portrait?: Readonly<Cut>,
): string {
  const wide = landscape?.poster ?? portrait?.poster
  if (wide === undefined) {
    return ''
  }
  const tall =
    portrait?.poster === undefined
      ? ''
      : `<source media="${PORTRAIT}" srcset="${fileUrl(media.base, portrait.poster.src)}">`
  return `<picture class="hero-poster">${tall}<img src="${fileUrl(media.base, wide.src)}" alt="" width="${String(wide.width)}" height="${String(wide.height)}" fetchpriority="high"></picture>`
}

/** The video's sources: the portrait cut on a tall screen first, then the landscape cut. */
function sources(
  media: Readonly<ZoneMedia>,
  landscape?: Readonly<Cut>,
  portrait?: Readonly<Cut>,
): string {
  const tall =
    portrait === undefined || landscape === undefined
      ? ''
      : `<source media="${PORTRAIT}" src="${fileUrl(media.base, portrait.video)}" type="video/mp4">`
  const main = landscape ?? portrait
  return main === undefined
    ? ''
    : `${tall}<source src="${fileUrl(media.base, main.video)}" type="video/mp4">`
}

/** The hero's backdrop: the library's loop, muted and looped, over its poster. site.js starts it. */
function heroMedia(view: Readonly<ZoneView>): string {
  const { media } = view
  if (media === undefined) {
    return ''
  }
  const { landscape, portrait } = media.library.short
  const video = sources(media, landscape, portrait)
  return `${posterPicture(media, landscape, portrait)}${video === '' ? '' : `<video class="hero-video" muted loop playsinline preload="none" data-hero aria-hidden="true">${video}</video>`}
`
}

function hasLong(library: Readonly<Library>): boolean {
  return (
    library.long.landscape !== undefined || library.long.portrait !== undefined
  )
}

/** The button that opens the main trailer, when there is one. */
function watchButton(view: Readonly<ZoneView>): string {
  return view.media === undefined || !hasLong(view.media.library)
    ? ''
    : '<button type="button" class="watch" data-trailer>Watch the trailer</button>'
}

/** The main trailer in a dialog: muted at first, with the player's own controls for sound. */
function trailerDialog(view: Readonly<ZoneView>): string {
  const { media } = view
  if (media === undefined || !hasLong(media.library)) {
    return ''
  }
  const { landscape, portrait } = media.library.long
  const text =
    media.library.trailerText === undefined
      ? ''
      : `<p>${renderInline(media.library.trailerText)}</p>`
  return `<dialog class="trailer" aria-label="${esc(view.zone.game)} trailer">
<button type="button" class="close" data-close aria-label="Close">×</button>
<video controls muted playsinline preload="none">${sources(media, landscape, portrait)}</video>
${text}
</dialog>
`
}

function introSection(library: Readonly<Library>): string {
  return library.intro === ''
    ? ''
    : `<section class="section lede" aria-label="The game">
${renderMarkdown(library.intro)}
</section>
`
}

function mediaSection(base: string, section: Readonly<Section>): string {
  const id = `${section.key.replaceAll('/', '-')}-h`
  return `<section class="section media" aria-labelledby="${id}">
<h2 id="${id}">${esc(section.title)}</h2>
${section.blurb === '' ? '' : `<p class="blurb">${renderInline(section.blurb)}</p>\n`}${gallery(base, section)}</section>
`
}

/** What the lightbox shows for one item: its pictures and its caption, as HTML the build has escaped. */
function itemData(base: string, item: Readonly<Item>): object {
  const caption = (['what', 'where', 'why'] as const).flatMap(
    (key): readonly string[] => {
      const text = item[key]
      return text === undefined
        ? []
        : [`<div><dt>${key}</dt><dd>${renderInline(text)}</dd></div>`]
    },
  )
  return {
    title: item.title,
    caption: caption.join(''),
    stills: item.stills.map((still): object => ({
      src: fileUrl(base, still.src),
      width: still.width,
      height: still.height,
      alt: still.alt,
    })),
    clips: item.clips.map((clip: Readonly<Clip>): object => ({
      video: fileUrl(base, clip.video),
      poster: fileUrl(base, clip.poster.src),
      width: clip.poster.width,
      height: clip.poster.height,
    })),
  }
}

/** Every item's lightbox data, keyed `<section>/<item>`, in a JSON script with `<` escaped. */
function mediaData(media: Readonly<ZoneMedia>): string {
  const items = Object.fromEntries(
    media.library.sections.flatMap(
      (section): readonly (readonly [string, object])[] =>
        section.items.map((item): readonly [string, object] => [
          `${section.key}/${item.id}`,
          itemData(media.base, item),
        ]),
    ),
  )
  return `<script type="application/json" id="media-data">${JSON.stringify(items).replaceAll('<', LT_ESCAPE)}</script>
`
}

/** Everything a zone with a library shows between its hero and its description. */
function mediaBody(view: Readonly<ZoneView>): string {
  const { media } = view
  if (media === undefined) {
    return ''
  }
  const sections = media.library.sections
    .map((section): string => mediaSection(media.base, section))
    .join('')
  return `${introSection(media.library)}${sections}${mediaData(media)}`
}

/** Where the library lives at the pin, for the How it was made list. */
function libraryLink(view: Readonly<ZoneView>): string | undefined {
  const { repo } = view.zone
  return view.media === undefined ||
    repo === undefined ||
    view.facts === undefined
    ? undefined
    : `Every picture and video here is from the game's own <a href="https://github.com/${repo}/tree/${view.facts.pin}/docs/media">media library</a> at this pin, shot from the game by script, with its captions`
}

export {
  heroMedia,
  leadImage,
  libraryLink,
  mediaBody,
  trailerDialog,
  watchButton,
}
