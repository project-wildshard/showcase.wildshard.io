// The home page's trailer section (SITE-TRAILER ST3): the nine-room cut, full width under the intro, with native
// controls and sound on when played. Nothing autoplays.
import { esc } from './html.ts'

/** The trailer's video and poster on the site. */
interface TrailerLinks {
  readonly video: string
  readonly poster: string
}

/** The section, or nothing when the site has no trailer. */
function trailerSection(trailer: TrailerLinks | undefined): string {
  if (trailer === undefined) {
    return ''
  }
  return `<section class="reel" aria-label="Trailer">
<video class="reel-video" controls playsinline preload="metadata" poster="${esc(trailer.poster)}" src="${esc(trailer.video)}"></video>
<p class="reel-cap">Every zone in 45 seconds. Each shot is one of the games below.</p>
</section>
`
}

export { trailerSection }
export type { TrailerLinks }
