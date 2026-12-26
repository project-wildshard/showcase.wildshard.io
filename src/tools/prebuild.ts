// A game may bake data in its own `prebuild` script (Brasscap bakes its terrain into public/world/); the pin build
// calls `vite build` directly, so it runs that script first.

/** Whether the game's package.json has a script called `name`. */
function hasScript(packageJson: string, name: string): boolean {
  const pkg: unknown = JSON.parse(packageJson)
  const scripts: unknown =
    typeof pkg === 'object' && pkg !== null && 'scripts' in pkg
      ? pkg.scripts
      : undefined
  return (
    typeof scripts === 'object' &&
    scripts !== null &&
    typeof new Map(Object.entries(scripts)).get(name) === 'string'
  )
}

/** The command line that runs the game's `prebuild` script, or an empty one when it has none. */
function prebuildCommand(packageJson: string, npm: boolean): readonly string[] {
  return hasScript(packageJson, 'prebuild')
    ? [npm ? 'npm' : 'pnpm', 'run', 'prebuild']
    : []
}

export { hasScript, prebuildCommand }
