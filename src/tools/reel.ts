// The home page's trailer (SITE-TRAILER ST6): the nine-room cut behind a "Watch the trailer" button in the intro, so the
// zone cards stay above the fold (Jake, 2026-12-01). The button opens the cut in the same dialog a zone page uses for
// its own trailer; the page script (client/site.ts) opens it and starts it muted, and the player's controls add sound.
import { esc } from './html.ts'

/** The trailer's video and poster on the site. */
interface TrailerLinks {
  readonly video: string
  readonly poster: string
}

/** The button under the intro's line, or nothing when the site has no trailer. */
function trailerButton(trailer: TrailerLinks | undefined): string {
  return trailer === undefined
    ? ''
    : '\n<button type="button" class="watch" data-trailer>Watch the trailer</button>'
}

/** The dialog the button opens, or nothing when the site has no trailer. */
function reelDialog(trailer: TrailerLinks | undefined): string {
  if (trailer === undefined) {
    return ''
  }
  return `<dialog class="trailer" aria-label="Wildshard Showcase trailer">
<button type="button" class="close" data-close aria-label="Close">×</button>
<video controls muted playsinline preload="none" poster="${esc(trailer.poster)}" src="${esc(trailer.video)}"></video>
<p>Every zone in 45 seconds. Each shot is one of the games on this page.</p>
</dialog>
`
}

export { reelDialog, trailerButton }
export type { TrailerLinks }
