# 2026-12-01: The page script

> Written by: Claude (SHOWCASE-MEDIA SM5)

The site had no script before. It now has one, written in TypeScript in `src/site/client/` and stripped by Node's own
`stripTypeScriptTypes` at build time into `/client/*.js` modules; no bundler. A plain `.js` in `public/` would have
met the kit's type-aware lint with no types at all, and the lint config is kit-owned, so TypeScript it is.

It starts the hero trailer, plays clips while half on screen and pauses them off it, plays a home card's trailer on
hover, and opens the trailer dialog and the lightbox. Every play goes through one `playMuted`; nothing unmutes. Data
Saver and reduced motion get posters only.
