// The site's HTML (meta showcase plan SC5, SC6), in look A "Marquee": the home page of zone cards and one page per
// zone at /zone/<slug>/. The games themselves live at /<slug>/, so a page never collides with a game's own files.
import { Marked } from 'marked'

import type { Library } from './media.ts'
import type { PinFacts } from './pins.ts'
import type { Zone } from './zones.ts'
import type { Tokens } from 'marked'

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

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function esc(text: string): string {
  return text.replaceAll(/[&<>"']/gu, (char): string => ESCAPES[char] ?? char)
}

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
  const frame = lead === undefined ? '' : `--frame:url('/frames/${lead}');`
  return `${frame}--sky1:${sky1};--sky2:${sky2};--gr1:${gr1};--gr2:${gr2}`
}

/** Markdown to HTML with raw HTML shown as text, the description's own title line dropped (the page already shows
 * the zone's name) and every other heading one level down (the page owns the h1 and h2). */
function renderMarkdown(markdown: string): string {
  const marked = new Marked({
    gfm: true,
    renderer: {
      html({ text }: Readonly<Tokens.HTML | Tokens.Tag>): string {
        return esc(text)
      },
    },
  })
  const body = markdown
    .replace(/^\s*# [^\n]*\n/u, '')
    .replaceAll(/^(?<hashes>#{1,5}) /gmu, '#$<hashes> ')
  return marked.parse(body, { async: false })
}

interface Head {
  readonly title: string
  readonly description: string
  readonly canonical: string
  readonly image: string | undefined
}

function head({ title, description, canonical, image }: Head): string {
  const ogImage =
    image === undefined
      ? ''
      : `<meta property="og:image" content="${ORIGIN}/frames/${esc(image)}">\n`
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
${ogImage}<link rel="preload" href="/fonts/big-shoulders-display-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="top">
<a class="mark" href="/">Wildshard <em>Showcase</em></a>
<nav><a href="/">All zones</a><a href="${WWW}/">wildshard.io ↗</a></nav>
</header>
`
}

const FOOT = `<footer class="foot">
<p>Every game here was built by one AI session from a plain text zone description, as a clean room: it never saw the
Wildshard engine. Each one is a zone of <a href="${WWW}/">Wildshard</a>, a browser MMO.</p>
</footer>
</body>
</html>
`

function card(view: ZoneView): string {
  const { zone } = view
  const label =
    view.frames.length > EMPTY
      ? ''
      : `<span class="ph-label">${isBuilt(view) ? 'Frame coming' : 'In development'}</span>`
  const play = isBuilt(view)
    ? `<a class="play" href="${gamePath(zone)}">Play</a>`
    : '<span class="play off">In development</span>'
  return `<article class="card" data-slug="${zone.slug}" data-badge="${zone.badge}" style="${frameStyle(view)}">
<a class="cover" href="${zonePath(zone)}" tabindex="-1" aria-hidden="true"></a>${label}
<div class="txt">
<span class="zone-name">${esc(zone.zone)}</span>
<a class="name" href="${zonePath(zone)}">${esc(zone.game)}</a>
<div class="row"><span class="badge ${badgeClass(zone)}">${zone.badge}</span>${play}</div>
</div>
</article>`
}

/** The home page: one card per zone, in manifest order. */
function homePage(views: readonly ZoneView[]): string {
  const playable = views.filter((view): boolean => isBuilt(view)).length
  const image = views.find((view): boolean => view.frames.length > EMPTY)
    ?.frames[START]
  const description = `Every Wildshard zone, rebuilt as a game you can play in your browser. ${String(playable)} of ${String(views.length)} are playable now.`
  return `${head({ title: 'Wildshard Showcase: play every zone', description, canonical: '/', image })}<main>
<section class="intro">
<h1>Play every zone</h1>
<p>Each Wildshard zone, rebuilt as a game you can play right here in your browser.</p>
</section>
<section class="grid" id="zones" aria-label="Zones">
${views.map((view): string => card(view)).join('\n')}
</section>
</main>
${FOOT}`
}

function dateOf(iso: string): string {
  const [date = iso] = iso.split('T')
  return date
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

/** One zone's page: full-screen Play over its frame, the frames, the description Fable got, How it was made. */
function zonePage(view: ZoneView): string {
  const { zone } = view
  const built = isBuilt(view)
  const action = built
    ? `<a class="play" href="${gamePath(zone)}">Play full screen</a>`
    : '<span class="dev">In development</span>'
  const summary = built
    ? `Play ${zone.game}, the ${zone.zone} zone of Wildshard, in your browser.`
    : `${zone.zone}, a Wildshard zone in development.`
  return `${head({ title: `${zone.game}: Wildshard Showcase`, description: summary, canonical: zonePath(zone), image: view.frames[START] })}<main data-slug="${zone.slug}" data-badge="${zone.badge}">
<section class="hero" style="${frameStyle(view)}">
<span class="zone-name">${esc(zone.zone)}</span>
<h1>${esc(zone.game)}</h1>
<div class="row"><span class="badge ${badgeClass(zone)}">${zone.badge}</span>${action}</div>
</section>
${framesSection(view)}<section class="section" aria-labelledby="zone-h">
<h2 id="zone-h">The zone</h2>
<div class="description">
${renderMarkdown(view.description)}
</div>
</section>
<section class="section" aria-labelledby="made-h">
<h2 id="made-h">How it was made</h2>
${madeFacts(view)}
</section>
</main>
${FOOT}`
}

export { esc, homePage, renderMarkdown, zonePage }
export type { ZoneMedia, ZoneView }
