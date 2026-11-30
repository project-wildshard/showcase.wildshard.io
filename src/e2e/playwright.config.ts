import { fileURLToPath } from 'node:url'

import { defineConfig, devices } from '@playwright/test'

import { KEYCHAIN_ARGS } from '../scripts/.kit/chromium-keychain.mjs'

import type { PlaywrightTestConfig } from '@playwright/test'

// The showcase e2e smoke (meta showcase plan SC4 to SC6): the built site, served the way the Worker serves it.
// Headless, muted, mock keychain (KEYCHAIN_ARGS carries --mute-audio). On a Mac the games render on Metal; on a CI
// runner, on SwiftShader.
const E2E_PORT = 4614
const BASE_URL = `http://127.0.0.1:${String(E2E_PORT)}`
const BUILD_TIMEOUT = 900_000
const GPU_ARGS =
  process.platform === 'darwin'
    ? ['--use-angle=metal']
    : ['--enable-unsafe-swiftshader']

const config: PlaywrightTestConfig = defineConfig({
  testDir: '.',
  outputDir: fileURLToPath(new URL('test-results', import.meta.url)),
  forbidOnly: process.env['CI'] !== undefined,
  reporter: process.env['CI'] === undefined ? 'list' : 'github',
  timeout: 90_000,
  use: { baseURL: BASE_URL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        launchOptions: { args: [...KEYCHAIN_ARGS, ...GPU_ARGS] },
      },
    },
    {
      // Jake's phone held upright (iPhone 17 Pro, 402 x 874); the pages only, the games boot in chromium.
      name: 'webkit-phone',
      grepInvert: /@boot/u,
      use: {
        ...devices['iPhone 15 Pro'],
        viewport: { width: 402, height: 874 },
      },
    },
  ],
  webServer: {
    command:
      'node src/tools/site.ts && node src/tools/serve.ts --port 4614 --dir dist/site',
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    url: `${BASE_URL}/`,
    reuseExistingServer: false,
    timeout: BUILD_TIMEOUT,
  },
})

export default config
