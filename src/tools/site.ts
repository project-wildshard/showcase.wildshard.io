// The showcase site's build: copies src/site/ to dist/site/. Meta's showcase plan (SC4) grows it into the zone
// manifest and pinned clean room builds; until then the site is one empty page.
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SITE = join(ROOT, 'src', 'site');
export const OUT = join(ROOT, 'dist', 'site');

/** The page's <title>, or undefined when it has none. */
export function titleOf(html: string): string | undefined {
  return /<title>([^<]*)<\/title>/u.exec(html)?.[1]?.trim();
}

/** Copies the site into `out` and returns the home page's title. */
export function build(out: string = OUT): string {
  const title = titleOf(readFileSync(join(SITE, 'index.html'), 'utf8'));
  if (title === undefined || title === '') throw new Error('src/site/index.html has no <title>');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(SITE, out, { recursive: true });
  return title;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const title = build();
  process.stdout.write(`site: built "${title}" into ${OUT}\n`);
}
