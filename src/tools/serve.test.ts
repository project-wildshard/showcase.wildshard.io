import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { serve } from './serve.ts'

let root = ''
let url = ''
let stop = (): void => undefined

before(async (): Promise<void> => {
  root = await mkdtemp(path.join(tmpdir(), 'showcase-serve-'))
  await mkdir(path.join(root, 'zone'))
  await writeFile(path.join(root, 'zone', 'index.html'), 'zone page')
  await writeFile(path.join(root, '404.html'), 'not here')
  await writeFile(path.join(root, 'game.wasm'), 'wasm')
  await writeFile(path.join(root, 'clip.mp4'), '0123456789')
  const served = await serve(root)
  ;({ url } = served)
  stop = (): void => {
    served.server.close()
  }
})

after(async (): Promise<void> => {
  stop()
  await rm(root, { recursive: true, force: true })
})

test('a directory without its slash redirects to it, then serves its index', async (): Promise<void> => {
  const moved = await fetch(`${url}/zone`, { redirect: 'manual' })
  assert.equal(moved.status, 308)
  assert.equal(moved.headers.get('location'), '/zone/')
  const page = await fetch(`${url}/zone/`)
  assert.equal(await page.text(), 'zone page')
})

test('wasm goes out with its own type, and a miss gets the 404 page', async (): Promise<void> => {
  const wasm = await fetch(`${url}/game.wasm`)
  assert.equal(wasm.headers.get('content-type'), 'application/wasm')
  await wasm.text()
  const miss = await fetch(`${url}/nowhere`)
  assert.equal(miss.status, 404)
  assert.equal(await miss.text(), 'not here')
})

test('a video answers a byte range with 206', async (): Promise<void> => {
  const part = await fetch(`${url}/clip.mp4`, {
    headers: { range: 'bytes=2-5' },
  })
  assert.equal(part.status, 206)
  assert.equal(part.headers.get('content-type'), 'video/mp4')
  assert.equal(part.headers.get('content-range'), 'bytes 2-5/10')
  assert.equal(await part.text(), '2345')
})

test('a range from the end, an open range, and a range past the end', async (): Promise<void> => {
  const tail = await fetch(`${url}/clip.mp4`, {
    headers: { range: 'bytes=-3' },
  })
  assert.equal(await tail.text(), '789')
  const open = await fetch(`${url}/clip.mp4`, {
    headers: { range: 'bytes=8-' },
  })
  assert.equal(await open.text(), '89')
  const past = await fetch(`${url}/clip.mp4`, {
    headers: { range: 'bytes=20-30' },
  })
  assert.equal(past.status, 416)
  await past.text()
})
