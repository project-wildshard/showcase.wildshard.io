// A shot's three takes (cleanroom media three views, MV11). Since the rooms' three-view re-shoot every still is taken
// three times, once per layout with that layout's HUD: `<name>-p.jpg` (a portrait phone, 402x874), `<name>-l.jpg` (a
// landscape phone, 874x402) and `<name>-d.jpg` (a desktop, 1440x900), shown in one row. This finds them among an
// item's stills; an item without all three (an old-format or half re-shot library) has none and shows as before.
import type { Still } from './media.ts'

/** The three layouts, in the order a row shows them. */
const VIEWS = ['portrait', 'landscape', 'desktop'] as const

type View = (typeof VIEWS)[number]

/** One shot's three takes. */
type Takes = Readonly<Record<View, Still>>

const LETTERS: ReadonlyMap<string, View> = new Map([
  ['p', 'portrait'],
  ['l', 'landscape'],
  ['d', 'desktop'],
])
const TAKE = /^(?<stem>.+)-(?<letter>[pld])\.[a-z]+$/iu

interface Take {
  readonly stem: string
  readonly view: View
}

/** The shot a still is a take of and its layout, by its file name, when its shape agrees (portrait tall, else wide). */
function takeOf(still: Readonly<Still>): Take | undefined {
  const match = TAKE.exec(still.src)?.groups
  const stem = match?.['stem']
  const view = LETTERS.get(match?.['letter']?.toLowerCase() ?? '')
  if (stem === undefined || view === undefined) {
    return undefined
  }
  const tall = still.height > still.width
  return tall === (view === 'portrait') ? { stem, view } : undefined
}

/** Every named take among `stills`, grouped by shot in the order each shot first appears. */
function shotsOf(
  stills: readonly Still[],
): ReadonlyMap<string, Partial<Record<View, Still>>> {
  const shots = new Map<string, Partial<Record<View, Still>>>()
  for (const still of stills) {
    const take = takeOf(still)
    if (take !== undefined) {
      shots.set(take.stem, { [take.view]: still, ...shots.get(take.stem) })
    }
  }
  return shots
}

/** The first shot among `stills` with all three takes, or undefined when no shot has them. */
function takesOf(stills: readonly Still[]): Takes | undefined {
  for (const { portrait, landscape, desktop } of shotsOf(stills).values()) {
    if (
      portrait !== undefined &&
      landscape !== undefined &&
      desktop !== undefined
    ) {
      return { portrait, landscape, desktop }
    }
  }
  return undefined
}

export { VIEWS, takesOf }
export type { Takes, View }
