// The zone manifest, src/zones.json (meta showcase plan SC4): every zone the site shows. A zone with a clean room names
// its repo, the commit its build is pinned to and the version it is on (V1, V2, ...; Jake, 2026-12-04: the cards are
// ordered by it, highest first, then in manifest order); a placeholder names the description it shows.
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const MANIFEST = path.join(ROOT, 'src', 'zones.json')

const BADGES = ['checked', 'first build', 'placeholder'] as const
type Badge = (typeof BADGES)[number]

interface Made {
  readonly model: string
  readonly session: string
}

interface Zone {
  readonly slug: string
  readonly game: string
  readonly zone: string
  readonly badge: Badge
  /** `owner/name` on GitHub; absent for a placeholder. */
  readonly repo?: string
  /** The full commit the site builds; absent for a placeholder. */
  readonly pin?: string
  /** Which version of the game the pin is (1 for V1, 3.1 for V3.1); absent for a placeholder. */
  readonly version?: number
  /** Why the daily bump leaves the pin where it is; absent when it may move. */
  readonly held?: string
  /** A placeholder's description, relative to the repo root. */
  readonly description?: string
  readonly made?: Made
}

/** A zone with a clean room build. */
type PlayableZone = Zone & {
  readonly repo: string
  readonly pin: string
  readonly version: number
  readonly made: Made
}

type Fields = Readonly<Record<string, unknown>>

const SLUG = /^[a-z][a-z0-9-]*$/u
const SHA = /^[0-9a-f]{40}$/u
const REPO = /^[\w.-]+\/[\w.-]+$/u
/** A version as its chip shows it: V3, or V3.1 for a point release (Jake, 2026-12-25: Brasscap). */
const VERSION = /^\d+(?:\.\d)?$/u
/** V1: a game's first version. */
const FIRST_VERSION = 1

function isPlayable(zone: Zone): zone is PlayableZone {
  return (
    zone.repo !== undefined &&
    zone.pin !== undefined &&
    zone.version !== undefined &&
    zone.made !== undefined
  )
}

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isBadge(value: unknown): value is Badge {
  return BADGES.some((badge): boolean => badge === value)
}

function fail(slug: string, why: string): never {
  throw new Error(`src/zones.json: ${slug}: ${why}`)
}

/** The string at `key`, matching `pattern` when one is given, or a thrown error naming the zone and the key. */
function text(fields: Fields, key: string, pattern?: Readonly<RegExp>): string {
  const { [key]: value } = fields
  if (
    typeof value !== 'string' ||
    value === '' ||
    (pattern !== undefined && !pattern.test(value))
  ) {
    return fail(String(fields['slug']), `${key} is missing or malformed`)
  }
  return value
}

function versionOf(slug: string, value: unknown): number {
  if (
    typeof value !== 'number' ||
    !VERSION.test(String(value)) ||
    value < FIRST_VERSION
  ) {
    return fail(
      slug,
      'version must be 1 or more, with at most one decimal (3 or 3.1)',
    )
  }
  return value
}

function madeOf(slug: string, value: unknown): Made {
  if (!isFields(value)) {
    return fail(slug, 'made needs model and session')
  }
  return { model: text(value, 'model'), session: text(value, 'session') }
}

function placeholderOf(base: Zone, raw: Fields): Zone {
  if ('repo' in raw || 'pin' in raw || 'version' in raw) {
    return fail(base.slug, 'a placeholder has no repo, pin or version')
  }
  return { ...base, description: text(raw, 'description') }
}

function builtOf(base: Zone, raw: Fields): Zone {
  return {
    ...base,
    repo: text(raw, 'repo', REPO),
    pin: text(raw, 'pin', SHA),
    version: versionOf(base.slug, raw['version']),
    made: madeOf(base.slug, raw['made']),
    ...('held' in raw && { held: text(raw, 'held') }),
  }
}

/** Checks one zone and returns it typed; throws naming the zone and the field. */
function checkZone(raw: unknown): Zone {
  if (!isFields(raw)) {
    throw new TypeError('src/zones.json: every zone is an object')
  }
  const slug = text(raw, 'slug', SLUG)
  const { badge } = raw
  if (!isBadge(badge)) {
    return fail(slug, `badge must be one of ${BADGES.join(', ')}`)
  }
  const base = { slug, game: text(raw, 'game'), zone: text(raw, 'zone'), badge }
  return badge === 'placeholder' ? placeholderOf(base, raw) : builtOf(base, raw)
}

function checkUnique(zones: readonly Zone[]): void {
  const seen = new Set<string>()
  for (const zone of zones) {
    if (seen.has(zone.slug)) {
      fail(zone.slug, 'slug is listed twice')
    }
    seen.add(zone.slug)
  }
}

/** Parses and checks a manifest's text: known badges, unique slugs, pins on every built zone. */
function parseZones(source: string): readonly Zone[] {
  const parsed: unknown = JSON.parse(source)
  if (!isFields(parsed) || !Array.isArray(parsed['zones'])) {
    throw new TypeError('src/zones.json: zones must be a list')
  }
  const list: readonly unknown[] = parsed['zones']
  const zones = list.map((raw): Zone => checkZone(raw))
  checkUnique(zones)
  return zones
}

async function loadZones(file: string = MANIFEST): Promise<readonly Zone[]> {
  return parseZones(await readFile(file, 'utf8'))
}

export { BADGES, isPlayable, loadZones, MANIFEST, parseZones, ROOT }
export type { Badge, Made, PlayableZone, Zone }
