// The site's one page script (SHOWCASE-MEDIA SM5), no framework; the build strips its types into /site.js. It starts
// the zone hero's trailer, plays clips while they are on screen and a home card's trailer on hover, opens the 30 s
// trailer in its dialog and the lightbox for a gallery tile. Every video it plays is muted: sound is only ever the
// visitor's own press on a player's controls. Without it every tile still links to its file.
/* oxlint-disable typescript/prefer-readonly-parameter-types -- DOM events, elements and dialogs are live handles */
import { lightbox } from './lightbox.ts'
import { playMuted, quiet } from './play.ts'

const HALF = 0.5

function startHero(): void {
  const hero = document.querySelector<HTMLVideoElement>('video[data-hero]')
  if (hero === null || quiet()) {
    return
  }
  hero.addEventListener('playing', (): void => {
    hero.classList.add('on')
  })
  hero.preload = 'auto'
  playMuted(hero)
}

function onSight(entries: readonly IntersectionObserverEntry[]): void {
  for (const entry of entries) {
    const { target } = entry
    if (target instanceof HTMLVideoElement) {
      if (entry.isIntersecting) {
        playMuted(target)
      } else {
        target.pause()
      }
    }
  }
}

function watchClips(): void {
  if (quiet() || !('IntersectionObserver' in globalThis)) {
    return
  }
  const seen = new IntersectionObserver(onSight, { threshold: HALF })
  for (const clip of document.querySelectorAll('video[data-inview]')) {
    seen.observe(clip)
  }
}

function hoverCards(): void {
  if (quiet() || !globalThis.matchMedia('(hover: hover)').matches) {
    return
  }
  for (const video of document.querySelectorAll<HTMLVideoElement>(
    'video[data-hover]',
  )) {
    const card = video.closest('.card')
    card?.addEventListener('pointerenter', (): void => {
      video.classList.add('on')
      playMuted(video)
    })
    card?.addEventListener('pointerleave', (): void => {
      video.pause()
      video.classList.remove('on')
    })
  }
}

/** Closes a dialog on its close button or a press outside it, and pauses its videos when it closes. */
function closeOn(dialog: HTMLDialogElement): void {
  dialog.addEventListener('click', (event: Readonly<MouseEvent>): void => {
    const { target } = event
    if (
      target === dialog ||
      (target instanceof Element && target.closest('[data-close]') !== null)
    ) {
      dialog.close()
    }
  })
  dialog.addEventListener('close', (): void => {
    for (const video of dialog.querySelectorAll('video')) {
      video.pause()
    }
  })
}

function trailer(): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog.trailer')
  const button = document.querySelector('[data-trailer]')
  if (dialog === null || button === null) {
    return
  }
  closeOn(dialog)
  button.addEventListener('click', (): void => {
    dialog.showModal()
    const video = dialog.querySelector('video')
    if (video !== null) {
      playMuted(video)
    }
  })
}

function start(): void {
  startHero()
  watchClips()
  hoverCards()
  trailer()
  lightbox(closeOn)
}

start()

export { start }
