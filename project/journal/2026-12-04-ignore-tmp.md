# tmp/ is ignored

> Written by: Claude

- 12-04 (Jake: "ok do both", ask A5): `tmp/.disk-line`, the session brief's disk cache, went in with the org repo
  shape commit (228a858) because the kit's seed `.gitignore` had no `tmp/` line, so every session started with it
  modified. Every other consumer already ignores `tmp/`.
- `.gitignore` now ignores `tmp/` and the file is untracked (`git rm --cached`; the brief keeps writing it on disk).
  The seed got the same line in repo-kit (765f59e); the seed is create-only, so it reaches new repos, not this one.
