# 2026-12-01: Videos answer byte ranges

> Written by: Claude (SHOWCASE-MEDIA SM11)

Shipping the media, the live check found that Workers static assets answer a `Range` request with the whole file and a
200 (Cloudflare documents it). Safari plays video only from a server that answers ranges, so on Jake's iPhone every
trailer and clip would have stayed a poster; headless WebKit on the Mac played them anyway, so the e2e never saw it.

The site now has one small Worker, `src/site/worker/`, and `run_worker_first` sends only `/media/` videos to it
(pictures stay plain assets). It fetches the file through the assets binding, which streams it without a length, so a
range reads the file whole (25 MiB at most) and answers a 206 with `Content-Range`. The range parsing moved to
`src/site/worker/range.ts`, shared with the local server. The deploy workflow now fails when a live video answers a
range with anything but 206.
