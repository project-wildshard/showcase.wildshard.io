import assert from 'node:assert/strict'
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { build } from './site.ts'

import type { PinnedMedia } from './media-pin.ts'
import type { ZoneView } from './pages.ts'
import type { PinnedBuild } from './pins.ts'
import type { PlayableZone } from './zones.ts'

let work = ''
let out = ''
let views: readonly ZoneView[] = []

/** A fake pinned build: one index.html naming the game. */
async function fakeGame(zone: PlayableZone): Promise<PinnedBuild> {
  const dir = path.join(work, 'games', zone.slug)
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, 'index.html'), `<title>${zone.game}</title>`)
  return {
    dir,
    pin: zone.pin,
    description: `# ${zone.zone}\n\nA zone.`,
    commits: 1,
    started: '2026-11-26T00:00:00Z',
    pinnedAt: '2026-11-29T00:00:00Z',
    promptCommit: zone.pin,
  }
}

/** A fake library for Nine Dragon only: one still and one clip, in a made-up folder. */
async function fakeMedia(zone: PlayableZone): Promise<PinnedMedia | undefined> {
  if (zone.slug !== 'nine-dragon') {
    return undefined
  }
  const dir = path.join(work, 'media', zone.slug)
  await mkdir(path.join(dir, 'golden'), { recursive: true })
  await writeFile(path.join(dir, 'golden', 'a.jpg'), 'jpeg')
  await writeFile(path.join(dir, 'golden', 'b.mp4'), 'video')
  const still = { src: 'golden/a.jpg', width: 874, height: 402, alt: 'A' }
  return {
    dir,
    files: ['golden/a.jpg', 'golden/b.mp4'],
    library: {
      intro: 'A game.',
      sections: [
        {
          key: 'golden',
          title: 'Golden frames',
          blurb: 'Fixed frames',
          items: [
            {
              id: 'a',
              title: 'A',
              stills: [still],
              clips: [{ video: 'golden/b.mp4', poster: still }],
            },
          ],
        },
      ],
      short: {},
      long: {},
    },
  }
}

/** A fake trailer: two one-byte files, so it stays under the small limits the cap test sets. */
async function fakeTrailer(): Promise<{
  readonly id: string
  readonly video: string
  readonly poster: string
}> {
  const dir = path.join(work, 'trailer')
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, 't.mp4'), 'v')
  await writeFile(path.join(dir, 't.jpg'), 'p')
  return {
    id: 'abc123def456',
    video: path.join(dir, 't.mp4'),
    poster: path.join(dir, 't.jpg'),
  }
}

before(async (): Promise<void> => {
  work = await mkdtemp(path.join(tmpdir(), 'showcase-site-'))
  out = path.join(work, 'site')
  views = await build({
    out,
    buildGame: fakeGame,
    readMedia: fakeMedia,
    readTrailer: fakeTrailer,
  })
})

after(async (): Promise<void> => {
  await rm(work, { recursive: true, force: true })
})

test('the home page has nine cards and each game sits at /<slug>/', async (): Promise<void> => {
  assert.equal(views.length, 9)
  const home = await readFile(path.join(out, 'index.html'), 'utf8')
  assert.equal(home.match(/<article class="card"/gu)?.length, 9)
  assert.equal(
    await readFile(path.join(out, 'showcase', 'index.html'), 'utf8'),
    '<title>Cratefall</title>',
  )
  await access(path.join(out, 'sky-reach', 'index.html'))
  await access(path.join(out, 'style.css'))
  await access(path.join(out, '404.html'))
})

test('the trailer sits under /media/trailer/<id>/ and the home page plays it', async (): Promise<void> => {
  const dir = path.join(out, 'media', 'trailer', 'abc123def456')
  assert.equal(await readFile(path.join(dir, 't.mp4'), 'utf8'), 'v')
  assert.equal(await readFile(path.join(dir, 't.jpg'), 'utf8'), 'p')
  const home = await readFile(path.join(out, 'index.html'), 'utf8')
  assert.match(
    home,
    /<video class="reel-video" controls playsinline preload="metadata" poster="\/media\/trailer\/abc123def456\/t\.jpg" src="\/media\/trailer\/abc123def456\/t\.mp4"><\/video>/u,
  )
  assert.ok(home.indexOf('class="reel"') < home.indexOf('id="zones"'))
})

test("/version.json names each playable zone's pin", async (): Promise<void> => {
  const version = await readFile(path.join(out, 'version.json'), 'utf8')
  const showcase = views.find((view): boolean => view.zone.slug === 'showcase')
  assert.ok(version.includes(`"showcase": "${showcase?.zone.pin ?? 'none'}"`))
  assert.equal(
    version.match(/"[a-z-]+": "[0-9a-f]{40}"/gu)?.length,
    views.filter((view): boolean => view.zone.badge !== 'placeholder').length,
  )
})

test('every zone has a page', async (): Promise<void> => {
  await Promise.all(
    views.map(async (view): Promise<void> => {
      await access(path.join(out, 'zone', view.zone.slug, 'index.html'))
    }),
  )
})

test('a library is published under /media/<slug>/<pin7>/ with immutable caching', async (): Promise<void> => {
  const dragon = views.find((view): boolean => view.zone.slug === 'nine-dragon')
  const pin = dragon?.zone.pin ?? ''
  assert.equal(dragon?.media?.base, `/media/nine-dragon/${pin.slice(0, 7)}/`)
  const base = path.join(out, 'media', 'nine-dragon', pin.slice(0, 7))
  assert.equal(
    await readFile(path.join(base, 'golden', 'a.jpg'), 'utf8'),
    'jpeg',
  )
  await access(path.join(base, 'golden', 'b.mp4'))
  assert.equal(
    views.filter((view): boolean => view.media !== undefined).length,
    1,
  )
  assert.match(
    await readFile(path.join(out, '_headers'), 'utf8'),
    /\/media\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/u,
  )
})

test("the build fails on a file over the Worker's cap or too many files, naming what broke", async (): Promise<void> => {
  const small = path.join(work, 'small')
  await assert.rejects(
    build({
      out: small,
      buildGame: fakeGame,
      readMedia: fakeMedia,
      readTrailer: fakeTrailer,
      limits: { fileBytes: 4, files: 20_000 },
    }),
    /over the Worker's .* a file: .*golden\/b\.mp4/u,
  )
  await assert.rejects(
    build({
      out: small,
      buildGame: fakeGame,
      readMedia: fakeMedia,
      readTrailer: fakeTrailer,
      limits: { fileBytes: 1_000_000, files: 3 },
    }),
    /files, over the Worker's 3 a version/u,
  )
})
