// A still's size in pixels, read from its first bytes (SHOWCASE-MEDIA SM2), so every <img> on the site carries its
// real width and height and the page never jumps as pictures load.
import { open } from 'node:fs/promises'

const HEAD_BYTES = 65_536
const NONE = 0
const ONE = 1
const MARKER = 255
const SOI_LENGTH = 2
const SEGMENT_HEADER = 2
const SOF_HEIGHT = 5
const SOF_WIDTH = 7
const SOF_FIRST = 192
const SOF_LAST = 207
const DHT = 196
const JPG = 200
const DAC = 204
/** In the SOF range but not a frame header. */
const NOT_SOF = new Set([DHT, JPG, DAC])
const PNG_SIGNATURE = 2_303_741_511
const PNG_WIDTH = 16
const PNG_HEIGHT = 20
const PNG_HEADER = 24

interface Size {
  readonly width: number
  readonly height: number
}

const NO_SIZE: Size = { width: NONE, height: NONE }

function isSof(marker: number): boolean {
  return marker >= SOF_FIRST && marker <= SOF_LAST && !NOT_SOF.has(marker)
}

function pngSize(view: Readonly<DataView>): Size | undefined {
  if (view.byteLength < PNG_HEADER || view.getUint32(NONE) !== PNG_SIGNATURE) {
    return undefined
  }
  return {
    width: view.getUint32(PNG_WIDTH),
    height: view.getUint32(PNG_HEIGHT),
  }
}

/** Walks a JPEG's segments to its frame header. */
function jpegSize(view: Readonly<DataView>): Size {
  let at = SOI_LENGTH
  while (at + SOF_WIDTH + ONE < view.byteLength) {
    if (view.getUint8(at) !== MARKER) {
      return NO_SIZE
    }
    if (isSof(view.getUint8(at + ONE))) {
      return {
        width: view.getUint16(at + SOF_WIDTH),
        height: view.getUint16(at + SOF_HEIGHT),
      }
    }
    at += SEGMENT_HEADER + view.getUint16(at + SEGMENT_HEADER)
  }
  return NO_SIZE
}

/** A JPEG's or PNG's size from its first bytes; zero by zero when it is neither. */
function imageSize(head: Readonly<Uint8Array>): Size {
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength)
  return pngSize(view) ?? jpegSize(view)
}

async function sizeOf(file: string): Promise<Size> {
  const handle = await open(file)
  try {
    const head = new Uint8Array(HEAD_BYTES)
    const { bytesRead } = await handle.read(head, NONE, HEAD_BYTES, NONE)
    return imageSize(head.subarray(NONE, bytesRead))
  } finally {
    await handle.close()
  }
}

export { imageSize, sizeOf }
export type { Size }
