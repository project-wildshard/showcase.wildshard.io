// Which of a library's trailer cuts the site loops and which plays on a press (Jake, 2026-12-16, A14). A clean room
// names its cuts as it likes, `<stem>-<seconds>s.mp4` (`-portrait` before `.mp4` for the tall shape): the hero and
// the card loop the shortest, and "Watch the trailer" plays the one named main, else the longest. Between cuts of one
// length the trailer README's order decides: the one it names first.

const CUT = /^(?<stem>.+-(?<seconds>\d+)s)(?<portrait>-portrait)?\.mp4$/u
const MAIN = /-main-\d+s$/u
const NOT_FOUND = -1

/** One trailer cut: its file stem (`game-30s`), how long it runs, and its file in each shape it comes in. */
interface Reel {
  readonly stem: string
  readonly seconds: number
  readonly files: Partial<Record<'landscape' | 'portrait', string>>
}

/** The trailer folder's cuts, in the order the trailer README first names them, then by name. */
function reelsOf(names: readonly string[], readme: string): readonly Reel[] {
  const reels = new Map<string, Reel>()
  for (const name of names.toSorted()) {
    const match = CUT.exec(name)?.groups
    const stem = match?.['stem']
    if (match !== undefined && stem !== undefined) {
      const shape = match['portrait'] === undefined ? 'landscape' : 'portrait'
      const reel = reels.get(stem) ?? {
        stem,
        seconds: Number(match['seconds']),
        files: {},
      }
      reels.set(stem, { ...reel, files: { ...reel.files, [shape]: name } })
    }
  }
  const named = (reel: Reel): number => {
    const at = readme.indexOf(reel.stem)
    return at === NOT_FOUND ? Number.MAX_SAFE_INTEGER : at
  }
  return [...reels.values()].toSorted(
    (one, two): number => named(one) - named(two),
  )
}

/** The cut the site loops: the shortest. */
function loopOf(reels: readonly Reel[]): Reel | undefined {
  let best: Reel | undefined = undefined
  for (const reel of reels) {
    if (best === undefined || reel.seconds < best.seconds) {
      best = reel
    }
  }
  return best
}

/** The cut "Watch the trailer" plays: the one named main, else the longest. */
function mainOf(reels: readonly Reel[]): Reel | undefined {
  let best = reels.find((reel): boolean => MAIN.test(reel.stem))
  if (best !== undefined) {
    return best
  }
  for (const reel of reels) {
    if (best === undefined || reel.seconds > best.seconds) {
      best = reel
    }
  }
  return best
}

export { loopOf, mainOf, reelsOf }
export type { Reel }
