// HTML text helpers the pages share (meta showcase plan SC5; SHOWCASE-MEDIA SM4): escaping, and markdown with any raw
// HTML in it shown as text, since descriptions and captions come from the clean rooms.
import { Marked } from 'marked'

import type { Tokens } from 'marked'

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

const ON_THE_WEB = /^https?:/u

function esc(text: string): string {
  return text.replaceAll(/[&<>"']/gu, (char): string => ESCAPES[char] ?? char)
}

function marked(): Marked {
  return new Marked({
    gfm: true,
    renderer: {
      html({ text }: Readonly<Tokens.HTML | Tokens.Tag>): string {
        return esc(text)
      },
      // A link to another file of the room leads nowhere on this site: its words stay, as plain text.
      link({
        href,
        text,
      }: Readonly<Pick<Tokens.Link, 'href' | 'text'>>): string | false {
        return ON_THE_WEB.test(href) ? false : esc(text)
      },
    },
  })
}

/** Markdown to HTML with raw HTML shown as text, the description's own title line dropped (the page already shows
 * the zone's name) and every other heading one level down (the page owns the h1 and h2). */
function renderMarkdown(markdown: string): string {
  const body = markdown
    .replace(/^\s*# [^\n]*\n/u, '')
    .replaceAll(/^(?<hashes>#{1,5}) /gmu, '#$<hashes> ')
  return marked().parse(body, { async: false })
}

/** One line of markdown (a caption) to inline HTML, raw HTML shown as text. */
function renderInline(markdown: string): string {
  return marked().parseInline(markdown, { async: false })
}

export { esc, renderInline, renderMarkdown }
