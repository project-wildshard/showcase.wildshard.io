// A game may bake data in its own `prebuild` script (Brasscap bakes its terrain into public/world/); the pin build
// calls `vite build` directly, so it runs that script first.

/** The command line that runs the game's `prebuild` script, or an empty one when it has none. */
function prebuildCommand(packageJson: string, npm: boolean): readonly string[] {
  const pkg: unknown = JSON.parse(packageJson)
  const scripts: unknown =
    typeof pkg === 'object' && pkg !== null && 'scripts' in pkg
      ? pkg.scripts
      : undefined
  const has =
    typeof scripts === 'object' &&
    scripts !== null &&
    'prebuild' in scripts &&
    typeof scripts.prebuild === 'string'
  if (!has) {
    return []
  }
  return [npm ? 'npm' : 'pnpm', 'run', 'prebuild']
}

export { prebuildCommand }
