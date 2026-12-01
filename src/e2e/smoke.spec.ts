import { expect, test } from '@playwright/test'

import { loadZones } from '../tools/zones.ts'

import type { Zone } from '../tools/zones.ts'
import type { ConsoleMessage } from '@playwright/test'

// Meta showcase plan SC4 to SC6. Each game boots from its pinned build at /<slug>/ with no error logged; the home
// page has nine cards; every zone page opens, a playable one boots its game and a placeholder one says in development.
const ZONES = await loadZones()
const PLAYABLE = ZONES.filter(
  (zone: Zone): boolean => zone.badge !== 'placeholder',
)
const PLACEHOLDERS = ZONES.filter(
  (zone: Zone): boolean => zone.badge === 'placeholder',
)
const SETTLE_MS = 8000

test('the home page shows nine cards and never scrolls sideways', async ({
  page,
}): Promise<void> => {
  await page.goto('/')
  await expect(page.locator('article.card')).toHaveCount(9)
  await expect(
    page.locator('article.card[data-badge="placeholder"] a.play'),
  ).toHaveCount(0)
  await Promise.all([
    ...PLAYABLE.map(async (zone: Zone): Promise<void> => {
      await expect(
        page.locator(`article.card[data-slug="${zone.slug}"] a.play`),
      ).toHaveAttribute('href', `/${zone.slug}/`)
    }),
    ...PLACEHOLDERS.map(async (zone: Zone): Promise<void> => {
      await expect(
        page.locator(`article.card[data-slug="${zone.slug}"] .play.off`),
      ).toHaveText('In development')
    }),
  ])
  const width = await page.evaluate(
    (): number => document.documentElement.scrollWidth,
  )
  expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
  await page.screenshot({
    path: test.info().outputPath('home.png'),
    fullPage: true,
  })
})

test('the trailer button sits above the cards and opens the trailer, muted, in a dialog', async ({
  page,
}): Promise<void> => {
  await page.goto('/')
  const button = page.locator('.intro [data-trailer]')
  await expect(button).toBeVisible()
  const top = await page.locator('article.card').first().boundingBox()
  expect(top?.y ?? Infinity).toBeLessThan(page.viewportSize()?.height ?? 0)
  await button.click()
  const video = page.locator('dialog.trailer[open] video')
  await expect(video).toHaveAttribute(
    'src',
    /^\/media\/trailer\/[0-9a-f]{12}\/[^/]+\.mp4$/u,
  )
  await expect(video).toHaveJSProperty('muted', true)
})

test("the trailer's poster answers and its video answers a range with a 206", async ({
  page,
}): Promise<void> => {
  await page.goto('/')
  const video = page.locator('dialog.trailer video')
  const poster = await page.request.fetch(
    (await video.getAttribute('poster')) ?? '',
    { method: 'HEAD' },
  )
  expect(poster.status()).toBe(200)
  const part = await page.request.fetch(
    (await video.getAttribute('src')) ?? '',
    { headers: { range: 'bytes=0-1' } },
  )
  expect(part.status()).toBe(206)
  expect(part.headers()['content-range']).toMatch(/^bytes 0-1\/\d+$/u)
})

test('a playable card opens its game', async ({ page }): Promise<void> => {
  await page.goto('/')
  await page.locator('article.card[data-slug="showcase"] a.play').click()
  await expect(page).toHaveURL(/\/showcase\/$/u)
  await expect(page.locator('canvas').first()).toBeAttached()
})

for (const zone of PLACEHOLDERS) {
  test(`${zone.slug}: its page says in development and has no Play`, async ({
    page,
  }): Promise<void> => {
    // Reached from another zone page and measured at once: on the live site in WebKit the fallback font, before the
    // web fonts landed, set the big name and the top bar wider than the screen (11-29).
    await page.goto(`/zone/${PLAYABLE[0]?.slug ?? ''}/`)
    await page.goto(`/zone/${zone.slug}/`)
    const width = await page.evaluate(
      (): number => document.documentElement.scrollWidth,
    )
    expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
    await expect(page.locator('h1')).toHaveText(zone.game)
    await expect(page.locator('.hero .dev')).toHaveText('In development')
    await expect(page.locator('a.play')).toHaveCount(0)
    await expect(page.locator('.description p').first()).toBeVisible()
  })
}

for (const zone of PLAYABLE) {
  test(`${zone.slug}: its page plays its game @boot`, async ({
    page,
  }): Promise<void> => {
    await page.goto(`/zone/${zone.slug}/`)
    // Every error the page logs from here on: uncaught errors, console errors and failed requests.
    const errors: string[] = []
    page.on('pageerror', (error: Readonly<Error>): void => {
      errors.push(`pageerror: ${error.message}`)
    })
    page.on('console', (message: Readonly<ConsoleMessage>): void => {
      if (message.type() === 'error') {
        errors.push(`console: ${message.text()}`)
      }
    })
    page.on('requestfailed', (request): void => {
      // The hero trailer still loading when Play leaves the page is cut off by the browser, not broken (SHOWCASE-MEDIA).
      const cutOff =
        request.url().includes('/media/') &&
        request.failure()?.errorText === 'net::ERR_ABORTED'
      if (!cutOff) {
        errors.push(`failed: ${request.url()}`)
      }
    })
    await page.locator('.hero a.play').click()
    await expect(page).toHaveURL(new RegExp(`/${zone.slug}/$`, 'u'))
    await expect(page.locator('canvas').first()).toBeAttached({
      timeout: 30_000,
    })
    await page.waitForTimeout(SETTLE_MS)
    expect(errors).toEqual([])
  })

  test(`${zone.slug}: its page fits the screen`, async ({
    page,
  }): Promise<void> => {
    await page.goto(`/zone/${zone.slug}/`)
    await expect(page.locator('.hero a.play')).toHaveAttribute(
      'href',
      `/${zone.slug}/`,
    )
    await expect(page.locator('h1')).toHaveText(zone.game)
    await expect(page.locator('#made-h')).toBeVisible()
    const width = await page.evaluate(
      (): number => document.documentElement.scrollWidth,
    )
    expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
  })
}
