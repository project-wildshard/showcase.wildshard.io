import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

import { holdings } from './card-media.ts'
import { readLibrary } from './library.ts'
import { checkLimits, oversizedMedia, publishMedia } from './publish.ts'

import type { PinnedMedia } from './media-pin.ts'
import type { Totals } from './publish.ts'

// A made-up library whose trailers are named for what they show, not only for their length (J507: never a copy of a
// real zone): a main cut, and two shorter ones of one length that the README names sky first.
const README = [
  '# Trailers',
  '',
  '- game-main-40s.mp4, game-sky-20s.mp4, game-sea-20s.mp4',
  '',
  '## The cuts',
  '',
  '### Main, 40 s',
  '',
  'The zone from end to end.',
  '',
  '## The sky, 20 s',
  '',
  'Above it all.',
  '',
].join('\n')

const FILES: Readonly<Record<string, string>> = {
  'README.md': '# Media\n',
  'trailer/README.md': README,
  'trailer/game-main-40s.mp4': 'video',
  'trailer/game-main-40s-portrait.mp4': 'video',
  'trailer/game-sea-20s.mp4': 'video',
  'trailer/game-sky-20s.mp4': 'video',
  'trailer/game-sky-20s-portrait.mp4': 'video',
}

type Files = Readonly<Record<string, string | Readonly<Uint8Array>>>

const roots: string[] = []

async function libraryOf(files: Files): Promise<PinnedMedia> {
  const root = await mkdtemp(path.join(tmpdir(), 'showcase-trailers-'))
  roots.push(root)
  for (const [name, body] of Object.entries(files)) {
    const file = path.join(root, name)
    // oxlint-disable-next-line eslint/no-await-in-loop -- a handful of tiny files
    await mkdir(path.dirname(file), { recursive: true })
    // oxlint-disable-next-line eslint/no-await-in-loop -- as above
    await writeFile(file, body)
  }
  const read = await readLibrary(root)
  if (read === undefined) {
    assert.fail('the library reads')
  }
  return { ...read, dir: root }
}

after(async (): Promise<void> => {
  await Promise.all(
    roots.map(async (root): Promise<void> => {
      await rm(root, { recursive: true, force: true })
    }),
  )
})

test('the loop is the shortest cut, the README naming its first, in both shapes', async (): Promise<void> => {
  const { library } = await libraryOf(FILES)
  assert.equal(library.short.landscape?.video, 'trailer/game-sky-20s.mp4')
  assert.equal(
    library.short.portrait?.video,
    'trailer/game-sky-20s-portrait.mp4',
  )
})

test('the press plays the main cut, with the words under its heading, a `###` one too', async (): Promise<void> => {
  const { library } = await libraryOf(FILES)
  assert.equal(library.long.landscape?.video, 'trailer/game-main-40s.mp4')
  assert.equal(library.trailerText, 'The zone from end to end.')
})

test('every cut counts once, and a cut the site never shows is not published', async (): Promise<void> => {
  const { library, files } = await libraryOf(FILES)
  assert.equal(library.cuts, 3)
  assert.equal(files.includes('trailer/game-sea-20s.mp4'), false)
})

test('with no main cut the press plays the longest', async (): Promise<void> => {
  const { library } = await libraryOf(
    Object.fromEntries([
      ...Object.entries(FILES).filter(
        (entry: readonly [string, string]): boolean =>
          !entry[0].startsWith('trailer/game-main-'),
      ),
      ['trailer/game-sea-25s.mp4', 'video'],
    ]),
  )
  assert.equal(library.long.landscape?.video, 'trailer/game-sea-25s.mp4')
})

// A cut too big for the site, made up, with its two site copies: 9 bytes against a cap of 8.
const MASTER = 'trailer/game-trailer-30s.mp4'
const WEB = 'trailer/game-trailer-30s-web.mp4'
const LOOP = 'trailer/game-trailer-30s-loop.mp4'
const POSTER = 'trailer/game-trailer-30s-poster.jpg'
const MASTER_ONLY: Files = {
  'README.md': '# Media\n',
  'trailer/README.md': '# Trailer\n\n## The trailer, 30 s\n\nAll of it.\n',
  [MASTER]: 'too large',
}
const TWINS: Files = {
  ...MASTER_ONLY,
  [WEB]: 'web',
  [LOOP]: 'loop',
}
/** A 1920 x 1080 JPEG's first bytes: SOI, then SOF0. */
const POSTER_BYTES = Uint8Array.from([
  255, 216, 255, 192, 0, 17, 8, 4, 56, 7, 128, 3, 0, 0,
])
const CAP = { fileBytes: 8, files: 100 }

/** Publishes the library's files into a fresh folder and holds them to the cap. */
async function publish(files: Files): Promise<Totals> {
  const media = await libraryOf(files)
  const out = path.join(media.dir, 'out')
  await publishMedia(out, '/media/game/abc/', media)
  return await checkLimits(out, CAP)
}

test('the press plays the web copy and the hero loops the loop copy, one trailer in all', async (): Promise<void> => {
  const { library, files } = await libraryOf(TWINS)
  assert.equal(library.long.landscape?.video, WEB)
  assert.equal(library.short.landscape?.video, LOOP)
  assert.equal(library.short.portrait, undefined)
  assert.equal(library.cuts, 1)
  assert.match(holdings(library), /, 1 trailer$/u)
  assert.equal(library.trailerText, 'All of it.')
  assert.deepEqual(files, [LOOP, WEB], 'the master is not published')
})

test("the copies show the cut's own poster", async (): Promise<void> => {
  const { library, files } = await libraryOf({
    ...TWINS,
    [POSTER]: POSTER_BYTES,
  })
  assert.equal(library.long.landscape?.poster?.src, POSTER)
  assert.equal(library.short.landscape?.poster?.src, POSTER)
  assert.equal(files.includes(POSTER), true)
})

test('a cut with only a web copy loops it too, never its master', async (): Promise<void> => {
  const { library, files } = await libraryOf({ ...MASTER_ONLY, [WEB]: 'web' })
  assert.equal(library.short.landscape?.video, WEB)
  assert.deepEqual(files, [WEB])
})

test('a loop copy wins over a shorter cut, and a cut with no copies plays itself', async (): Promise<void> => {
  const { library } = await libraryOf({
    ...FILES,
    'trailer/game-main-40s-loop.mp4': 'loop',
  })
  assert.equal(library.short.landscape?.video, 'trailer/game-main-40s-loop.mp4')
  assert.equal(library.long.landscape?.video, 'trailer/game-main-40s.mp4')
  assert.equal(library.cuts, 3)
})

test('a master over the cap fails the build by name, unless it has a web copy', async (): Promise<void> => {
  await assert.rejects(
    publish(MASTER_ONLY),
    /over the Worker's .* a file: .*game-trailer-30s\.mp4/u,
  )
  const totals = await publish(TWINS)
  assert.equal(totals.files, 2)
})

test('a pin bump finds a shown file over the cap, never the master', async (): Promise<void> => {
  assert.deepEqual(await oversizedMedia(await libraryOf(TWINS), CAP), [])
  const big = await libraryOf({ ...TWINS, [WEB]: 'a web copy too large' })
  assert.deepEqual(await oversizedMedia(big, CAP), [`${WEB} (1 MiB)`])
})
