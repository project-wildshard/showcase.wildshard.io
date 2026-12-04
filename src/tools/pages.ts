// The site's HTML (meta showcase plan SC5, SC6), in look A "Marquee": the home page of zone cards and one page per
// zone at /zone/<slug>/. The games themselves live at /<slug>/, so a page never collides with a game's own files.
import { cardFrame, cardMedia } from './card-media.ts'
import { esc, renderMarkdown } from './html.ts'
import { reelDialog, trailerButton } from './reel.ts'
import { byVersion, versionChip } from './version.ts'
import {
  heroMedia,
  leadImage,
  libraryLink,
  mediaBody,
  trailerDialog,
  watchButton,
} from './zone-media.ts'

import type { Library } from './media.ts'
import type { PinFacts } from './pins.ts'
import type { TrailerLinks } from './reel.ts'
import type { Zone } from './zones.ts'

const ORIGIN = 'https://showcase.wildshard.io'
const START = 0
const EMPTY = 0
const SHORT_SHA = 7
const ONE = 1
const WWW = 'https://wildshard.io'

/** What a page knows about one zone beyond the manifest. */
interface ZoneView {
  readonly zone: Zone
  /** Frame images under /frames/, first one leads. Empty until a zone has frames. */
  readonly frames: readonly string[]
  /** The pinned build's facts; undefined for a placeholder. */
  readonly facts?: PinFacts
  /** The description markdown: the pinned ZONE-DESCRIPTION.md, or a placeholder's file. */
  readonly description: string
  /** The zone's media library at its pin, and the URL folder its files are served from; absent without one. */
  readonly media?: ZoneMedia
}

interface ZoneMedia {
  readonly library: Library
  /** `/media/<slug>/<pin7>/`, with the trailing slash. */
  readonly base: string
}

/** Each zone's own colours for its painted placeholder frame: sky top, sky low, ground top, ground low. */
const PALETTES: Readonly<
  Record<string, readonly [string, string, string, string]>
> = {
  showcase: ['#9cc0e4', '#d6e2ee', '#c0723a', '#5b3a22'],
  'signal-dunes': ['#f6d49a', '#f0b565', '#d58a40', '#8a4c22'],
  'sky-reach': ['#f7cbd8', '#f3dcc7', '#a7c46a', '#7a5a8f'],
  driftwood: ['#a6dde2', '#e0f0ec', '#3a95a6', '#1f5866'],
  nalati: ['#bcd9ef', '#eef3dc', '#a7c65a', '#5d7f2e'],
  'pine-hollow': ['#a9bfb8', '#d7e0dc', '#3e6550', '#1f3a2d'],
  mossgate: ['#b8cdb0', '#dde8d6', '#5e7d4a', '#2f4527'],
  brasscap: ['#f4c58e', '#f7e1c4', '#c0623a', '#6f2f1c'],
  'nine-dragon': ['#cfe0d6', '#eef3ee', '#4f8f78', '#24483d'],
}
const DEFAULT_PALETTE = ['#9aa6b8', '#c9d1dc', '#55606f', '#2a3039'] as const

function badgeClass(zone: Zone): string {
  return zone.badge.replaceAll(' ', '-')
}

function isBuilt(view: ZoneView): boolean {
  return view.facts !== undefined
}

function gamePath(zone: Zone): string {
  return `/${zone.slug}/`
}

function zonePath(zone: Zone): string {
  return `/zone/${zone.slug}/`
}

/** The inline style that paints a frame, or the zone's placeholder colours when it has none. */
function frameStyle(view: ZoneView): string {
  const [sky1, sky2, gr1, gr2] = PALETTES[view.zone.slug] ?? DEFAULT_PALETTE
  const [lead] = view.frames
  const frame =
    lead === undefined || view.media !== undefined
      ? ''
      : `--frame:url('/frames/${lead}');`
  return `${frame}--sky1:${sky1};--sky2:${sky2};--gr1:${gr1};--gr2:${gr2}`
}

interface Head {
  readonly title: string
  readonly description: string
  readonly canonical: string
  readonly image: string | undefined
}

