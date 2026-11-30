import assert from 'node:assert/strict'
import { test } from 'node:test'

import { prebuildCommand } from './prebuild.ts'

// A game that bakes data in its prebuild script (Brasscap's terrain) gets it run before `vite build`.
test("a game's prebuild script runs with its own package manager", (): void => {
  const pkg = JSON.stringify({ scripts: { prebuild: 'tsx bake.ts' } })
  assert.deepEqual(prebuildCommand(pkg, true), ['npm', 'run', 'prebuild'])
  assert.deepEqual(prebuildCommand(pkg, false), ['pnpm', 'run', 'prebuild'])
})

test('a game with no prebuild script runs nothing', (): void => {
  const build = JSON.stringify({ scripts: { build: 'vite build' } })
  assert.deepEqual(prebuildCommand(build, true), [])
  assert.deepEqual(prebuildCommand(JSON.stringify({ name: 'x' }), false), [])
})
