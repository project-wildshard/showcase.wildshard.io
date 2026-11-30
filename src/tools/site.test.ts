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

before(async (): Promise<void> => {
  work = await mkdtemp(path.join(tmpdir(), 'showcase-site-'))
  out = path.join(work, 'site')
  views = await build({ out, buildGame: fakeGame })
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

test("/version.json names each playable zone's pin", async (): Promise<void> => {
  const version = await readFile(path.join(out, 'version.json'), 'utf8')
  const showcase = views.find((view): boolean => view.zone.slug === 'showcase')
  assert.ok(version.includes(`"showcase": "${showcase?.zone.pin ?? 'none'}"`))
  assert.doesNotMatch(version, /mossgate/u)
})

test('every zone has a page, and a placeholder page says in development', async (): Promise<void> => {
  await Promise.all(
    views.map(async (view): Promise<void> => {
      await access(path.join(out, 'zone', view.zone.slug, 'index.html'))
    }),
  )
  const mossgate = await readFile(
    path.join(out, 'zone', 'mossgate', 'index.html'),
    'utf8',
  )
  assert.match(mossgate, /In development/u)
})
