// Pinned clean room builds (meta showcase plan SC4). For each playable zone: a bare clone of its repo, the pinned
// commit exported with `git archive`, the game's own install and `prebuild` script, then `vite build --base /<slug>/` so the game runs from
// showcase.wildshard.io/<slug>/. Each build is cached by pin, so a site build only rebuilds the zones whose pin moved.
import { execFile } from 'node:child_process'
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

import { prebuildCommand } from './prebuild.ts'

import type { PlayableZone } from './zones.ts'

const MAX_BUFFER = 67_108_864
const BUILT_FILE = 'built.json'
const JSON_INDENT = 2
const SHA = /^[0-9a-f]{40}$/u
/** The pin cache, outside any pnpm workspace so each game installs as its own project. */
const DEFAULT_CACHE = path.join(
  homedir(),
  '.cache',
  'wildshard',
  'showcase-pins',
)

/** What the site shows about a pinned build, read from the clean room's own history at the pin. */
interface PinFacts {
  readonly pin: string
  /** ZONE-DESCRIPTION.md as it reads at the pin. */
  readonly description: string
  /** Commits up to and including the pin. */
  readonly commits: number
  /** ISO time of the repo's first commit. */
  readonly started: string
  /** ISO time of the pinned commit. */
  readonly pinnedAt: string
  /** The commit that added README.md, the brief the session was given. */
  readonly promptCommit: string
}

interface PinnedBuild extends PinFacts {
  /** The built game, ready to copy to /<slug>/. */
  readonly dir: string
}

/** One build: `sha` of the repo at `url`, served under /`slug`/, cached under `cache`. */
interface PinTarget {
  readonly url: string
  readonly slug: string
  readonly sha: string
  readonly cache: string
}

async function run(
  command: string,
  args: readonly string[],
  cwd?: string,
): Promise<string> {
  const { promise, resolve, reject } = Promise.withResolvers<string>()
  execFile(
    command,
    args,
    { cwd, maxBuffer: MAX_BUFFER },
    (problem: Readonly<Error> | null, stdout: string): void => {
      if (problem === null) {
        resolve(stdout)
      } else {
        reject(
          new Error(`${command} ${args.join(' ')} failed: ${problem.message}`, {
            cause: problem,
          }),
        )
      }
    },
  )
  const stdout = await promise
  return stdout.trim()
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file)
    return true
  } catch {
    return false
  }
}

async function git(
  gitDir: string,
  ...args: readonly string[]
): Promise<string> {
  return await run('git', [`--git-dir=${gitDir}`, ...args])
}

async function hasCommit(gitDir: string, sha: string): Promise<boolean> {
  try {
    await git(gitDir, 'cat-file', '-e', `${sha}^{commit}`)
    return true
  } catch {
    return false
  }
}

/** A bare clone of the target's repo holding its commit, fetching only when the commit is missing. */
async function ensureCommit(target: PinTarget, gitDir: string): Promise<void> {
  if (!(await exists(gitDir))) {
    await mkdir(path.dirname(gitDir), { recursive: true })
    await run('git', ['clone', '--quiet', '--bare', target.url, gitDir])
  }
  if (!(await hasCommit(gitDir, target.sha))) {
    await git(
      gitDir,
      'fetch',
      '--quiet',
      'origin',
      '+refs/heads/*:refs/heads/*',
    )
  }
  if (!(await hasCommit(gitDir, target.sha))) {
    throw new Error(`${target.url} has no commit ${target.sha}`)
  }
}

function lastLine(lines: string): string {
  return lines.split('\n').findLast((line): boolean => line !== '') ?? ''
}

/** Reads the facts the zone page shows from the history at `sha`. */
async function readFacts(gitDir: string, sha: string): Promise<PinFacts> {
  const roots = await git(gitDir, 'log', '--max-parents=0', '--format=%cI', sha)
  const added = await git(
    gitDir,
    'log',
    '--diff-filter=A',
    '--format=%H',
    sha,
    '--',
    'README.md',
  )
  return {
    pin: sha,
    description: await git(gitDir, 'show', `${sha}:ZONE-DESCRIPTION.md`),
    commits: Number(await git(gitDir, 'rev-list', '--count', sha)),
    started: lastLine(roots),
    pinnedAt: await git(gitDir, 'log', '-1', '--format=%cI', sha),
    promptCommit: lastLine(added) || sha,
  }
}

