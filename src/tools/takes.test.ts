import assert from 'node:assert/strict'
import { test } from 'node:test'

import { refsOf } from './media.ts'
import { takesOf } from './takes.ts'

import type { Still } from './media.ts'

// A shot's three takes (MV11), on made-up names (J507): how a three-view README line reads, and how its stills group.
const PORTRAIT = [402, 874] as const
const LANDSCAPE = [874, 402] as const
const DESKTOP = [1440, 900] as const

function still(src: string, width: number, height: number): Still {
  return { src, width, height, alt: src }
}

/** The line a re-shot room's section README carries for one shot: three linked `<img>` tags, 180 px high. */
const THREE_VIEW_LINE =
  '<a href="gate-p.jpg"><img src="gate-p.jpg" height="180" alt="The gate, portrait 402x874"></a> ' +
  '<a href="gate-l.jpg"><img src="gate-l.jpg" height="180" alt="The gate, landscape 874x402"></a> ' +
  '<a href="gate-d.jpg"><img src="gate-d.jpg" height="180" alt="The gate, desktop 1440x900"></a>'

test('a three-view README line reads as three pictures in order, each with its alt', (): void => {
  assert.deepEqual(refsOf(THREE_VIEW_LINE), [
    { alt: 'The gate, portrait 402x874', src: 'gate-p.jpg' },
    { alt: 'The gate, landscape 874x402', src: 'gate-l.jpg' },
    { alt: 'The gate, desktop 1440x900', src: 'gate-d.jpg' },
  ])
})

test('a shot with all three takes reads as portrait, landscape and desktop, in any order', (): void => {
  const takes = takesOf([
    still('zone/ford-d.jpg', ...DESKTOP),
    still('zone/ford-p.jpg', ...PORTRAIT),
    still('zone/ford-l.jpg', ...LANDSCAPE),
  ])
  assert.deepEqual(
    [takes?.portrait.src, takes?.landscape.src, takes?.desktop.src],
    ['zone/ford-p.jpg', 'zone/ford-l.jpg', 'zone/ford-d.jpg'],
  )
})

test('an old-format or half re-shot item has no takes, so it shows one still as before', (): void => {
  assert.equal(takesOf([still('zone/ford.jpg', ...PORTRAIT)]), undefined)
  assert.equal(takesOf([still('golden/ford.jpg', ...LANDSCAPE)]), undefined)
  assert.equal(
    takesOf([
      still('hud/bag-p.jpg', ...PORTRAIT),
      still('hud/bag-d.jpg', ...DESKTOP),
    ]),
    undefined,
    'two of three',
  )
  assert.equal(takesOf([]), undefined)
})

test('takes pair by shot, and a still whose shape disagrees with its name is no take', (): void => {
  assert.equal(
    takesOf([
      still('zone/ford-p.jpg', ...PORTRAIT),
      still('zone/bridge-l.jpg', ...LANDSCAPE),
      still('zone/ford-d.jpg', ...DESKTOP),
    ]),
    undefined,
    'three views of two shots',
  )
  assert.equal(
    takesOf([
      still('zone/ford-p.jpg', ...LANDSCAPE),
      still('zone/ford-l.jpg', ...LANDSCAPE),
      still('zone/ford-d.jpg', ...DESKTOP),
    ]),
    undefined,
    'a wide "-p"',
  )
  const second = takesOf([
    still('zone/ford-p.jpg', ...PORTRAIT),
    still('zone/gate-p.jpg', ...PORTRAIT),
    still('zone/gate-l.jpg', ...LANDSCAPE),
    still('zone/gate-d.jpg', ...DESKTOP),
  ])
  assert.equal(second?.portrait.src, 'zone/gate-p.jpg', 'the first whole shot')
})

test('a shot listing a take twice keeps the first', (): void => {
  const takes = takesOf([
    still('zone/ford-p.jpg', ...PORTRAIT),
    still('zone/ford-l.jpg', ...LANDSCAPE),
    still('other/ford-l.jpg', ...LANDSCAPE),
    still('zone/ford-l.jpg', 1748, 804),
    still('zone/ford-d.jpg', ...DESKTOP),
  ])
  assert.equal(takes?.landscape.width, 874)
})
