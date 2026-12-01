# 2026-12-01: the hype trailer on the home page (SITE-TRAILER)

Jake asked for the nine-room hype trailer on the site. The pre-commit caps a blob at 1 MB, so the ~20 MB video can't
be committed; it becomes a release asset of this (public) repo, pinned by tag and sha256 in `src/trailer.json`, and
the build fetches and checks it the way it fetches each room's media at its pin. Serving it under
`/media/trailer/<hash>/` reuses the Worker's range answers (Safari needs a 206) and its immutable caching, so the
Worker and wrangler config don't change.

Built (ST1 to ST4): release `trailer-1` holds the 19.9 MB site encode and its poster; `src/tools/trailer.ts` fetches and
checks them and the build copies them to `/media/trailer/f07b284b6223/`. The section moved to its own `reel.ts`, since
`pages.ts` sits at its 300-line cap. Chromium and phone-sized WebKit both see the player and a 206 for a range.
Ticked ST1 to ST4 in the plan and trimmed their specs to the row lines; ST5, the live check, stays open until the deploy.

ST6 (13:11): Jake: the full-width player pushed the nine zone cards below the fold. The trailer moves behind a "Watch the trailer" button in the intro that opens the dialog a zone page already uses, so the page script needed no change.
