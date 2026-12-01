// The Worker in front of /media/ (SHOWCASE-MEDIA SM11). Workers static assets answer a `Range` request with the whole
// file and a 200, and Safari, Jake's phone included, then refuses to play the video. wrangler.jsonc routes /media/
// videos here first (`run_worker_first`); this fetches the file from the assets and answers the range with a 206.
// Everything else is static assets, as before.
/* oxlint-disable typescript/prefer-readonly-parameter-types -- requests, responses and streams are live handles */
import { rangeOf } from './range.ts'

interface Assets {
  readonly fetch: (request: Request) => Promise<Response>
}

interface Env {
  readonly ASSETS: Assets
}

const OK = 200
const PARTIAL = 206
const NOT_SATISFIABLE = 416
const ONE = 1
const IMMUTABLE = 'public, max-age=31536000, immutable'

/** The asset's own headers, saying it takes ranges and is cached for good (the pin is in every media path). */
function mediaHeaders(asset: Response): Headers {
  const headers = new Headers(asset.headers)
  headers.set('accept-ranges', 'bytes')
  headers.set('cache-control', IMMUTABLE)
  return headers
}

/** The range a request asks of a file: a 206 with its bytes, or a 416 when it lies past the end. */
function answerRange(
  asset: Response,
  bytes: Uint8Array<ArrayBuffer>,
  header: string,
): Response {
  const size = bytes.byteLength
  const range = rangeOf(header, size)
  if (range === undefined) {
    return new Response(undefined, {
      status: NOT_SATISFIABLE,
      headers: { 'content-range': `bytes */${String(size)}` },
    })
  }
  const [from, to] = range
  const headers = mediaHeaders(asset)
  headers.set(
    'content-range',
    `bytes ${String(from)}-${String(to)}/${String(size)}`,
  )
  headers.set('content-length', String(to - from + ONE))
  return new Response(bytes.subarray(from, to + ONE), {
    status: PARTIAL,
    headers,
  })
}

/** The asset as static assets would answer it, without the Range header they ignore. */
async function wholeAsset(request: Request, env: Env): Promise<Response> {
  const asked = new Headers(request.headers)
  asked.delete('range')
  return await env.ASSETS.fetch(
    new Request(request.url, { method: request.method, headers: asked }),
  )
}

/**
 * A media file, or the range of it the request asks for. The assets binding streams a file without its length, so a
 * range reads the file whole (a video here is at most 25 MiB, the static assets cap) and answers from that.
 */
async function media(request: Request, env: Env): Promise<Response> {
  const asset = await wholeAsset(request, env)
  const header = request.headers.get('range')
  if (header === null || request.method !== 'GET' || asset.status !== OK) {
    return new Response(asset.body, {
      status: asset.status,
      headers: mediaHeaders(asset),
    })
  }
  const bytes = new Uint8Array(await asset.arrayBuffer())
  return answerRange(asset, bytes, header)
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    return pathname.startsWith('/media/')
      ? await media(request, env)
      : await env.ASSETS.fetch(request)
  },
}

// oxlint-disable-next-line import/no-default-export -- a Worker module's handler is its default export
export default worker
export type { Env }