function head({ title, description, canonical, image }: Head): string {
  const ogMeta =
    image === undefined
      ? ''
      : `<meta property="og:image" content="${ORIGIN}${esc(image)}">\n`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0e1118">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${ORIGIN}${canonical}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Wildshard Showcase">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${ORIGIN}${canonical}">
${ogMeta}<link rel="preload" href="/fonts/big-shoulders-display-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="top">
<a class="mark" href="/">Wildshard <em>Showcase</em></a>
<nav><a href="/">All zones</a><a href="${WWW}/">wildshard.io ↗</a></nav>
</header>
`
}

/** The picture that stands for a zone: its library's lead still, else its first frame. */
function ogImage(view: ZoneView): string | undefined {
  const lead = view.media === undefined ? undefined : leadImage(view.media)
  const [frame] = view.frames
  if (lead !== undefined) {
    return lead
  }
  return frame === undefined ? undefined : `/frames/${frame}`
}

const FOOT = `<footer class="foot">
<p>Every game here was built by one AI session from a plain text zone description, as a clean room: it never saw the
Wildshard engine. Each one is a zone of <a href="${WWW}/">Wildshard</a>, a browser MMO.</p>
</footer>
<script type="module" src="/client/site.js"></script>
</body>
</html>
`

function card(view: ZoneView): string {
  const { zone } = view
  const label =
    view.frames.length > EMPTY || view.media !== undefined
      ? ''
      : `<span class="ph-label">${isBuilt(view) ? 'Frame coming' : 'In development'}</span>`
  const play = isBuilt(view)
    ? `<a class="play" href="${gamePath(zone)}">Play</a>`
    : '<span class="play off">In development</span>'
  const { video, counts } = cardMedia(view)
  return `<article class="card" data-slug="${zone.slug}" data-badge="${zone.badge}" style="${frameStyle(view)}${cardFrame(view)}">
${video}<a class="cover" href="${zonePath(zone)}" tabindex="-1" aria-hidden="true"></a>${label}
<div class="txt">
<span class="zone-name">${esc(zone.zone)}</span>
<a class="name" href="${zonePath(zone)}">${esc(zone.game)}</a>${counts}
<div class="row"><span class="tags">${versionChip(zone)}<span class="badge ${badgeClass(zone)}">${zone.badge}</span></span>${play}</div>
</div>
</article>`
}
/** The home page: the trailer when there is one, then one card per zone, highest version first. */
function homePage(views: readonly ZoneView[], trailer?: TrailerLinks): string {
  const playable = views.filter((view): boolean => isBuilt(view)).length
  const image = views
    .map((view): string | undefined => ogImage(view))
    .find((each): boolean => each !== undefined)
  const description = `Every Wildshard zone, rebuilt as a game you can play in your browser. ${String(playable)} of ${String(views.length)} are playable now.`
  return `${head({ title: 'Wildshard Showcase: play every zone', description, canonical: '/', image })}<main>
<section class="intro">
<h1>Play every zone</h1>
<div class="intro-side">
<p>Each Wildshard zone, rebuilt as a game you can play right here in your browser.</p>${trailerButton(trailer)}
</div>
</section>
<section class="grid" id="zones" aria-label="Zones">
${byVersion(views)
  .map((view): string => card(view))
  .join('\n')}
</section>
${reelDialog(trailer)}</main>
${FOOT}`
}

function dateOf(iso: string): string {
  const [date = iso] = iso.split('T')
  return date
}

function media(view: ZoneView): readonly (readonly [string, string])[] {
  const line = libraryLink(view)
  return line === undefined ? [] : [['Media', line]]
}

function madeFacts(view: ZoneView): string {
  const { zone, facts } = view
  if (
    zone.repo === undefined ||
    zone.made === undefined ||
    facts === undefined
  ) {
    return `<p class="description">No clean room yet. This is the description its session will be given, word for
word, beside the same short brief every zone gets.</p>`
  }
  const repo = `https://github.com/${zone.repo}`
  const rows: readonly (readonly [string, string])[] = [
    ['Model', esc(zone.made.model)],
    ['Session', esc(zone.made.session)],
    [
      'Prompt',
      `The <a href="${repo}/blob/${facts.promptCommit}/README.md">brief</a> and the <a href="${repo}/blob/${facts.promptCommit}/ZONE-DESCRIPTION.md">zone description</a>, as given at the start`,
    ],
    [
      'This build',
      `${String(facts.commits)} commits, ${dateOf(facts.started)} to ${dateOf(facts.pinnedAt)}, pinned at <a href="${repo}/tree/${facts.pin}">${facts.pin.slice(START, SHORT_SHA)}</a>`,
    ],
    ['Source', `<a href="${repo}">${esc(zone.repo)}</a>`],
    ...media(view),
  ]
  return `<dl class="made">
${rows.map(([key, value]): string => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('\n')}
</dl>`
}

function framesSection(view: ZoneView): string {
  if (view.frames.length === EMPTY) {
    return ''
  }
  const images = view.frames
    .map(
      (frame, index): string =>
        `<img src="/frames/${esc(frame)}" alt="${esc(view.zone.game)}, frame ${String(index + ONE)}" width="1600" height="1000" loading="lazy">`,
    )
    .join('\n')
  return `<section class="section" aria-labelledby="frames-h">
<h2 id="frames-h">Frames</h2>
<div class="frames">
${images}
</div>
</section>
`
}

/** The description the session was given: open on a page without media, folded under the media on one with it. */
function descriptionSection(view: ZoneView): string {
  const body = `<div class="description">
${renderMarkdown(view.description)}
</div>`
  if (view.media === undefined) {
    return `<section class="section" aria-labelledby="zone-h">
<h2 id="zone-h">The zone</h2>
${body}
</section>
`
  }
  return `<section class="section" aria-labelledby="zone-h">
<h2 id="zone-h">The zone</h2>
<details class="brief"><summary>The zone description the session was given</summary>
${body}
</details>
</section>
`
}

/** One zone's page: its trailer (or frame) behind full-screen Play, its media library (or frames), the description
 * the session got, How it was made. */
function zonePage(view: ZoneView): string {
  const { zone } = view
  const built = isBuilt(view)
  const action = built
    ? `<a class="play" href="${gamePath(zone)}">Play full screen</a>`
    : '<span class="dev">In development</span>'
  const summary = built
    ? `Play ${zone.game}, the ${zone.zone} zone of Wildshard, in your browser.`
    : `${zone.zone}, a Wildshard zone in development.`
  const body = view.media === undefined ? framesSection(view) : mediaBody(view)
  return `${head({ title: `${zone.game}: Wildshard Showcase`, description: summary, canonical: zonePath(zone), image: ogImage(view) })}<main data-slug="${zone.slug}" data-badge="${zone.badge}">
<section class="hero${view.media === undefined ? '' : ' has-media'}" style="${frameStyle(view)}">
${heroMedia(view)}<span class="zone-name">${esc(zone.zone)}</span>
<h1>${esc(zone.game)}</h1>
<div class="row"><span class="badge ${badgeClass(zone)}">${zone.badge}</span>${action}${watchButton(view)}</div>
</section>
${body}${descriptionSection(view)}<section class="section" aria-labelledby="made-h">
<h2 id="made-h">How it was made</h2>
${madeFacts(view)}
</section>
${trailerDialog(view)}</main>
${FOOT}`
}

export { homePage, zonePage }
export type { ZoneMedia, ZoneView }
