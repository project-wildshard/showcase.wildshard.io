import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isPlayable, loadZones, parseZones } from './zones.ts'

const SHA = 'a'.repeat(40)
const MADE = { model: 'Fable 5.2', session: 'One session.' }

function manifest(...zones: readonly unknown[]): string {
  return JSON.stringify({ zones })
}

test('the manifest lists nine zones, the Showcase first, each built zone pinned', async (): Promise<void> => {
  const zones = await loadZones()
  assert.equal(zones.length, 9)
  assert.equal(zones.at(0)?.slug, 'showcase')
  assert.equal(zones.at(0)?.game, 'Cratefall')
  for (const zone of zones) {
    assert.equal(isPlayable(zone), zone.badge !== 'placeholder', zone.slug)
  }
  assert.deepEqual(
    zones
      .filter((zone): boolean => zone.badge === 'placeholder')
      .map((zone): string => zone.slug),
    ['mossgate', 'brasscap', 'nine-dragon'],
  )
})

test('a built zone needs a repo, a full pin and how it was made', (): void => {
  const zone = {
    slug: 'sky',
    game: 'Sky',
    zone: 'Sky',
    badge: 'first build',
    repo: 'a/b',
    pin: SHA,
    made: MADE,
  }
  assert.equal(parseZones(manifest(zone)).length, 1)
  assert.throws(
    (): readonly unknown[] => parseZones(manifest({ ...zone, pin: 'abc1234' })),
    /sky: pin/u,
  )
  assert.throws(
    (): readonly unknown[] => parseZones(manifest({ ...zone, repo: 'nope' })),
    /sky: repo/u,
  )
  assert.throws(
    (): readonly unknown[] =>
      parseZones(manifest({ ...zone, made: undefined })),
    /sky: made/u,
  )
  assert.throws(
    (): readonly unknown[] => parseZones(manifest({ ...zone, badge: 'shiny' })),
    /sky: badge/u,
  )
})

test('a placeholder names its description and has no pin', (): void => {
  const zone = {
    slug: 'moss',
    game: 'Moss',
    zone: 'Moss',
    badge: 'placeholder',
    description: 'src/zones/m.md',
  }
  assert.equal(parseZones(manifest(zone)).length, 1)
  assert.throws(
    (): readonly unknown[] => parseZones(manifest({ ...zone, pin: SHA })),
    /moss: a placeholder has no repo or pin/u,
  )
  assert.throws(
    (): readonly unknown[] =>
      parseZones(manifest({ ...zone, description: undefined })),
    /moss: description/u,
  )
})

test('slugs are unique', (): void => {
  const zone = {
    slug: 'moss',
    game: 'Moss',
    zone: 'Moss',
    badge: 'placeholder',
    description: 'm.md',
  }
  assert.throws(
    (): readonly unknown[] => parseZones(manifest(zone, zone)),
    /moss: slug is listed twice/u,
  )
})
