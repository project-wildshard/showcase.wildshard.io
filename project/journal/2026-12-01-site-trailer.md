# 2026-12-01: the hype trailer on the home page (SITE-TRAILER)

Jake asked for the nine-room hype trailer on the site. The pre-commit caps a blob at 1 MB, so the ~20 MB video can't
be committed; it becomes a release asset of this (public) repo, pinned by tag and sha256 in `src/trailer.json`, and
the build fetches and checks it the way it fetches each room's media at its pin. Serving it under
`/media/trailer/<hash>/` reuses the Worker's range answers (Safari needs a 206) and its immutable caching, so the
Worker and wrangler config don't change.
