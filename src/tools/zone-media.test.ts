import assert from 'node:assert/strict'
import { test } from 'node:test'

import { homePage, zonePage } from './pages.ts'

import type { Library, Still } from './media.ts'
import type { ZoneView } from './pages.ts'

// A made-up zone with a made-up library (J507): a wide golden still, a clip, a HUD panel in two shapes with a caption
// carrying raw HTML, and both trailer cuts.
const SHA = 'a'.repeat(40)
const BASE = '/media/test-zone/aaaaaaa/'

function still(src: string, width: number, height: number): Still {
  return { src, width, height, alt: src }
}

const LIBRARY: Library = {
  intro: 'A test game in `one` paragraph.',
  sections: [
    {
      key: 'golden',
      title: 'Golden frames',
      blurb: 'Fixed frames',
      items: [
        {
          id: 'gate',
          title: 'The gate',
          stills: [still('golden/gate.jpg', 874, 402)],
          clips: [],
          what: 'A gate.',
        },
      ],
    },
    {
      key: 'clips',
      title: 'Clips',
      blurb: 'Videos',
      items: [
        {
          id: 'run',
          title: 'A run',
          stills: [],
          clips: [
            {
              video: 'clips/run.mp4',
              poster: still('clips/run.jpg', 402, 874),
            },
          ],
          what: 'Running.',
        },
      ],
    },
    {
      key: 'hud',
      title: 'The HUD',
      blurb: 'Every panel',
      items: [
        {
          id: 'bag',
          title: 'The bag',
          stills: [
            still('hud/bag-p.jpg', 402, 874),
            still('hud/bag-d.jpg', 1440, 900),
          ],
          clips: [],
          what: 'The bag <b>open</b>.',
          where: 'Anywhere.',
        },
        {
          id: 'map',
          title: 'The map',
          stills: [
            still('hud/map-p.jpg', 402, 874),
            still('hud/map-l.jpg', 874, 402),
            still('hud/map-d.jpg', 1440, 900),
          ],
          clips: [],
          what: 'The map in three views.',
        },
      ],
    },
  ],
  short: {
    landscape: {
      video: 'trailer/g-15s.mp4',
      poster: still('trailer/g-15s-poster.jpg', 1920, 1080),
    },
    portrait: {
      video: 'trailer/g-15s-portrait.mp4',
      poster: still('trailer/g-15s-portrait-poster.jpg', 1080, 1920),
    },
  },
  long: { landscape: { video: 'trailer/g-30s.mp4' } },
  trailerText: 'The whole zone.',
}

const VIEW: ZoneView = {
  zone: {
    slug: 'test-zone',
    game: 'Test Game',
    zone: 'Test Zone',
    badge: 'first build',
    repo: 'Raynos/test-zone-clean-room',
    pin: SHA,
    version: 1,
    made: { model: 'Fable 5.2', session: 'One session.' },
  },
  frames: ['test-zone.jpg'],
  facts: {
    pin: SHA,
    description: '# Test Zone\n\nA zone.',
    commits: 3,
    started: '2026-11-26T00:00:00Z',
    pinnedAt: '2026-11-29T00:00:00Z',
    promptCommit: SHA,
  },
  description: '# Test Zone\n\nA zone.',
  media: { library: LIBRARY, base: BASE },
}

const PAGE = zonePage(VIEW)

test('the hero loops the 15 s cut, portrait on a tall screen, over its posters', (): void => {
  assert.match(
    PAGE,
    /<video class="hero-video" muted loop playsinline preload="none" data-hero aria-hidden="true"><source media="\(orientation: portrait\)" src="\/media\/test-zone\/aaaaaaa\/trailer\/g-15s-portrait\.mp4" type="video\/mp4"><source src="\/media\/test-zone\/aaaaaaa\/trailer\/g-15s\.mp4"/u,
  )
  assert.match(
    PAGE,
    /<source media="\(orientation: portrait\)" srcset="[^"]+g-15s-portrait-poster\.jpg">/u,
  )
  assert.doesNotMatch(PAGE, /\bautoplay\b/u)
})

test('the 30 s cut waits in a muted dialog behind its button', (): void => {
  assert.match(
    PAGE,
    /<button type="button" class="watch" data-trailer>Watch the trailer<\/button>/u,
  )
  assert.match(
    PAGE,
    /<dialog class="trailer"[^>]*>[\s\S]*<video controls muted playsinline preload="none"><source src="[^"]+g-30s\.mp4"/u,
  )
  assert.match(PAGE, /<p>The whole zone\.<\/p>/u)
})

test('the intro, then golden, clips and the other sections in order, frames gone', (): void => {
  const at = (needle: string): number => PAGE.indexOf(needle)
  assert.ok(at('A test game in <code>one</code> paragraph.') > 0)
  assert.ok(at('id="golden-h"') < at('id="clips-h"'))
  assert.ok(at('id="clips-h"') < at('id="hud-h"'))
  assert.doesNotMatch(PAGE, /\/frames\//u)
  assert.match(
    PAGE,
    /<div class="gallery wide">\s*<figure class="tile" id="golden-gate"/u,
  )
  assert.match(
    PAGE,
    /<video muted loop playsinline preload="none" poster="[^"]+clips\/run\.jpg" width="402" height="874" data-inview/u,
  )
  assert.match(PAGE, /<span class="more">\+1<\/span>/u)
  assert.match(PAGE, /<details class="brief">/u)
})

