// A static server for the built site, shaped like the Worker's static assets (meta showcase plan SC5 to SC8):
// `/dir` redirects to `/dir/`, a directory serves its index.html, and a miss serves /404.html with a 404.
// `node src/tools/serve.ts [--port 4604] [--dir dist/site]` serves until killed; the e2e smoke and the pin bump use it.
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { IncomingMessage, Server, ServerResponse } from 'node:http'
import path from 'node:path'
import { parseArgs } from 'node:util'

const DEFAULT_PORT = 4604
const ANY_PORT = 0
const HTTP_OK = 200
const HTTP_PARTIAL = 206
const HTTP_RANGE_NOT_SATISFIABLE = 416
const HTTP_MOVED = 308
const HTTP_NOT_FOUND = 404
const ARGV_SCRIPT = 1
const START = 0
const ONE = 1

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ktx2': 'image/ktx2',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
}

type Kind = 'file' | 'dir' | undefined

async function kindOf(file: string): Promise<Kind> {
  try {
    const info = await stat(file)
    return info.isDirectory() ? 'dir' : 'file'
  } catch {
    return undefined
  }
}

function typeOf(file: string): string {
  return TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
}

function send(res: ServerResponse, status: number, file: string): void {
  res.writeHead(status, { 'content-type': typeOf(file) })
  createReadStream(file).pipe(res)
}

/** The first and last byte a `Range: bytes=a-b` header asks of a file of `size` bytes, or undefined. */
function rangeOf(
  header: string,
  size: number,
): readonly [number, number] | undefined {
  const match = /^bytes=(?<first>\d*)-(?<last>\d*)$/u.exec(header)?.groups
  const first = match?.['first'] ?? ''
  const last = match?.['last'] ?? ''
  if (match === undefined || (first === '' && last === '')) {
    return undefined
  }
  const from =
    first === '' ? Math.max(size - Number(last), START) : Number(first)
  const to =
    first === '' || last === ''
      ? size - ONE
      : Math.min(Number(last), size - ONE)
  return from <= to ? [from, to] : undefined
}

interface Part {
  readonly size: number
  readonly range: readonly [number, number]
}

function sendRange(
  res: ServerResponse,
  file: string,
  { size, range }: Part,
): void {
  const [from, to] = range
  res.writeHead(HTTP_PARTIAL, {
    'content-type': typeOf(file),
    'content-range': `bytes ${String(from)}-${String(to)}/${String(size)}`,
    'content-length': String(to - from + ONE),
    'accept-ranges': 'bytes',
  })
  createReadStream(file, { start: from, end: to }).pipe(res)
}

/** A file, or the byte range of it the request asks for (WebKit plays video only from a server that answers one). */
async function sendFile(
  req: IncomingMessage,
  res: ServerResponse,
  file: string,
): Promise<void> {
  const header = req.headers.range
  if (header === undefined) {
    send(res, HTTP_OK, file)
    return
  }
  const { size } = await stat(file)
  const range = rangeOf(header, size)
  if (range === undefined) {
    res
      .writeHead(HTTP_RANGE_NOT_SATISFIABLE, {
        'content-range': `bytes */${String(size)}`,
      })
      .end()
  } else {
    sendRange(res, file, { size, range })
  }
}

/** A directory's index.html, or a redirect to the slashed path when the request left the slash off. */
async function directoryIndex(
  dir: string,
  url: Readonly<URL>,
): Promise<{ file?: string; redirect?: string }> {
  const index = path.join(dir, 'index.html')
  if ((await kindOf(index)) !== 'file') {
    return {}
  }
  return url.pathname.endsWith('/')
    ? { file: index }
    : { redirect: `${url.pathname}/${url.search}` }
}

/** What a request path resolves to: a file to send, a redirect to the slashed directory, or nothing. */
async function resolvePath(
  root: string,
  requestUrl: string,
): Promise<{ file?: string; redirect?: string }> {
  const url = new URL(requestUrl, 'http://localhost')
  const wanted = path.join(
    root,
    path.normalize(decodeURIComponent(url.pathname)),
  )
  if (!wanted.startsWith(root)) {
    return {}
  }
  const kind = await kindOf(wanted)
  if (kind === 'file') {
    return { file: wanted }
  }
  return kind === 'dir' ? await directoryIndex(wanted, url) : {}
}

async function respond(
  root: string,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const found = await resolvePath(root, req.url ?? '/')
  if (found.redirect !== undefined) {
    res.writeHead(HTTP_MOVED, { location: found.redirect }).end()
  } else if (found.file === undefined) {
    const notFound = path.join(root, '404.html')
    if ((await kindOf(notFound)) === 'file') {
      send(res, HTTP_NOT_FOUND, notFound)
    } else {
      res.writeHead(HTTP_NOT_FOUND).end()
    }
  } else {
    await sendFile(req, res, found.file)
  }
}

/** Serves `dir` on 127.0.0.1:`port` (0 picks a free port); resolves once it listens. */
async function serve(
  dir: string,
  port = ANY_PORT,
): Promise<{ server: Server; url: string }> {
  const root = path.resolve(dir)
  const server = createServer((req, res): void => {
    void respond(root, req, res)
  })
  const { promise, resolve } = Promise.withResolvers<boolean>()
  server.listen(port, '127.0.0.1', (): void => {
    resolve(true)
  })
  await promise
  const address = server.address()
  const bound =
    typeof address === 'object' && address !== null ? address.port : port
  return { server, url: `http://127.0.0.1:${String(bound)}` }
}

if (process.argv[ARGV_SCRIPT] === import.meta.filename) {
  const { values } = parseArgs({
    options: {
      port: { type: 'string', default: String(DEFAULT_PORT) },
      dir: { type: 'string', default: 'dist/site' },
    },
  })
  const { url } = await serve(values.dir, Number(values.port))
  process.stdout.write(`serving ${values.dir} at ${url}\n`)
}

export { serve }
