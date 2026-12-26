import assert from 'node:assert/strict'
import { test } from 'node:test'

import { renderMarkdown } from './html.ts'
import { homePage, zonePage } from './pages.ts'

import type { ZoneView } from './pages.ts'

const SHA = 'b'.repeat(40)
const START = 0
const FACTS = {
  pin: SHA,
  description: '# Sky Reach\n\nIslands.\n\n## Shape\n\nBig.',
  commits: 114,
  started: '2026-11-26T23:30:41-05:00',
  pinnedAt: '2026-11-29T20:25:59-05:00',
  promptCommit: 'c'.repeat(40),
}
const BUILT: ZoneView = {
  zone: {
    slug: 'sky-reach',
    game: 'Sky Reach',
    zone: 'Sky Reach',
    badge: 'first build',
    repo: 'Raynos/sky-reach-clean-room',
    pin: SHA,
    version: 1,
    made: { model: 'Fable 5.2', session: 'One session.' },
  },
  frames: ['sky-reach.jpg', 'sky-reach-title.jpg'],
  facts: FACTS,
  description: FACTS.description,
}
const PLACEHOLDER: ZoneView = {
  zone: {
    slug: 'mossgate',
    game: 'Mossgate Hollow',
    zone: 'Mossgate Hollow',
    badge: 'placeholder',
  },
  frames: [],
  description: '# Mossgate Hollow\n\nMoss.',
}

function count(html: string, pattern: Readonly<RegExp>): number {
  return html.match(pattern)?.length ?? 0
}

test('the home page has one card per zone; only a built zone has Play', (): void => {
  const html = homePage([BUILT, PLACEHOLDER])
  assert.equal(count(html, /<article class="card"/gu), 2)
  assert.match(html, /<a class="play" href="\/sky-reach\/">Play<\/a>/u)
  assert.equal(count(html, /class="play"/gu), 1)
  assert.match(html, /<span class="play off">In development<\/span>/u)
  assert.match(html, /href="\/zone\/mossgate\/"/u)
  assert.match(html, /--frame:url\('\/frames\/sky-reach.jpg'\)/u)
})

function built(slug: string, version: number): ZoneView {
  return { ...BUILT, zone: { ...BUILT.zone, slug, version } }
}

/** The card slugs on a home page, in page order. */
function cardOrder(html: string): readonly string[] {
  const [, ...cards] = html.split('<article class="card" data-slug="')
  return cards.map((rest): string => rest.slice(START, rest.indexOf('"')))
}

test('each built card shows its version; the cards run highest version first, ties in manifest order', (): void => {
  const html = homePage([
    PLACEHOLDER,
    built('one-a', 1),
    built('two', 2),
    built('one-b', 1),
    built('three', 3),
  ])
  assert.deepEqual(cardOrder(html), [
    'three',
    'two',
    'one-a',
    'one-b',
    'mossgate',
  ])
  assert.equal(count(html, /<span class="version"/gu), 4)
  assert.match(html, /<span class="version" title="Version 3">V3<\/span>/u)
})

test('no card or zone page shows "first build" or "placeholder"; a checked zone shows "checked"', (): void => {
  const checked: ZoneView = {
    ...BUILT,
    zone: { ...BUILT.zone, slug: 'done', badge: 'checked' },
  }
  const home = homePage([BUILT, PLACEHOLDER, checked])
  for (const html of [home, zonePage(BUILT), zonePage(PLACEHOLDER)]) {
    assert.doesNotMatch(
      html,
      />first build<|>placeholder<|class="badge (?!checked)/u,
    )
  }
  assert.equal(count(home, /<span class="badge checked">checked<\/span>/gu), 1)
  assert.match(zonePage(checked), /<span class="badge checked">/u)
  assert.match(zonePage(BUILT), /<span class="version" title="Version 1">V1/u)
})

test('the home page has a trailer button in the intro and the trailer in a dialog, only when there is one', (): void => {
  const trailer = {
    video: '/media/trailer/x/t.mp4',
    poster: '/media/trailer/x/t.jpg',
  }
  const html = homePage([BUILT, PLACEHOLDER], trailer)
  assert.equal(
    count(html, /<button type="button" class="watch" data-trailer>/gu),
    1,
  )
  assert.ok(html.indexOf('data-trailer') < html.indexOf('id="zones"'))
  assert.ok(
    html.indexOf('<dialog class="trailer"') > html.indexOf('id="zones"'),
  )
  assert.match(html, /src="\/media\/trailer\/x\/t\.mp4"/u)
  assert.match(html, /poster="\/media\/trailer\/x\/t\.jpg"/u)
  assert.doesNotMatch(html, /autoplay/u)
  const none = homePage([BUILT, PLACEHOLDER])
  assert.equal(count(none, /data-trailer|class="trailer"/gu), 0)
})

test('a built zone page plays full screen, shows its frames and how it was made', (): void => {
  const html = zonePage(BUILT)
  assert.match(
    html,
    /<a class="play" href="\/sky-reach\/">Play full screen<\/a>/u,
  )
  assert.equal(count(html, /<img src="\/frames\//gu), 2)
  assert.match(
    html,
    /114 commits, 2026-11-26 to 2026-11-29, pinned at <a href="[^"]+\/tree\/b{40}">bbbbbbb<\/a>/u,
  )
  assert.match(html, /blob\/c{40}\/README.md/u)
  assert.match(html, /<h3>Shape<\/h3>/u)
  assert.doesNotMatch(html, /<h2>Sky Reach<\/h2>/u)
})

test('a placeholder page says in development and has no Play', (): void => {
  const html = zonePage(PLACEHOLDER)
  assert.match(html, /In development/u)
  assert.doesNotMatch(html, /class="play"/u)
  assert.match(html, /<p>Moss.<\/p>/u)
})

test('a description shows raw HTML as text and keeps its tables', (): void => {
  const html = renderMarkdown(
    '# T\n\nHi <script>alert(1)</script>\n\n| a | b |\n|---|---|\n| 1 | 2 |\n',
  )
  assert.doesNotMatch(html, /<script>/u)
  assert.match(html, /&lt;script&gt;/u)
  assert.match(html, /<table>/u)
})

test("a link to the room's own files keeps its words and drops the link", (): void => {
  const html = renderMarkdown(
    '[Levels 1–6](plans/a-PLAN.md) and [the web](https://wildshard.io/)',
  )
  assert.match(html, /<p>Levels 1–6 and <a href="https:\/\/wildshard.io\/">/u)
})
