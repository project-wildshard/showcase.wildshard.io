// Running a command, and asking whether a file is there: what the pin build's steps share.
import { execFile } from 'node:child_process'
import { access } from 'node:fs/promises'

const MAX_BUFFER = 67_108_864

/** Runs `command` in `cwd` and returns what it printed; a failure throws, naming the whole command. */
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

export { exists, run }
