// Which version each built game is on (V1, V2, ...; Jake, 2026-12-04): the chip on its card and zone page, and the home
// page's card order, the highest version first. The number lives in src/zones.json beside the pin.
import type { Zone } from './zones.ts'

/** A placeholder's place in the version order: after every built zone. */
const NO_VERSION = 0

/** The version chip on a built zone's card; a placeholder has none. */
function versionChip(zone: Zone): string {
  if (zone.version === undefined) {
    return ''
  }
  const version = String(zone.version)
  return `<span class="version" title="Version ${version}">V${version}</span>`
}

/**
 * The tags a card and a zone page show: the version chip, and the badge only when it is "checked" (Jake, 2026-12-04:
 * "first build" said the same thing on every card, so it is dropped; a placeholder already says "In development").
 */
function zoneTags(zone: Zone): string {
  const checked =
    zone.badge === 'checked' ? '<span class="badge checked">checked</span>' : ''
  return `<span class="tags">${versionChip(zone)}${checked}</span>`
}

/** The highest version first; ties, then placeholders, keep their manifest order. */
function byVersion<View extends { readonly zone: Zone }>(
  views: readonly View[],
): readonly View[] {
  return views
    .map((view, index): readonly [View, number] => [view, index])
    .toSorted(
      ([left, leftAt], [right, rightAt]): number =>
        (right.zone.version ?? NO_VERSION) -
          (left.zone.version ?? NO_VERSION) || leftAt - rightAt,
    )
    .map(([view]): View => view)
}

export { byVersion, zoneTags }
