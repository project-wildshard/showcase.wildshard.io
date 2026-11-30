# 2026-11-29: the showcase repo

> Written by: Claude (lane showcase-site, meta showcase plan SC1)

Jake wants a sister site to wildshard.io that plays every zone's clean room game (J542). This starts it the way
new-shard.mjs starts a shard, minus the shard: an empty page and a copy build, then repo-kit's one-source agent
layout (`agent-sync --from`), the kit's lean files (`kit.mjs apply`) and the org extras from repo-kit `new-shard/`.
CI drops the org app token: the repo is public and installs nothing private. No Worker or DNS yet; that is SC7.
