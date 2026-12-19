# Trailer web and loop copies: the site can take the new 30 s cuts (A17)

> Written by: Claude

Jake: "Can you update the showcase website to have all these trailers on there ... Can we delete older trailers".

- The eight rooms' new trailers are 39 to 43 MB masters at 1080p, and the Worker takes 25 MiB a file. Rather than
  re-encode in the build (the site copies media as it is), each room ships two copies beside its master: `-web.mp4`
  (1080p, sound) for "Watch the trailer" and `-loop.mp4` (720p, silent, no title card) for the hero and the card.
  `src/tools/trailers.ts` picks them; the master then never enters the published list, so the cap check needs no
  exception and still fails, by name, on a big cut with no web copy.
- A loop copy wins over a shorter cut: a room that made one made it for this. With only a web copy, that loops too.
- `LIBRARY_VERSION` 3 -> 4. At today's pins the built site is byte for byte the same as before (5391 files, diffed).
- Tried on Pine Hollow's real main with trial copies (20.1 MB web, 7.0 MB loop), in Chromium at both sizes and WebKit at
  402 x 874. With no portrait cut the phone hero crops the landscape loop to its middle: a 402 x 769 window, about 29%
  of the frame's width. Pine Hollow's shots read well in it (looked at in three places), so the CSS stays as it was. The
  dialog shows the whole 16:9 frame.
- `media.spec.ts` asked every zone for a portrait trailer on the phone; now only a zone whose page names one.
- Found for the rooms: the words under the trailer come from the trailer README, and most rooms' first "30 s" paragraph
  is a note to ourselves (bitrates, "not yet approved", how to re-make it). Each room needs a line for visitors there.
- Watch out: the daily bump moves pins by itself. Four rooms' mains on 12-18 already hold the new master with no web
  copy in a place the site would play it (Cratefall, Brasscap, Signal Dunes on a press, Mossgate in the hero). Bumped
  like that, the deploy fails on the cap until the copies land.
