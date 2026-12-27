# Frames

A zone whose clean room has a media library (`docs/media/` at its pin) shows that library instead: its card, hero and
galleries come from `/media/<slug>/<pin7>/` (SHOWCASE-MEDIA, `docs/dev.md`). These frames are only for a zone with
no library yet; today every zone has one, so there are none. Delete a zone's files here once its library is pinned.

`<slug>.jpg` leads: the card and the zone page's hero. `<slug>-<name>.jpg` follow it on the zone page. Shoot them from
the pinned build in headless Chromium (muted, Metal) at 1600 × 1000, 15 s after load, JPEG quality 80.
