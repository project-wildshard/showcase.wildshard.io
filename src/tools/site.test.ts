import assert from 'node:assert/strict'
import { access, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { build, titleOf } from './site.ts'

test('titleOf reads the page title', (): void => {
  assert.equal(
    titleOf('<html><title> Wildshard Showcase </title></html>'),
    'Wildshard Showcase',
  )
  assert.equal(titleOf('<html></html>'), undefined)
})

test('build copies the empty home page', async (): Promise<void> => {
  const out = await mkdtemp(path.join(tmpdir(), 'showcase-site-'))
  try {
    assert.equal(await build(out), 'Wildshard Showcase')
    await access(path.join(out, 'index.html'))
  } finally {
    await rm(out, { recursive: true, force: true })
  }
})
