import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

import { readLibrary } from './library.ts'

// A made-up library whose trailers are named for what they show, not only for their length (J507: never a copy of a
// real zone): a main cut, and two shorter ones of one length that the README names sky first.
const README = [
  '# Trailers',
  '',
  '- game-main-40s.mp4, game-sky-20s.mp4, game-sea-20s.mp4',
  '',
  '## The cuts',
  '',
  '### Main, 40 s',
  '',
  'The zone from end to end.',
  '',
  '## The sky, 20 s',
  '',
  'Above it all.',
  '',
].join('\n')

const FILES: Readonly<Record<string, string>> = {
  'README.md': '# Media\n',
  'trailer/README.md': README,
  'trailer/game-main-40s.mp4': 'video',
  'trailer/game-main-40s-portrait.mp4': 'video',
  'trailer/game-sea-20s.mp4': 'video',
  'trailer/game-sky-20s.mp4': 'video',
  'trailer/game-sky-20s-portrait.mp4': 'video',
}

const roots: string[] = []

async function libraryOf(
  files: Readonly<Record<string, string>>,
): Promise<NonNullable<Awaited<ReturnType<typeof readLibrary>>>> {
  const root = await mkdtemp(path.join(tmpdir(), 'showcase-trailers-'))
  roots.push(root)
  for (const [name, body] of Object.entries(files)) {
    const file = path.join(root, name)
    // oxlint-disable-next-line eslint/no-await-in-loop -- a handful of tiny files
    await mkdir(path.dirname(file), { recursive: true })
    // oxlint-disable-next-line eslint/no-await-in-loop -- as above
    await writeFile(file, body)
  }
  const read = await readLibrary(root)
  if (read === undefined) {
    assert.fail('the library reads')
  }
  return read
}

after(async (): Promise<void> => {
  await Promise.all(
    roots.map(async (root): Promise<void> => {
      await rm(root, { recursive: true, force: true })
    }),
  )
})

test('the loop is the shortest cut, the README naming its first, in both shapes', async (): Promise<void> => {
  const { library } = await libraryOf(FILES)
  assert.equal(library.short.landscape?.video, 'trailer/game-sky-20s.mp4')
  assert.equal(
    library.short.portrait?.video,
    'trailer/game-sky-20s-portrait.mp4',
  )
})

test('the press plays the main cut, with the words under its heading, a `###` one too', async (): Promise<void> => {
  const { library } = await libraryOf(FILES)
  assert.equal(library.long.landscape?.video, 'trailer/game-main-40s.mp4')
  assert.equal(library.trailerText, 'The zone from end to end.')
})

test('every cut counts once, and a cut the site never shows is not published', async (): Promise<void> => {
  const { library, files } = await libraryOf(FILES)
  assert.equal(library.cuts, 3)
  assert.equal(files.includes('trailer/game-sea-20s.mp4'), false)
})

test('with no main cut the press plays the longest', async (): Promise<void> => {
  const { library } = await libraryOf(
    Object.fromEntries([
      ...Object.entries(FILES).filter(
        (entry: readonly [string, string]): boolean =>
          !entry[0].startsWith('trailer/game-main-'),
      ),
      ['trailer/game-sea-25s.mp4', 'video'],
    ]),
  )
  assert.equal(library.long.landscape?.video, 'trailer/game-sea-25s.mp4')
})
