// Which of a library's trailer cuts the site loops and which plays on a press (Jake, 2026-12-16, A14). A clean room
// names its cuts as it likes, `<stem>-<seconds>s.mp4` (`-portrait` before `.mp4` for the tall shape): the hero and
// the card loop the shortest, and "Watch the trailer" plays the one named main, else the longest. Between cuts of one
// length the trailer README's order decides: the one it names first.
// A cut may have two twins made for the site (Jake, 2026-12-18, A17), since a master can pass the Worker's 25 MiB a
// file: `-web.mp4` (with sound), which the press plays in the cut's place, and `-loop.mp4` (silent, no title card),
// which the hero and the card loop. A cut with a web copy never has its master published.

const CUT =
  /^(?<stem>.+-(?<seconds>\d+)s)(?:-(?<copy>portrait|web|loop))?\.mp4$/u
const MAIN = /-main-\d+s$/u
const NOT_FOUND = -1
const NONE = 0

type Copy = 'landscape' | 'loop' | 'portrait' | 'web'

/** One trailer cut: its file stem (`game-30s`), how long it runs, and its files: each shape, and its web twins. */
interface Reel {
  readonly stem: string
  readonly seconds: number
  readonly files: Readonly<Partial<Record<Copy, string>>>
}

/** The file that stands for a cut in each shape. */
type Shapes = Readonly<Partial<Record<'landscape' | 'portrait', string>>>

function copyOf(name: string | undefined): Copy {
  return name === 'portrait' || name === 'web' || name === 'loop'
    ? name
    : 'landscape'
}

/** The trailer folder's cuts, in the order the trailer README first names them, then by name. */
function reelsOf(names: readonly string[], readme: string): readonly Reel[] {
  const reels = new Map<string, Reel>()
  for (const name of names.toSorted()) {
    const match = CUT.exec(name)?.groups
    const stem = match?.['stem']
    if (match !== undefined && stem !== undefined) {
      const reel = reels.get(stem) ?? {
        stem,
        seconds: Number(match['seconds']),
        files: {},
      }
      reels.set(stem, {
        ...reel,
        files: { ...reel.files, [copyOf(match['copy'])]: name },
      })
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

function shapesOf(
  landscape: string | undefined,
  portrait: string | undefined,
): Shapes {
  return {
    ...(landscape === undefined ? {} : { landscape }),
    ...(portrait === undefined ? {} : { portrait }),
  }
}

/** The files the site loops: the shortest cut with a loop copy, else the shortest cut. A cut's portrait shape loops
 * beside it; with no loop copy its web copy stands in for the master. */
function loopOf(reels: readonly Reel[]): Shapes {
  const looped = reels.filter((reel): boolean => reel.files.loop !== undefined)
  let best: Reel | undefined = undefined
  for (const reel of looped.length === NONE ? reels : looped) {
    if (best === undefined || reel.seconds < best.seconds) {
      best = reel
    }
  }
  const { loop, web, landscape, portrait } = best?.files ?? {}
  return shapesOf(loop ?? web ?? landscape, portrait)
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

/** The files a press plays for the main cut: its web copy, else the cut itself, and its portrait shape. */
function pressOf(main: Reel | undefined): Shapes {
  const { web, landscape, portrait } = main?.files ?? {}
  return shapesOf(web ?? landscape, portrait)
}

export { loopOf, mainOf, pressOf, reelsOf }
export type { Reel, Shapes }