test('captions show raw HTML as text, in the tiles and the lightbox data', (): void => {
  assert.match(PAGE, /The bag &lt;b&gt;open&lt;\/b&gt;\./u)
  const data =
    /<script type="application\/json" id="media-data">(?<json>[^<]*)<\/script>/u.exec(
      PAGE,
    )?.groups?.['json'] ?? ''
  const items: unknown = JSON.parse(data)
  assert.match(JSON.stringify(items), /hud\/bag-d\.jpg/u)
  assert.doesNotMatch(data, /<b>/u)
})

test('How it was made links the library at the pin; the lead still stands for the zone', (): void => {
  assert.match(
    PAGE,
    /href="https:\/\/github\.com\/Raynos\/test-zone-clean-room\/tree\/a{40}\/docs\/media"/u,
  )
  assert.match(
    PAGE,
    /og:image" content="https:\/\/showcase\.wildshard\.io\/media\/test-zone\/aaaaaaa\/golden\/gate\.jpg"/u,
  )
  assert.match(homePage([VIEW]), /og:image" content="[^"]+golden\/gate\.jpg"/u)
})

test('a card leads with the library still, plays the 15 s cut on hover and says what the library holds', (): void => {
  const html = homePage([VIEW])
  assert.match(
    html,
    /--frame:url\('\/media\/test-zone\/aaaaaaa\/golden\/gate\.jpg'\)"/u,
  )
  assert.match(
    html,
    /<video class="card-video" muted loop playsinline preload="none" data-hover aria-hidden="true"><source src="[^"]+g-15s\.mp4"/u,
  )
  assert.match(
    html,
    /<span class="counts">6 stills, 1 clip, 2 trailers<\/span>/u,
  )
})

/** One tile's HTML, by its id. */
function tileHtml(page: string, id: string): string {
  return (
    new RegExp(`<figure [^>]*id="${id}"[\\s\\S]*?</figure>`, 'u').exec(
      page,
    )?.[0] ?? ''
  )
}

/** A pattern for one take's link in a tile: its layout, its file `map-<letter>.jpg`, then its ratio and its image. */
function takePattern(view: string, letter: string, rest: string): string {
  return `<a class="take take-${view}" href="[^"]+/hud/map-${letter}\\.jpg" data-open style="--r:${rest}[^>]*></a>`
}

test('a shot with three takes shows all three in its tile: portrait, landscape, desktop, each by its shape', (): void => {
  assert.match(
    PAGE,
    /<div class="gallery three">\s*<figure class="tile three" id="hud-map" data-item="hud\/map">/u,
  )
  const map = tileHtml(PAGE, 'hud-map')
  const row = [
    takePattern(
      'portrait',
      'p',
      String.raw`0\.4600"><img [^>]*width="402" height="874"`,
    ),
    takePattern(
      'landscape',
      'l',
      String.raw`2\.1741"><img [^>]*width="874" height="402"`,
    ),
    takePattern(
      'desktop',
      'd',
      String.raw`1\.6000"><img [^>]*width="1440" height="900"`,
    ),
  ].join('')
  assert.match(map, new RegExp(`<div class="takes">${row}</div>`, 'u'))
  assert.match(map, /<span class="more more-one">\+2<\/span>/u)
  assert.doesNotMatch(map, /more-all/u, 'nothing beyond the three')
})

test('a shot with one or two takes keeps its single tile and its count', (): void => {
  const bag = tileHtml(PAGE, 'hud-bag')
  assert.match(bag, /^<figure class="tile" /u)
  assert.doesNotMatch(bag, /class="take/u)
  assert.equal(bag.match(/<img /gu)?.length, 1)
  assert.match(bag, /hud\/bag-p\.jpg/u)
  assert.match(bag, /<span class="more">\+1<\/span>/u)
  assert.match(
    PAGE,
    /<div class="gallery tall">\s*<figure class="tile" id="hud-bag"/u,
  )
  assert.match(
    tileHtml(PAGE, 'golden-gate'),
    /<a href="[^"]+golden\/gate\.jpg" data-open><img /u,
  )
})

test('a golden shot with three takes leads the card and the hero with its desktop take', (): void => {
  const vista = {
    id: 'vista',
    title: 'The vista',
    stills: [
      still('golden/vista-p.jpg', 402, 874),
      still('golden/vista-l.jpg', 874, 402),
      still('golden/vista-d.jpg', 1440, 900),
    ],
    clips: [],
  }
  const library: Library = {
    ...LIBRARY,
    sections: [
      { key: 'golden', title: 'Golden frames', blurb: '', items: [vista] },
      ...LIBRARY.sections.slice(1),
    ],
  }
  const view: ZoneView = { ...VIEW, media: { library, base: BASE } }
  assert.match(
    homePage([view]),
    /--frame:url\('\/media\/test-zone\/aaaaaaa\/golden\/vista-d\.jpg'\)"/u,
  )
  assert.match(zonePage(view), /og:image" content="[^"]+golden\/vista-d\.jpg"/u)
})
