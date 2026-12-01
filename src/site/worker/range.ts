// The byte range a `Range` header asks for (SHOWCASE-MEDIA): shared by the Worker and the local server, so both answer
// a range the same way. Safari plays video only from a server that answers one.
const START = 0
const ONE = 1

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

export { rangeOf }
