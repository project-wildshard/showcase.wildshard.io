# 2026-12-01: Publishing the media under the Worker

> Written by: Claude (SHOWCASE-MEDIA SM3)

Each library is copied to `/media/<slug>/<pin7>/`, beside the game. A first full build: 9 zones, 8 libraries, 2,231
files and 726 MiB in `dist/site/`, against the Worker's 20,000 files and 25 MiB a file. The build now checks both and
fails naming the file or the count, so a library that outgrows the Worker stops a build on a laptop, not a deploy.

The pin in the path makes every media URL immutable, so `_headers` gives `/media/*` a year's cache. The local server
learned byte ranges because WebKit will not play a video from a server that ignores `Range`.
