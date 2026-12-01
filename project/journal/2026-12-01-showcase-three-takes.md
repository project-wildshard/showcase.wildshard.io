# 2026-12-01: every shot in three takes on the zone pages (MV11)

Jake asked the clean rooms to re-take every still once in portrait, once in landscape and once on a desktop, and to
show all three together (shard-showcase plan `2026-12-01-opus-cleanroom-media-three-views-PLAN.md`, MV11 is this
repo's row). Nalati and Sky Reach landed first; the pin bump moved them to `67c24b9` and `6471a38`.

The README shape already parsed: each shot is three linked `<img>` tags on one line, so an item came in with three
stills and the tile showed only the portrait one with "+2". The new piece is `takes.ts`, which groups an item's
stills by shot (`<name>-p/-l/-d`, the shape has to agree with the letter) and gives back the three takes only when all
three are there. That keeps a half re-shot or old-format room on the old single tile without any switch.

Tiles moved to `gallery.ts` (zone-media.ts was at its line cap). A three-take tile is a row of three links, each
growing by its width over height, so the three stand at one height with no JS; at 1440 wide a row is 315 px tall. On
a phone the CSS keeps only the take for how it is held (portrait upright, landscape sideways), with its own "+2"
count; the lightbox has all three. The card and og:image now prefer the desktop golden take, which is 16:10 like the
card.

Signal Dunes' HUD panels, already three takes, pick up the row too. The trade: a zone section is now one row per
shot on a desktop, so the page is a lot longer than the old 7-across portrait grid. Two per row starts only past
about 1560 px of content. Worth Jake's look.
