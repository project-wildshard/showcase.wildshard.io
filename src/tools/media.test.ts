import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { imageSize } from './image-size.ts'
import { readLibrary } from './library.ts'
import { countsOf, refsOf, resolveRef } from './media.ts'

import type { Library } from './media.ts'

// A tiny made-up library (J507: never a copy of a real zone): one golden still, one HUD panel in two shapes, a clip
// with a landscape take the README leaves out, an `<img>` tag reaching outside docs/media/, and four trailer cuts.
const BYTE = 255
const HIGH = 256

/** The first bytes of a JPEG `width` x `height`: SOI, an APP0 segment, then SOF0. */
function jpeg(width: number, height: number): Uint8Array {
  return Uint8Array.from([
    BYTE,
    216,
    BYTE,
    224,
    0,
    4,
    0,
    0,
    BYTE,
    192,
    0,
    17,
    8,
    Math.floor(height / HIGH),
    height % HIGH,
    Math.floor(width / HIGH),
    width % HIGH,
    3,
  ])
}

const TOP = `# Made-up library

## The game in one paragraph

A small test game
over two lines.

## How it is organised

| Section | What is in it |
|---|---|
| [golden/](golden/README.md) | Fixed frames |
| [hud/](hud/README.md) | The HUD |
| [clips/](clips/README.md) | Videos |
| [trailer/](trailer/README.md) | Two trailers |
| [empty/](empty/README.md) | Nothing shown |
`

const GOLDEN = `# Golden frames

## Contents

- [The square](#the-square)

## The square

![The square](square.jpg)
<img src="../../golden/target/square.jpg" width="250">

- **What:** The square at <noon>,
  wrapped onto a second line.
- **Where:** The middle.
- **Why:** Weak: it is the start.
- **Weak:** A bit dark.
`

const HUD = `# The HUD

## The bag

![The bag, portrait](bag-p.jpg) ![The bag, landscape](bag-l.jpg)
<img src="bag-d.jpg" alt="The bag, desktop">

- What: The bag open.
`

const CLIPS = `# Clips

## A ride

[![A ride](ride-p.jpg)](ride-p.mp4)

- **What:** Eight seconds riding.
`

const TRAILER = `# Trailers

## The 30 s cut

![Poster](game-30s-poster.jpg)

The whole zone in thirty seconds.

- What: everything.
`

const FILES: Readonly<Record<string, string | Uint8Array>> = {
  'README.md': TOP,
  'golden/README.md': GOLDEN,
  'golden/square.jpg': jpeg(874, 402),
  'hud/README.md': HUD,
  'hud/bag-p.jpg': jpeg(402, 874),
  'hud/bag-l.jpg': jpeg(874, 402),
  'hud/bag-d.jpg': jpeg(1440, 900),
  'clips/README.md': CLIPS,
  'clips/ride-p.jpg': jpeg(402, 874),
  'clips/ride-p.mp4': 'video',
  'clips/ride-l.jpg': jpeg(874, 402),
  'clips/ride-l.mp4': 'video',
  'empty/README.md': '# Empty\n\n## Nothing\n\nNo pictures.\n',
  'trailer/README.md': TRAILER,
  'trailer/game-15s.mp4': 'video',
  'trailer/game-15s-poster.jpg': jpeg(1920, 1080),
  'trailer/game-15s-portrait.mp4': 'video',
  'trailer/game-15s-portrait-poster.jpg': jpeg(1080, 1920),
  'trailer/game-30s.mp4': 'video',
  'trailer/game-30s-poster.jpg': jpeg(1920, 1080),
  'trailer/game-30s-portrait.mp4': 'video',
}

let work = ''
const EMPTY: Library = { intro: '', sections: [], short: {}, long: {} }
let library: Library = EMPTY
let files: readonly string[] = []

before(async (): Promise<void> => {
  work = await mkdtemp(path.join(tmpdir(), 'showcase-media-'))
  for (const [name, body] of Object.entries(FILES)) {
    const file = path.join(work, 'lib', name)
    // oxlint-disable-next-line eslint/no-await-in-loop -- a handful of tiny files
    await mkdir(path.dirname(file), { recursive: true })
    // oxlint-disable-next-line eslint/no-await-in-loop -- as above
    await writeFile(file, body)
  }
  const read = await readLibrary(path.join(work, 'lib'))
  library = read?.library ?? EMPTY
  files = read?.files ?? []
})

after(async (): Promise<void> => {
  await rm(work, { recursive: true, force: true })
})

