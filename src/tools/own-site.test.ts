import assert from 'node:assert/strict'
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { buildOwnSite, buildsOwnSite } from './own-site.ts'

import type { Run } from './own-site.ts'

interface Room {
  readonly src: string
  readonly out: string
  readonly run: Run
}

let work = ''

before(async (): Promise<void> => {
  work = await mkdtemp(path.join(tmpdir(), 'showcase-own-site-'))
})

after(async (): Promise<void> => {
  await rm(work, { recursive: true, force: true })
})

/** A made-up room whose fake tools write a front door, then one film a listed look and the city files in `city`. */
async function room(name: string, city: readonly string[]): Promise<Room> {
  const src = path.join(work, name, 'src')
  const out = path.join(work, name, 'out')
  const looks = path.join(src, 'project', 'looks')
  await mkdir(looks, { recursive: true })
  await writeFile(path.join(looks, 'street.json'), '{}')
  async function run(
    _command: string,
    [tool = '', target = '']: readonly string[],
  ): Promise<void> {
    await mkdir(target, { recursive: true })
    const listed = await readdir(looks)
    const files =
      tool === 'tools/site.mjs'
        ? ['index.html']
        : [...listed.map((look): string => `${look}.mp4`), ...city]
    await Promise.all(
      files.map(async (file): Promise<void> => {
        await writeFile(path.join(target, file), tool)
      }),
    )
  }
  return { src, out, run }
}

test('a game with a `site` script builds its own site, any other is built with vite', (): void => {
  const own = JSON.stringify({ scripts: { site: 'node tools/site.mjs out' } })
  const plain = JSON.stringify({ scripts: { build: 'vite build' } })
  assert.equal(buildsOwnSite(own), true)
  assert.equal(buildsOwnSite(plain), false)
  assert.equal(buildsOwnSite(JSON.stringify({ name: 'x' })), false)
})

test("a game's own site is its front door and its packed city, with none of the makers' films", async (): Promise<void> => {
  const { src, out, run } = await room('packed', [
    '1-2.city.gz',
    '1-2.city.v1.gz',
  ])
  await buildOwnSite(src, out, run)
  assert.equal(
    await readFile(path.join(out, 'index.html'), 'utf8'),
    'tools/site.mjs',
  )
  const films = await readdir(path.join(out, 'next', 'films'))
  assert.deepEqual(films.toSorted(), ['1-2.city.gz', '1-2.city.v1.gz'])
})

test('a game whose packed city is missing fails its build', async (): Promise<void> => {
  const { src, out, run } = await room('unpacked', ['1-2.city.gz'])
  await assert.rejects(buildOwnSite(src, out, run), /no packed city/u)
})
