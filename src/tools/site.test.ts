import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { build, titleOf } from './site.ts';

test('titleOf reads the page title', () => {
  assert.equal(titleOf('<html><title> Wildshard Showcase </title></html>'), 'Wildshard Showcase');
  assert.equal(titleOf('<html></html>'), undefined);
});

test('build copies the empty home page', () => {
  const out = mkdtempSync(join(tmpdir(), 'showcase-site-'));
  try {
    assert.equal(build(out), 'Wildshard Showcase');
    assert.ok(existsSync(join(out, 'index.html')));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
