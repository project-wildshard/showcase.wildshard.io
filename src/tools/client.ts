// The page script (SHOWCASE-MEDIA SM5): src/site/client/*.ts, its types stripped by Node into /client/*.js, each
// `./x.ts` import pointed at `./x.js`. The site has no bundler; the browser loads the modules as they are.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'

import { ROOT } from './zones.ts'

const CLIENT = path.join(ROOT, 'src', 'site', 'client')

/** One client module as the browser loads it. */
function toJs(source: string): string {
  return stripTypeScriptTypes(source).replaceAll(
    /(?<from>from '\.\/[\w-]+)\.ts'/gu,
    "$<from>.js'",
  )
}

async function writeClient(out: string): Promise<void> {
  const names = await readdir(CLIENT)
  const modules = names.filter(
    (name): boolean => name.endsWith('.ts') && !name.endsWith('.test.ts'),
  )
  await mkdir(path.join(out, 'client'), { recursive: true })
  await Promise.all(
    modules.map(async (name): Promise<void> => {
      const source = await readFile(path.join(CLIENT, name), 'utf8')
      await writeFile(
        path.join(out, 'client', name.replace(/\.ts$/u, '.js')),
        toJs(source),
      )
    }),
  )
}

export { toJs, writeClient }
