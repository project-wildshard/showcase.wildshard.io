// Building one exported game (meta showcase plan SC4): its own install and `prebuild` script, then
// `vite build --base /<slug>/`. A game with a `site` script builds itself instead (own-site.ts).
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { buildOwnSite, buildsOwnSite } from './own-site.ts'
import { prebuildCommand } from './prebuild.ts'
import { exists, run } from './run.ts'

/** Installs the game's own dependencies the way its lockfile says, outside any parent pnpm workspace. */
async function install(src: string, npm: boolean): Promise<void> {
  if (npm) {
    await run('npm', ['ci', '--no-audit', '--no-fund'], src)
    return
  }
  await run('pnpm', ['install', '--frozen-lockfile', '--ignore-workspace'], src)
}

/** Builds the installed game at `src` into `out` with vite, every URL under `/<slug>/`. */
async function viteBuild(
  src: string,
  slug: string,
  out: string,
): Promise<void> {
  const vite = path.join(src, 'node_modules', '.bin', 'vite')
  await run(
    vite,
    [
      'build',
      '--base',
      `/${slug}/`,
      '--outDir',
      out,
      '--emptyOutDir',
      '--logLevel',
      'warn',
    ],
    src,
  )
}

/** Installs and builds the game at `src` into `out`, ready to be served at `/<slug>/`. */
async function buildGame(
  src: string,
  slug: string,
  out: string,
): Promise<void> {
  const npm = await exists(path.join(src, 'package-lock.json'))
  const pkg = await readFile(path.join(src, 'package.json'), 'utf8')
  await install(src, npm)
  const [command, ...args] = prebuildCommand(pkg, npm)
  if (command !== undefined) {
    await run(command, args, src)
  }
  await (buildsOwnSite(pkg)
    ? buildOwnSite(src, out, run)
    : viteBuild(src, slug, out))
}

export { buildGame }
