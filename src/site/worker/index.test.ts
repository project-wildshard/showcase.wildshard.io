/* oxlint-disable typescript/prefer-readonly-parameter-types -- requests and arrays the fakes fill are live handles */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import worker from './index.ts'

import type { Env } from './index.ts'

// The media Worker against made-up assets: a 10-byte "video" that arrives in three chunks with no length, as the
// assets binding sends it.
const BYTES = Uint8Array.from({ length: 10 }, (_unused, index): number => index)
const CHUNKS = [BYTES.subarray(0, 3), BYTES.subarray(3, 7), BYTES.subarray(7)]
const URL_MP4 = 'https://showcase.test/media/z/aaaaaaa/trailer/t.mp4'

function assets(seen: string[]): Env {
  return {
    ASSETS: {
      fetch: async (request: Readonly<Request>): Promise<Response> => {
        seen.push(request.headers.get('range') ?? 'no range')
        const body = new ReadableStream<Uint8Array>({
          start(controller): void {
            for (const chunk of CHUNKS) {
              controller.enqueue(chunk)
            }
            controller.close()
          },
        })
        return await Promise.resolve(
          new Response(body, {
            headers: { 'content-length': '10', 'content-type': 'video/mp4' },
          }),
        )
      },
    },
  }
}

async function get(
  range?: string,
): Promise<{ response: Response; bytes: number[]; seen: string[] }> {
  const seen: string[] = []
  const headers = range === undefined ? {} : { range }
  const response = await worker.fetch(
    new Request(URL_MP4, { headers }),
    assets(seen),
  )
  const bytes = [...new Uint8Array(await response.arrayBuffer())]
  return { response, bytes, seen }
}

test('a range across chunks answers 206 with just those bytes', async (): Promise<void> => {
  const { response, bytes, seen } = await get('bytes=2-7')
  assert.equal(response.status, 206)
  assert.deepEqual(bytes, [2, 3, 4, 5, 6, 7])
  assert.equal(response.headers.get('content-range'), 'bytes 2-7/10')
  assert.equal(response.headers.get('content-length'), '6')
  assert.deepEqual(seen, ['no range'])
})

test("Safari's first probe, an open range and a suffix", async (): Promise<void> => {
  const probe = await get('bytes=0-1')
  const open = await get('bytes=8-')
  const suffix = await get('bytes=-3')
  assert.deepEqual(probe.bytes, [0, 1])
  assert.deepEqual(open.bytes, [8, 9])
  assert.deepEqual(suffix.bytes, [7, 8, 9])
})

test('no range answers the whole file, saying it takes ranges and caches for good', async (): Promise<void> => {
  const { response, bytes } = await get()
  assert.equal(response.status, 200)
  assert.equal(bytes.length, 10)
  assert.equal(response.headers.get('accept-ranges'), 'bytes')
  assert.equal(
    response.headers.get('cache-control'),
    'public, max-age=31536000, immutable',
  )
})

test('a range past the end answers 416', async (): Promise<void> => {
  const { response } = await get('bytes=20-30')
  assert.equal(response.status, 416)
  assert.equal(response.headers.get('content-range'), 'bytes */10')
})
