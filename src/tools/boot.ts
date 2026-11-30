// A headless boot of one built game (meta showcase plan SC8): serve the build at /<slug>/, open it in headless,
// muted Chromium, wait for a canvas and a few seconds of play, and return every error the page logged. An empty list
// is a clean boot. The pin bump moves a pin only on a clean boot.
import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { chromium } from '@playwright/test'

import { KEYCHAIN_ARGS } from '../scripts/.kit/chromium-keychain.mjs'
import { serve } from './serve.ts'

import type { ConsoleMessage, Page } from '@playwright/test'

const SETTLE_MS = 8000
const CANVAS_MS = 30_000
const VIEWPORT = { width: 1280, height: 800 } as const
// On a Mac the games render on Metal; on a CI runner, on SwiftShader.
const GPU_ARGS =
  process.platform === 'darwin'
    ? ['--use-angle=metal']
    : ['--enable-unsafe-swiftshader']

/** Every error `page` logs from now on: uncaught errors, console errors and failed requests. */
// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a Playwright Page is a live handle we listen on
function watchErrors(page: Page): readonly string[] {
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
    errors.push(`failed: ${request.url()}`)
  })
  return errors
}

/** Opens `url` headless and returns what it logged; a missing canvas or a failed load counts as an error. */
async function bootUrl(url: string): Promise<readonly string[]> {
  const browser = await chromium.launch({
    headless: true,
    args: [...KEYCHAIN_ARGS, ...GPU_ARGS],
  })
  const page = await browser.newPage({ viewport: VIEWPORT })
  const errors = watchErrors(page)
  try {
    await page.goto(url)
    await page
      .locator('canvas')
      .first()
      .waitFor({ state: 'attached', timeout: CANVAS_MS })
    await page.waitForTimeout(SETTLE_MS)
    return errors
  } catch (error) {
    return [
      ...errors,
      `boot: ${error instanceof Error ? error.message : String(error)}`,
    ]
  } finally {
    await browser.close()
  }
}

/** Serves the build in `dir` at /`slug`/ and boots it; returns the errors it logged (none is a clean boot). */
async function bootBuild(
  dir: string,
  slug: string,
): Promise<readonly string[]> {
  const root = await mkdtemp(path.join(tmpdir(), 'showcase-boot-'))
  await cp(dir, path.join(root, slug), { recursive: true })
  const { server, url } = await serve(root)
  try {
    return await bootUrl(`${url}/${slug}/`)
  } finally {
    server.close()
    await rm(root, { recursive: true, force: true })
  }
}

export { bootBuild, bootUrl }
