// The lightbox (SHOWCASE-MEDIA SM5): a press on a gallery tile opens a dialog with every picture of that item (a HUD
// panel's three layouts side by side) and its What, Where and Why, from the page's #media-data JSON, which the build
// wrote with every caption already escaped. Previous and next by button or arrow key; Escape closes it.
/* oxlint-disable typescript/prefer-readonly-parameter-types -- DOM events, elements and dialogs are live handles */
import { playMuted } from './play.ts'

const NONE = 0
const ONE = 1

interface Picture {
  readonly src: string
  readonly alt: string
  readonly width: number
  readonly height: number
}

interface Moving {
  readonly video: string
  readonly poster: string
  readonly width: number
  readonly height: number
}

interface Shown {
  readonly title: string
  /** The caption as HTML the build escaped. */
  readonly caption: string
  readonly stills: readonly Picture[]
  readonly clips: readonly Moving[]
}

type Items = Readonly<Partial<Record<string, Shown>>>

function element(
  tag: string,
  attributes: Readonly<Record<string, number | string>> = {},
): HTMLElement {
  const node = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, String(value))
  }
  return node
}

function videoOf(clip: Readonly<Moving>): HTMLVideoElement {
  const video = document.createElement('video')
  Object.assign(video, {
    src: clip.video,
    poster: clip.poster,
    controls: true,
    loop: true,
    playsInline: true,
  })
  video.muted = true
  video.width = clip.width
  video.height = clip.height
  return video
}

function picturesOf(item: Readonly<Shown>): readonly HTMLElement[] {
  return [
    ...item.stills.map((still): HTMLElement =>
      element('img', {
        src: still.src,
        alt: still.alt,
        width: still.width,
        height: still.height,
      }),
    ),
    ...item.clips.map((clip): HTMLElement => videoOf(clip)),
  ]
}

function button(
  text: string,
  attributes: Readonly<Record<string, string>>,
): HTMLElement {
  const node = element('button', { type: 'button', ...attributes })
  node.textContent = text
  return node
}

/** The dialog's content for one item. */
function contentOf(item: Readonly<Shown>): readonly HTMLElement[] {
  const title = element('h3')
  title.textContent = item.title
  const pics = element('div', { class: 'pics' })
  pics.append(...picturesOf(item))
  const caption = element('dl')
  caption.innerHTML = item.caption
  const nav = element('nav')
  nav.append(
    button('← Previous', { 'data-step': '-1' }),
    button('Next →', { 'data-step': '1' }),
  )
  return [
    button('×', { class: 'close', 'data-close': '', 'aria-label': 'Close' }),
    title,
    pics,
    caption,
    nav,
  ]
}

function isItems(value: unknown): value is Items {
  return typeof value === 'object' && value !== null
}

function readItems(): Items | undefined {
  const data = document.querySelector('#media-data')
  const parsed: unknown =
    data === null ? undefined : JSON.parse(data.textContent)
  return isItems(parsed) ? parsed : undefined
}

function stepOf(event: Readonly<Event>): number | undefined {
  const { target } = event
  const step =
    target instanceof Element
      ? target.closest<HTMLElement>('[data-step]')
      : undefined
  return step === undefined || step === null
    ? undefined
    : Number(step.dataset['step'])
}

function keyStep(event: Readonly<KeyboardEvent>): number | undefined {
  if (event.key === 'ArrowRight') {
    return ONE
  }
  return event.key === 'ArrowLeft' ? -ONE : undefined
}

/** One dialog for the page, showing one tile's item at a time. */
class Lightbox {
  readonly #dialog = document.createElement('dialog')
  readonly #items: Items
  #at = NONE

  public constructor(items: Items) {
    this.#items = items
    this.#dialog.className = 'lightbox'
    this.#dialog.setAttribute('aria-label', 'Picture')
    document.body.append(this.#dialog)
  }

  public get dialog(): HTMLDialogElement {
    return this.#dialog
  }

  /** Shows tile `index`, wrapping round. */
  public show(index: number): void {
    const tiles = [
      ...document.querySelectorAll<HTMLElement>('figure[data-item]'),
    ]
    this.#at = (index + tiles.length) % tiles.length
    const item = this.#items[tiles[this.#at]?.dataset['item'] ?? '']
    if (item !== undefined) {
      this.#dialog.replaceChildren(...contentOf(item))
      for (const video of this.#dialog.querySelectorAll('video')) {
        playMuted(video)
      }
    }
  }

  public step(by: number | undefined): void {
    if (by !== undefined) {
      this.show(this.#at + by)
    }
  }

  public open(index: number): void {
    this.show(index)
    this.#dialog.showModal()
  }
}

type CloseOn = (dialog: HTMLDialogElement) => void

/** Opens the lightbox on a press of a tile's link; a shot with three takes has a link on each, and any opens it. */
function openOnPress(box: Lightbox, tiles: readonly Element[]): void {
  for (const [index, tile] of tiles.entries()) {
    for (const link of tile.querySelectorAll('[data-open]')) {
      link.addEventListener('click', (event): void => {
        event.preventDefault()
        box.open(index)
      })
    }
  }
}

/** Wires every tile on the page to the lightbox. */
function lightbox(closeOn: CloseOn): void {
  const items = readItems()
  const tiles = [...document.querySelectorAll('figure[data-item]')]
  if (items === undefined || tiles.length === NONE) {
    return
  }
  const box = new Lightbox(items)
  closeOn(box.dialog)
  box.dialog.addEventListener('click', (event): void => {
    box.step(stepOf(event))
  })
  box.dialog.addEventListener('keydown', (event): void => {
    box.step(keyStep(event))
  })
  openOnPress(box, tiles)
}

export { lightbox }
