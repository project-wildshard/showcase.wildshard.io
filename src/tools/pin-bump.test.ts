import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { bumpAll, newCleanRooms } from './pin-bump.ts'
import { headOf } from './pins.ts'

import type { BumpSteps } from './pin-bump.ts'
import type { PinnedBuild } from './pins.ts'
import type { PlayableZone } from './zones.ts'

// A tiny made-up clean room: a git repo whose "game" is one index.html. The fake build exports that file at the
// commit; the fake boot fails a page that says BOOT ERROR, as a real boot fails a page that throws.
let work = ''
let repo = ''

function git(...args: readonly string[]): string {
  return execFileSync(
    'git',
    [
      '-C',
      repo,
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      '-c',
      'core.hooksPath=/dev/null',
      ...args,
    ],
    { encoding: 'utf8', env: { PATH: process.env['PATH'] ?? '', HOME: work } },
  ).trim()
}

async function commitGame(page: string): Promise<string> {
  await writeFile(path.join(repo, 'index.html'), page)
  git('add', 'index.html')
  git('commit', '--quiet', '--no-gpg-sign', '-m', 'game')
  return git('rev-parse', 'HEAD')
}

function manifest(pin: string): string {
  const zone = {
    slug: 'tiny',
    game: 'Tiny',
    zone: 'Tiny',
    repo: 'example/tiny-clean-room',
    pin,
    version: 1,
    badge: 'first build',
    made: { model: 'none', session: 'none' },
  }
  return `${JSON.stringify({ zones: [zone] }, undefined, 2)}\n`
}

const steps: BumpSteps = {
  head: async (): Promise<string> => await headOf(`file://${repo}`),
  build: async (zone: PlayableZone, sha: string): Promise<PinnedBuild> => {
    const dir = path.join(work, 'builds', sha)
    await mkdir(dir, { recursive: true })
    await writeFile(
      path.join(dir, 'index.html'),
      git('show', `${sha}:index.html`),
    )
    return {
      dir,
      pin: sha,
      description: zone.zone,
      commits: 1,
      started: '',
      pinnedAt: '',
      promptCommit: sha,
    }
  },
  boot: async (built: PinnedBuild): Promise<readonly string[]> => {
    const page = await readFile(path.join(built.dir, 'index.html'), 'utf8')
    return page.includes('BOOT ERROR') ? ['pageerror: BOOT ERROR'] : []
  },
}

before(async (): Promise<void> => {
  work = await mkdtemp(path.join(tmpdir(), 'showcase-bump-'))
  repo = path.join(work, 'tiny-clean-room')
  await mkdir(repo)
  git('init', '--quiet', '--initial-branch=main')
})

after(async (): Promise<void> => {
  await rm(work, { recursive: true, force: true })
})

test('a new commit that boots clean moves the pin; an unmoved main leaves it', async (): Promise<void> => {
  const first = await commitGame('<canvas></canvas>')
  const second = await commitGame('<canvas></canvas><p>more</p>')
  const bumped = await bumpAll(manifest(first), steps)
  assert.deepEqual(
    bumped.results.map((result): string => result.outcome),
    ['bumped'],
  )
  assert.equal(bumped.manifest, manifest(second))
  const current = await bumpAll(manifest(second), steps)
  assert.equal(current.results.at(0)?.outcome, 'current')
  assert.equal(current.manifest, manifest(second))
})

test('a new commit whose boot logs an error leaves the pin and says why', async (): Promise<void> => {
  const good = git('rev-parse', 'HEAD')
  await commitGame('<script>throw new Error("BOOT ERROR")</script>')
  const refused = await bumpAll(manifest(good), steps)
  assert.equal(refused.results.at(0)?.outcome, 'refused')
  assert.match(refused.results.at(0)?.reason ?? '', /BOOT ERROR/u)
  assert.equal(refused.manifest, manifest(good))
})

test('a held zone keeps its pin though a clean commit is waiting, and says why', async (): Promise<void> => {
  const pinned = await commitGame('<canvas></canvas><p>finished</p>')
  await commitGame('<canvas></canvas><p>next version, half built</p>')
  const source = manifest(pinned).replace(
    '"version": 1,',
    '"held": "V2 is being built",\n      "version": 1,',
  )
  const held = await bumpAll(source, steps)
  assert.equal(held.results.at(0)?.outcome, 'held')
  assert.equal(held.results.at(0)?.reason, 'V2 is being built')
  assert.equal(held.manifest, source)
})

test('a placeholder whose clean room exists is named; one with none is not', async (): Promise<void> => {
  const source = JSON.stringify({
    zones: [
      {
        slug: 'moss',
        game: 'Moss',
        zone: 'Moss',
        badge: 'placeholder',
        description: 'src/zones/m.md',
      },
      {
        slug: 'brass',
        game: 'Brass',
        zone: 'Brass',
        badge: 'placeholder',
        description: 'src/zones/b.md',
      },
    ],
  })
  const lines = await newCleanRooms(
    source,
    async (name: string): Promise<string> => {
      if (name !== 'Raynos/moss-clean-room') {
        throw new Error(`${name} not found`)
      }
      return await Promise.resolve('b'.repeat(40))
    },
  )
  assert.deepEqual(lines, [
    'moss: still a placeholder, but Raynos/moss-clean-room exists (main bbbbbbb); pin it in src/zones.json once its game is ready',
  ])
})
