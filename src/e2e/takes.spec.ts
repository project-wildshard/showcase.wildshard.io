/* oxlint-disable typescript/prefer-readonly-parameter-types -- Playwright pages and DOM elements are live handles */
import { expect, test } from '@playwright/test'

import { takesOf } from '../tools/takes.ts'
import { loadZones } from '../tools/zones.ts'

import type { Still } from '../tools/media.ts'
import type { Page } from '@playwright/test'

// Cleanroom media three views (MV11): a shot taken three times (`<name>-p`, `-l`, `-d`) shows all three takes in its
// tile on a wide screen, at one height give or take a pixel or two; on a phone it shows the one take that matches how
// the phone is held. Nalati is pinned at its three-view re-shoot, so it must have such shots; every other zone is held
// to the same rule for whatever three-take shots its pin has.
const ALL = await loadZones()
const ZONES = ALL.filter((zone): boolean => zone.badge !== 'placeholder')
const THREE_VIEW_ZONE = 'nalati'
const HEIGHT_SLACK_PX = 2
const MIN_HEIGHT_PX = 40
const MIN_THREE_TAKE_SHOTS = 10
const WIDE: readonly string[] = ['p', 'l', 'd']
const UPRIGHT: readonly string[] = ['p']
const SIDEWAYS: readonly string[] = ['l']

/** A tile's pictures as laid out: each visible one's file and its height on screen. */
interface Seen {
  readonly src: string
  readonly height: number
}

interface ItemData {
  readonly stills: readonly Still[]
  readonly clips: readonly unknown[]
}

function isItemData(value: unknown): value is ItemData {
  return (
    typeof value === 'object' &&
    value !== null &&
    'stills' in value &&
    Array.isArray(value.stills) &&
    'clips' in value &&
    Array.isArray(value.clips)
  )
}

/** The items the page's lightbox data gives three takes of one shot, and no clip. */
async function threeTakeItems(page: Page): Promise<readonly string[]> {
  const text = await page.locator('#media-data').textContent()
  const data: unknown = JSON.parse(text ?? '{}')
  if (typeof data !== 'object' || data === null) {
    return []
  }
  return Object.entries(data).flatMap(
    ([key, item]: readonly [string, unknown]): readonly string[] =>
      isItemData(item) &&
      item.clips.length === 0 &&
      takesOf(item.stills) !== undefined
        ? [key]
        : [],
  )
}

/** Every visible picture of the tile for `item`. */
async function seenIn(page: Page, item: string): Promise<readonly Seen[]> {
  return await page
    .locator(`figure[data-item="${item}"] img`)
    .evaluateAll((images: readonly HTMLImageElement[]): Seen[] =>
      images
        .map((img): Seen => ({
          src: img.getAttribute('src') ?? '',
          height: img.getBoundingClientRect().height,
        }))
        .filter((each): boolean => each.height > 0),
    )
}

function viewOf(seen: Readonly<Seen>): string {
  return /-(?<view>[pld])\.jpe?g$/u.exec(seen.src)?.groups?.['view'] ?? '?'
}

/** Each three-take shot's tile shows exactly `views`, all at one height. */
async function expectTakes(
  page: Page,
  items: readonly string[],
  views: readonly string[],
): Promise<void> {
  const shown = await Promise.all(
    items.map(
      async (item): Promise<readonly Seen[]> => await seenIn(page, item),
    ),
  )
  for (const [index, seen] of shown.entries()) {
    const label = `${items[index] ?? ''}: ${seen.map((each): string => `${viewOf(each)} ${String(each.height)}`).join(', ')}`
    const heights = seen.map((each): number => each.height)
    expect(
      seen.map((each): string => viewOf(each)),
      label,
    ).toEqual(views)
    expect(
      Math.max(...heights) - Math.min(...heights),
      label,
    ).toBeLessThanOrEqual(HEIGHT_SLACK_PX)
    expect(Math.min(...heights), label).toBeGreaterThan(MIN_HEIGHT_PX)
  }
}

test(`${THREE_VIEW_ZONE}: a three-take shot shows its three takes, or the one a phone is held for`, async ({
  page,
}, info): Promise<void> => {
  await page.goto(`/zone/${THREE_VIEW_ZONE}/`)
  const items = await threeTakeItems(page)
  expect(items.length, 'three-take shots at a three-view pin').toBeGreaterThan(
    MIN_THREE_TAKE_SHOTS,
  )
  const phone = info.project.name === 'webkit-phone'
  await expectTakes(page, items, phone ? UPRIGHT : WIDE)
  if (phone) {
    await page.setViewportSize({ width: 874, height: 402 })
    await expectTakes(page, items, SIDEWAYS)
  }
})

for (const zone of ZONES.filter(
  (each): boolean => each.slug !== THREE_VIEW_ZONE,
)) {
  test(`${zone.slug}: every three-take shot at its pin shows its takes for the screen`, async ({
    page,
  }, info): Promise<void> => {
    await page.goto(`/zone/${zone.slug}/`)
    test.skip(
      (await page.locator('.hero.has-media').count()) === 0,
      'no media library at this pin',
    )
    const items = await threeTakeItems(page)
    const phone = info.project.name === 'webkit-phone'
    await expectTakes(page, items, phone ? UPRIGHT : WIDE)
  })
}
