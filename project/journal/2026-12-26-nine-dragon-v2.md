# Nine Dragon is V2 (A24)

> Written by: Claude

Jake said yes to V2, so the `held` line is gone and the zone is pinned at the room's `620d5cd5`. V2 is a whole new
game: one open city of 24 districts with 20 missions in it. V1's city is not in it anywhere.

## The build

The room no longer builds with a plain `vite build`. Its own `tools/site.mjs` puts the game at the front door and every
address in it is relative, so it needs no base path. The part that is easy to miss: the city itself, one 3 MB file, is
not in the repo. The room's publish job fetches it from a GitHub release (`tools/films.mjs`), and without it the title
comes up and no street does. A build that forgot it would pass a quick look, so `src/tools/own-site.ts` fails when it is
missing. The same tool also fetches half a gigabyte of film for a makers' page the game never shows; we skip those.

It is recognised by the `site` script in the room's package.json, as `prebuild` is, so V1's pin still builds the old
way if it ever has to come back.

425 MiB and 5,950 files, the biggest under 25 MiB by a long way. The site is 13,600 files of the Worker's 20,000.

## No media yet

V2's pictures and films are being shot. Until they are pinned the card and the page use two frames from the running
game, which is what `frames/` is for. The home reel has no Nine Dragon in it, so nothing of V1 is left on the site.

With `held` gone, the daily bump follows the room's main again. If it catches the media half pushed, the page shows
half of it, as Brasscap's did yesterday.

## Old saves

V1 wrote `nine-dragon-save-v2`, V2 writes under `test-one.`, and neither reads the other. Checked with a real V1 save
made on the live site just before the change.

## The media, that evening

The whole V2 library is in the room and pinned: 191 stills in three views, 22 clips and the 30 s trailer. The two
frames from the running game did their job for half a day and are gone. The game itself is the same build as before;
only its pictures and papers moved.

## The train gets its roof back (2026-12-27)

On a computer the coaches of missions 2 and 19 were not drawn: one shader handed on 17 values where a browser allows
16, so it was refused without a word to the player. Fixed in the room at `2f786361` and pinned here; the same scene was
looked at before and after, on a desktop and in phone layout, and it runs as fast as before.

The trailer's own train shot had been filmed with the hole in it, so it was taken again and set into the film: 50 of
900 frames are new, the sound is untouched. The pin is `04972604`, with the fix and the new shot together.
