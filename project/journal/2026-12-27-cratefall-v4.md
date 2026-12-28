# Cratefall is V4 (A25)

> Written by: Claude

Jake asked for Cratefall V4, "Last Shift", on the site. It is the first zone at V4, so its card now leads the page.

Pinned at `c4a1ff89`, the room's R15 hand-off, not its newest main: new pictures are being pushed there section by
section. As with Pine Hollow yesterday, the page keeps the old version's pictures and trailer for now and the zone is
`held`, so the daily bump can't pin half a library. The media's own pin move takes the `held` line out.

## Played before the pin moved

Built with the site's own tools and served under `/showcase/`, with the Worker's redirect of `index.html` copied:

- A new game on a phone screen: the arrival film, a walk to Odell, the First Day job and the theft film after it, all
  voiced. Then the map, the world map, pack, character, quest log, tally book and settings.
- The same save on a desktop screen, then the vault and the Titan's hall, entered by a debug call, not reached by play.
- No request failed and none left `/showcase/`.

A returning player was the bigger worry, since V3 left a service worker and a save behind. With V3 played first in the
same browser profile, the next visit still opens V3 from its cache, fetches V4 behind it and shows "Update ready · tap
to restart". After the tap it is V4, with the level, scrip, kits, finished jobs and the job in hand all kept. The V3
save had its progress written in by hand rather than earned.

Not tried: a real iPhone, Safari, and anything past the first job by play.

## Who built it

The commits from `e5f32bb6` on name no model. The session logs do: every Codex session in that folder on 26 and 27
December ran GPT Astra 6.3, and Claude's last work there was the plan, hours before the first V4 commit. The card says
that.

## Live

The live card and zone page say V4, and a new game started from the live site with no failed request. Every file its
service worker lists matches the worker's own hash.

One site fault showed up, older than this change. For a minute or so while a deploy spreads, a new page can ask for a
picture the old version doesn't have. That 404 goes out with the same one-year cache header as the pictures, so a
browser that got one keeps the hole until its cache is cleared. The first look at the live page hit it; a clean profile
did not. Not fixed here: `_headers` sets the cache by path, whatever the status.

## The pictures, and the hold comes off

The new library is all in: 208 stills and golden frames in three views, 18 elite sheets, 26 clips and the 30 s trailer,
all from the V4 game. The pin moves to `e5df411d`, where only media and media tools differ from the game already live,
and the daily bump may move this zone again. The media lane had squeezed the trailer's web copy to fit a size limit of
our own and it went soft, so it was made again at 23 MB, under the Worker's cap. The desktop pictures and a sheet of
trailer frames were looked at by eye first.