test('a JPEG and a PNG give their size; anything else gives zero', (): void => {
  assert.deepEqual(imageSize(jpeg(874, 402)), { width: 874, height: 402 })
  const png = new Uint8Array(32)
  png.set([137, 80, 78, 71])
  png.set([0, 0, 1, 0], 16)
  png.set([0, 0, 0, 200], 20)
  assert.deepEqual(imageSize(png), { width: 256, height: 200 })
  assert.deepEqual(imageSize(Uint8Array.from([1, 2, 3])), {
    width: 0,
    height: 0,
  })
})

test('references resolve inside docs/media/ only', (): void => {
  assert.equal(resolveRef('golden', 'square.jpg'), 'golden/square.jpg')
  assert.equal(
    resolveRef('combat/elites', '../broken.jpg'),
    'combat/broken.jpg',
  )
  assert.equal(resolveRef('golden', '../../golden/target/x.jpg'), undefined)
  assert.equal(resolveRef('golden', 'https://example.com/x.jpg'), undefined)
  assert.deepEqual(
    refsOf('[![a](p.jpg)](p.mp4) ![b](s.jpg) <img src="t.jpg" alt="c">').map(
      (ref): string => `${ref.alt}:${ref.src}:${ref.video ?? ''}`,
    ),
    ['a:p.jpg:p.mp4', 'b:s.jpg:', 'c:t.jpg:'],
  )
})

test('the intro, the sections in order and the empty section dropped', (): void => {
  assert.equal(library.intro, 'A small test game\nover two lines.')
  assert.deepEqual(
    library.sections.map(
      (section): string => `${section.key}=${section.title}|${section.blurb}`,
    ),
    [
      'golden=Golden frames|Fixed frames',
      'clips=Clips|Videos',
      'hud=The HUD|The HUD',
    ],
  )
})

test('an item keeps its stills, its sizes and its caption, wrapped lines joined and Weak left out', (): void => {
  const square = library.sections.at(0)?.items.at(0)
  assert.equal(square?.id, 'the-square')
  assert.deepEqual(square.stills, [
    { src: 'golden/square.jpg', width: 874, height: 402, alt: 'The square' },
  ])
  assert.equal(square.what, 'The square at <noon>, wrapped onto a second line.')
  assert.equal(square.where, 'The middle.')
  assert.equal(square.why, 'It is the start.')
  assert.equal(Object.hasOwn(square, 'weak'), false)
  const bag = library.sections
    .find((section): boolean => section.key === 'hud')
    ?.items.at(0)
  assert.deepEqual(
    bag?.stills.map(
      (still): string =>
        `${still.src} ${String(still.width)}x${String(still.height)}`,
    ),
    [
      'hud/bag-p.jpg 402x874',
      'hud/bag-l.jpg 874x402',
      'hud/bag-d.jpg 1440x900',
    ],
  )
  assert.equal(bag.what, 'The bag open.')
})

test('a clip carries its poster and its unlisted landscape take', (): void => {
  const ride = library.sections
    .find((section): boolean => section.key === 'clips')
    ?.items.at(0)
  assert.deepEqual(
    ride?.clips.map((clip): string => `${clip.video} ${clip.poster.src}`),
    ['clips/ride-p.mp4 clips/ride-p.jpg', 'clips/ride-l.mp4 clips/ride-l.jpg'],
  )
})

test('the trailers: the 15 s loops and the 30 s plays, in both shapes, a poster where there is one, and the 30 s words', (): void => {
  assert.equal(library.short.landscape?.video, 'trailer/game-15s.mp4')
  assert.equal(library.short.portrait?.poster?.height, 1920)
  assert.equal(library.long.portrait?.video, 'trailer/game-30s-portrait.mp4')
  assert.equal(library.long.portrait.poster, undefined)
  assert.equal(library.trailerText, 'The whole zone in thirty seconds.')
})

test('only the files the library shows are published, the outside target never', (): void => {
  assert.equal(files.includes('golden/square.jpg'), true)
  assert.equal(files.includes('clips/ride-l.mp4'), true)
  assert.equal(
    files.some((file): boolean => file.includes('target')),
    false,
  )
  assert.deepEqual(countsOf(library), {
    golden: 1,
    clips: 2,
    hud: 3,
  })
})

test('a room with no library reads as none', async (): Promise<void> => {
  assert.equal(await readLibrary(path.join(work, 'nothing')), undefined)
})
