// A game that builds its own site (Nine Dragon V2, A24): its package.json has a `site` script, because a plain
// `vite build` of the room gives no game. `tools/site.mjs <out>` writes the game at the front door (index.html, its
// files under next/, every address relative, so it runs from /<slug>/ as it is), and `tools/films.mjs <folder>`
// fetches the file of the whole city from the room's release: it is not in the repo, and no street loads without it.
import { mkdir, readdir, rm } from 'node:fs/promises'
import path from 'node:path'

import { hasScript } from './prebuild.ts'

/** The half as large copy of the city that the built game asks for first; `<name>.city.gz` beside it is its fallback. */
const PACKED_CITY = /\.city\.\w+\.gz$/u

type Run = (
  command: string,
  args: readonly string[],
  cwd?: string,
) => Promise<unknown>

/** Whether the game builds its own site. */
function buildsOwnSite(packageJson: string): boolean {
  return hasScript(packageJson, 'site')
}

/** Builds the game at `src` into `out` with its own tools; fails without the city, for then only the title loads. */
async function buildOwnSite(src: string, out: string, run: Run): Promise<void> {
  await run(process.execPath, ['tools/site.mjs', out], src)
  // The same tool also fetches 0.5 GB of film for a makers' page the game never shows. With no looks listed it fetches
  // the city alone.
  const looks = path.join(src, 'project', 'looks')
  await rm(looks, { recursive: true, force: true })
  await mkdir(looks, { recursive: true })
  const films = path.join(out, 'next', 'films')
  await run(process.execPath, ['tools/films.mjs', films], src)
  const names = await readdir(films)
  if (!names.some((name): boolean => PACKED_CITY.test(name))) {
    throw new Error(`${films}: no packed city`)
  }
}

export { buildOwnSite, buildsOwnSite }
export type { Run }