function isPinFacts(value: unknown): value is PinFacts {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const fields = new Map(Object.entries(value))
  const keys = ['pin', 'description', 'started', 'pinnedAt', 'promptCommit']
  return (
    keys.every((key): boolean => typeof fields.get(key) === 'string') &&
    typeof fields.get('commits') === 'number'
  )
}

/** Installs the game's own dependencies the way its lockfile says, outside any parent pnpm workspace. */
async function install(src: string): Promise<void> {
  if (await exists(path.join(src, 'package-lock.json'))) {
    await run('npm', ['ci', '--no-audit', '--no-fund'], src)
    return
  }
  await run('pnpm', ['install', '--frozen-lockfile', '--ignore-workspace'], src)
}

/** Runs the game's own `prebuild` script, when it has one. */
async function prebuild(src: string): Promise<void> {
  const npm = await exists(path.join(src, 'package-lock.json'))
  const pkg = await readFile(path.join(src, 'package.json'), 'utf8')
  const [command, ...args] = prebuildCommand(pkg, npm)
  if (command !== undefined) {
    await run(command, args, src)
  }
}

/** Exports the target's commit into `src` with `git archive`. */
async function exportTree(
  gitDir: string,
  sha: string,
  src: string,
): Promise<void> {
  const tar = `${src}.tar`
  await rm(src, { recursive: true, force: true })
  await mkdir(src, { recursive: true })
  await git(gitDir, 'archive', '--format=tar', '-o', tar, sha)
  await run('tar', ['-xf', tar, '-C', src])
  await rm(tar)
}

/** Exports, installs and builds the target into `out` with every URL under `/<slug>/`. */
async function buildGame(
  target: PinTarget,
  gitDir: string,
  out: string,
): Promise<void> {
  const src = path.join(target.cache, target.slug, target.sha, 'src')
  await exportTree(gitDir, target.sha, src)
  await install(src)
  await prebuild(src)
  const vite = path.join(src, 'node_modules', '.bin', 'vite')
  await run(
    vite,
    [
      'build',
      '--base',
      `/${target.slug}/`,
      '--outDir',
      out,
      '--emptyOutDir',
      '--logLevel',
      'warn',
    ],
    src,
  )
  await rm(src, { recursive: true, force: true })
}

async function cachedFacts(builtFile: string): Promise<PinFacts | undefined> {
  if (!(await exists(builtFile))) {
    return undefined
  }
  const facts: unknown = JSON.parse(await readFile(builtFile, 'utf8'))
  return isPinFacts(facts) ? facts : undefined
}

/** Clones or fetches the target's repo, reads its facts and builds the game into `dir`. */
async function freshBuild(target: PinTarget, dir: string): Promise<PinFacts> {
  const gitDir = path.join(target.cache, target.slug, 'repo.git')
  await ensureCommit(target, gitDir)
  const facts = await readFacts(gitDir, target.sha)
  await buildGame(target, gitDir, dir)
  return facts
}

/** The target built (from the cache when this commit was built before), with its facts. */
async function buildAt(target: PinTarget): Promise<PinnedBuild> {
  const work = path.join(target.cache, target.slug, target.sha)
  const dir = path.join(work, 'dist')
  const builtFile = path.join(work, BUILT_FILE)
  const facts =
    (await cachedFacts(builtFile)) ?? (await freshBuild(target, dir))
  await writeFile(
    builtFile,
    `${JSON.stringify(facts, undefined, JSON_INDENT)}\n`,
  )
  return { ...facts, dir }
}

function repoUrl(repo: string): string {
  return `https://github.com/${repo}.git`
}

/** The zone's game built at its pin. */
async function buildPin(
  zone: PlayableZone,
  cache = DEFAULT_CACHE,
): Promise<PinnedBuild> {
  return await buildAt({
    url: repoUrl(zone.repo),
    slug: zone.slug,
    sha: zone.pin,
    cache,
  })
}

/** The newest commit on `branch` of `url`, without cloning. */
async function headOf(url: string, branch = 'main'): Promise<string> {
  const listing = await run('git', ['ls-remote', url, `refs/heads/${branch}`])
  const [sha = ''] = listing.split('\t')
  if (!SHA.test(sha)) {
    throw new Error(`${url} has no branch ${branch}`)
  }
  return sha
}

export {
  buildAt,
  buildPin,
  DEFAULT_CACHE,
  ensureCommit,
  git,
  headOf,
  repoUrl,
  run,
}
export type { PinFacts, PinnedBuild, PinTarget }
