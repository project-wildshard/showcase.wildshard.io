# 2026-11-29: zone manifest, pinned games and the pages

> Written by: Claude (lane showcase-site-2, meta showcase plan SC4 to SC6)

Jake picked look A, Marquee, and said build to live. All six started clean rooms build with `vite build --base
/<slug>/` and boot headless with nothing logged, Pine Hollow included (it shows a forest path already), so six get
"first build" and three get a placeholder. Nobody's audit has passed, so no zone is "checked".

The games live at `/<slug>/`, as J542 says, so each zone's own page went to `/zone/<slug>/`: a game's build owns
its whole folder and a page beside it could collide with its files.

A pin builds from a bare clone outside the repo. The first try ran each game's `pnpm install` inside our tmp and
pnpm climbed to this repo's workspace and installed us instead; `--ignore-workspace` and a cache in
`~/.cache/wildshard/showcase-pins` keep each game its own project.

How it was made only says what the repos and the cleanroom saga record: the model from fable-usage.md, Cratefall's
2.5 hour one-shot from the research doc, and the commit count, dates and prompt commit read from git at the pin.
Session lengths for the other five aren't recorded anywhere, so they're left out. The three placeholder
descriptions are copied from shard-showcase's support/zones at 5eeade2.

Frames are interim: headless shots of the pinned builds, one with the page's UI hidden for the card, one of the
title screen, until the saga's golden frames exist.
