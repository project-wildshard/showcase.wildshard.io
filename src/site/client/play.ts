// Playing a video the only way this site does (SHOWCASE-MEDIA SM5): muted, and never when the visitor asked for less
// motion or for saving data.
/** True when the visitor asked for reduced motion or Data Saver: then nothing plays by itself. */
function quiet(): boolean {
  const connection: unknown = Reflect.get(globalThis.navigator, 'connection')
  const saveData =
    typeof connection === 'object' &&
    connection !== null &&
    Reflect.get(connection, 'saveData') === true
  return (
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    saveData
  )
}

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a video element is a live handle we play
async function tryPlay(video: HTMLVideoElement): Promise<void> {
  try {
    await video.play()
  } catch {
    // A browser may refuse to play; the poster stays.
  }
}

/** Mutes the video, then plays it. */
// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- as above
function playMuted(video: HTMLVideoElement): void {
  video.muted = true
  void tryPlay(video)
}

export { playMuted, quiet }
