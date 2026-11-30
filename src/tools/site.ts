// The showcase site's build: copies src/site/ to dist/site/. Meta's showcase plan (SC4) grows it into the zone
// manifest and pinned clean room builds; until then the site is one empty page.
import { cp, mkdir, readFile, rm } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const SITE = path.join(ROOT, 'src', 'site')
const OUT = path.join(ROOT, 'dist', 'site')
const ARGV_SCRIPT = 1

/** The page's <title>, or undefined when it has none. */
function titleOf(html: string): string | undefined {
  return /<title>(?<title>[^<]*)<\/title>/u
    .exec(html)
    ?.groups?.['title']?.trim()
}

/** Copies the site into `out` and returns the home page's title. */
async function build(out: string = OUT): Promise<string> {
  const title = titleOf(await readFile(path.join(SITE, 'index.html'), 'utf8'))
  if (title === undefined || title === '') {
    throw new Error('src/site/index.html has no <title>')
  }
  await rm(out, { recursive: true, force: true })
  await mkdir(out, { recursive: true })
  await cp(SITE, out, { recursive: true })
  return title
}

if (process.argv[ARGV_SCRIPT] === import.meta.filename) {
  const title = await build()
  process.stdout.write(`site: built "${title}" into ${OUT}\n`)
}

export { build, OUT, SITE, titleOf }
