# 2026-12-01: The showcase site gets a plan to use each zone's media library

> Written by: Claude (SHOWCASE-MEDIA lane, Jake's asks 12-01 rows 2 to 4)

Jake asked for the latest commit of every clean room and for the site to be rebuilt around the new `docs/media/`
folders. The pin bump had already done the first half: all nine pins equal their room's main, Brasscap included.

The libraries are surprisingly uniform, because one shared kit (shard-showcase CLEANROOM-MEDIA) shot them all: the same
seven sections, the same caption bullets, the same file sizes. That makes one parser for all of them realistic.

Hosting was the real question. About 590 MB and 1,840 files across eight rooms sounds big, but every file is already
web-sized at the source (the biggest is a 14 MB trailer) and the Worker's static assets take 25 MiB a file and 20,000
files. Serving them from the same Worker costs nothing extra and keeps R2 out of it, which matters while R2 has a live
billing alarm. So: no transcode, pin in the path, immutable caching, and a build guard on the caps.
