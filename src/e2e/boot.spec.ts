import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { bootBuild } from '../tools/boot.ts'

// Meta showcase plan SC8: the pin bump's real headless boot, on two tiny made-up games. One draws a canvas and
// boots clean; the other throws while it starts, and the boot reports it.
const CLEAN =
  '<!doctype html><canvas></canvas><script>document.title = "ok"</script>'
const BROKEN =
  '<!doctype html><canvas></canvas><script>throw new Error("the game broke at start")</script>'

async function gameDir(page: string): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'showcase-boot-spec-'))
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, 'index.html'), page)
  return dir
}

test('a game that starts clean boots with no errors @boot', async (): Promise<void> => {
  const dir = await gameDir(CLEAN)
  try {
    expect(await bootBuild(dir, 'tiny')).toEqual([])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a game that throws at start fails its boot @boot', async (): Promise<void> => {
  const dir = await gameDir(BROKEN)
  try {
    const errors = await bootBuild(dir, 'tiny')
    expect(errors.join('\n')).toContain('the game broke at start')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
