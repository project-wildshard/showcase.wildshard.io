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
    [],
  )
})

test('the manifest holds the versions Jake named: Cratefall, Mossgate and Driftwood V3; Brasscap, Pine Hollow, Signal Dunes, Nalati and Sky Reach V2; the rest V1', async (): Promise<void> => {
  const zones = await loadZones()
  assert.deepEqual(
    Object.fromEntries(
      zones.map((zone): [string, number | undefined] => [
        zone.slug,
        zone.version,
      ]),
    ),
    {
      showcase: 3,
      mossgate: 3,
      brasscap: 2,
      'pine-hollow': 2,
      driftwood: 3,
      'signal-dunes': 2,
      'sky-reach': 2,
      nalati: 2,
      'nine-dragon': 1,
    },
  )
})

test('a built zone needs a repo, a full pin, a version and how it was made', (): void => {
  const zone = {
    slug: 'sky',
    game: 'Sky',
    zone: 'Sky',
    badge: 'first build',
    repo: 'a/b',
    pin: SHA,
    version: 1,
    made: MADE,
  }
  assert.equal(parseZones(manifest(zone)).length, 1)
  for (const version of [undefined, 0, 1.5, '2']) {
    assert.throws(
      (): readonly unknown[] => parseZones(manifest({ ...zone, version })),
      /sky: version must be a whole number, 1 or more/u,
      String(version),
    )
  }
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
    /moss: a placeholder has no repo, pin or version/u,
  )
  assert.throws(
    (): readonly unknown[] => parseZones(manifest({ ...zone, version: 1 })),
    /moss: a placeholder has no repo, pin or version/u,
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
