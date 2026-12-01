import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { trailerAt, trailerPaths } from './trailer.ts'

import type { TrailerManifest } from './trailer.ts'

// The trailer fetch against a fake download: the release files are two short strings, pinned by their real hashes.
const VIDEO = new TextEncoder().encode('a video')
const POSTER = new TextEncoder().encode('a poster')

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a byte buffer is a live handle
function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

const MANIFEST: TrailerManifest = {
  tag: 'trailer-9',
  video: 'cut.mp4',
  poster: 'cut.jpg',
  sha256: { video: sha256(VIDEO), poster: sha256(POSTER) },
}

let cache = ''
let asked: string[] = []

async function download(url: string): Promise<Uint8Array> {
  asked.push(url)
  return await Promise.resolve(url.endsWith('.mp4') ? VIDEO : POSTER)
}

before(async (): Promise<void> => {
  cache = await mkdtemp(path.join(tmpdir(), 'showcase-trailer-'))
})

after(async (): Promise<void> => {
  await rm(cache, { recursive: true, force: true })
})

test('a fresh cache downloads both files from the release and names the trailer by its hash', async (): Promise<void> => {
  asked = []
  const trailer = await trailerAt({ manifest: MANIFEST, cache, download })
  assert.deepEqual(asked, [
    'https://github.com/project-wildshard/showcase.wildshard.io/releases/download/trailer-9/cut.mp4',
    'https://github.com/project-wildshard/showcase.wildshard.io/releases/download/trailer-9/cut.jpg',
  ])
  assert.equal(trailer.id, sha256(VIDEO).slice(0, 12))
  assert.equal(await readFile(trailer.video, 'utf8'), 'a video')
  assert.deepEqual(trailerPaths(trailer), {
    video: `/media/trailer/${trailer.id}/cut.mp4`,
    poster: `/media/trailer/${trailer.id}/cut.jpg`,
  })
})

test('a cached file with the right hash is not downloaded again', async (): Promise<void> => {
  asked = []
  await trailerAt({ manifest: MANIFEST, cache, download })
  assert.deepEqual(asked, [])
})

test('a download whose hash differs from the pin fails the build', async (): Promise<void> => {
  const wrong = {
    ...MANIFEST,
    tag: 'trailer-10',
    sha256: { ...MANIFEST.sha256, video: 'f'.repeat(64) },
  }
  await assert.rejects(
    trailerAt({ manifest: wrong, cache, download }),
    /cut\.mp4 has sha256 [0-9a-f]{64}, src\/trailer\.json pins f{64}/u,
  )
})
