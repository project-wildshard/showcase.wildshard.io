/* oxlint-disable typescript/prefer-readonly-parameter-types -- Playwright pages and DOM elements are live handles */
import { expect, test } from '@playwright/test'

import { loadZones } from '../tools/zones.ts'

import type { Locator, Page } from '@playwright/test'

// SHOWCASE-MEDIA SM8: each zone page with a media library, in headless Chromium and in headless WebKit held upright at
// 402 x 874. Its hero picks the portrait trailer on the phone, where the zone has one, and the landscape one elsewhere;
// every picture and video it names answers 200, every video is muted, the page never scrolls sideways, and the lightbox
// opens, steps and closes. No test unmutes anything. Playback is checked only where the browser plays H.264 (Linux
// builds may not).
const ALL = await loadZones()
const ZONES = ALL.filter((zone): boolean => zone.badge !== 'placeholder')
const OK = 200
const SETTLE_MS = 1500

/** Every /media/ URL the page names in a src, poster or srcset. */
async function mediaUrls(page: Page): Promise<readonly string[]> {
  return await page.evaluate((): string[] => {
    const urls = new Set<string>()
    for (const node of document.querySelectorAll('[src], [poster], [srcset]')) {
      for (const name of ['src', 'poster', 'srcset']) {
        const value = node.getAttribute(name)
        if (value?.startsWith('/media/') === true) {
          urls.add(value)
        }
      }
    }
    return [...urls]
  })
}

async function canPlayMp4(page: Page): Promise<boolean> {
  return await page.evaluate(
    (): boolean =>
      document.createElement('video').canPlayType('video/mp4') !== '',
  )
}

async function expectMediaAnswers(page: Page): Promise<void> {
  const urls = await mediaUrls(page)
  expect(urls.length).toBeGreaterThan(10)
  const statuses = await Promise.all(
    urls.map(async (url): Promise<string> => {
      const response = await page.request.fetch(url, { method: 'HEAD' })
      return `${String(response.status())} ${url}`
    }),
  )
  expect(
    statuses.filter((line): boolean => !line.startsWith(String(OK))),
  ).toEqual([])
}

async function expectFits(page: Page): Promise<void> {
  const width = await page.evaluate(
    (): number => document.documentElement.scrollWidth,
  )
  expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
}

/** The hero plays the zone's portrait cut, when it has one, on the phone and the landscape cut elsewhere, where the
 * browser plays H.264. */
async function expectHeroCut(page: Page, phone: boolean): Promise<void> {
  if (!(await canPlayMp4(page))) {
    return
  }
  const hero = page.locator('video[data-hero]')
  await expect(hero).toHaveClass(/\bon\b/u, { timeout: 15_000 })
  const source = await hero.evaluate(
    (video: HTMLVideoElement): string => video.currentSrc,
  )
  const portraits = await hero.locator('source[src$="-portrait.mp4"]').count()
  expect(source.includes('-portrait.mp4')).toBe(phone && portraits > 0)
}

async function expectAllMuted(page: Page): Promise<void> {
  const unmuted = await page.evaluate(
    (): number =>
      [...document.querySelectorAll('video')].filter(
        (video): boolean => !video.muted,
      ).length,
  )
  expect(unmuted).toBe(0)
}

async function expectPlayingMuted(video: Locator): Promise<void> {
  await expect
    .poll(
      async (): Promise<boolean> =>
        await video.evaluate((each: HTMLVideoElement): boolean => !each.paused),
    )
    .toBe(true)
  expect(
    await video.evaluate((each: HTMLVideoElement): boolean => each.muted),
  ).toBe(true)
}

for (const zone of ZONES) {
  test(`${zone.slug}: its media all answers, muted, the right trailer for the screen`, async ({
    page,
  }, info): Promise<void> => {
    await page.goto(`/zone/${zone.slug}/`)
    test.skip(
      (await page.locator('.hero.has-media').count()) === 0,
      'no media library at this pin',
    )
    await expectMediaAnswers(page)
    await expectFits(page)
    await expectHeroCut(page, info.project.name === 'webkit-phone')
    await expectAllMuted(page)
  })
}

/** Steps right in the open lightbox: the title changes and the caption shows. */
async function expectSteps(page: Page): Promise<void> {
  const dialog = page.locator('dialog.lightbox')
  const title = await dialog.locator('h3').textContent()
  await page.keyboard.press('ArrowRight')
  await expect(dialog.locator('h3')).not.toHaveText(title ?? '')
  await expect(dialog.locator('dl')).toContainText(/what/iu)
}

test('the lightbox opens a tile, steps with the arrow keys and closes on Escape', async ({
  page,
}): Promise<void> => {
  await page.goto('/zone/nine-dragon/')
  test.skip(
    (await page.locator('.hero.has-media').count()) === 0,
    'no media library at this pin',
  )
  const first = page.locator('figure[data-item] [data-open]').first()
  await first.scrollIntoViewIfNeeded()
  await first.click()
  const dialog = page.locator('dialog.lightbox')
  await expect(dialog).toBeVisible()
  await expectSteps(page)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('a clip on screen plays, muted', async ({ page }): Promise<void> => {
  await page.goto('/zone/nine-dragon/')
  test.skip(!(await canPlayMp4(page)), 'this browser build plays no H.264')
  const clip = page.locator('video[data-inview]').first()
  await clip.scrollIntoViewIfNeeded()
  await page.waitForTimeout(SETTLE_MS)
  await expectPlayingMuted(clip)
})

test('a home card plays its trailer, muted, under a mouse', async ({
  page,
}, info): Promise<void> => {
  test.skip(info.project.name === 'webkit-phone', 'a phone has no hover')
  await page.goto('/')
  test.skip(!(await canPlayMp4(page)), 'this browser build plays no H.264')
  const card = page.locator('article.card[data-slug="nine-dragon"]')
  await card.hover()
  const video = card.locator('video[data-hover]')
  await expectPlayingMuted(video)
})
