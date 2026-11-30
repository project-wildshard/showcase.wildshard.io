# 2026-11-29: the showcase Worker

> Written by: Claude (lane showcase-site-2, meta showcase plan SC7)

www's Worker runs code first for its redirects and R2 media; the showcase has neither, so `wildshard-showcase` is
static assets only, with the same 404 page and trailing-slash handling our own `serve.ts` copies for the e2e smoke.
`wrangler dev` served the built site: 9 cards, `/zone/showcase` redirected to the slash, `/nope` gave the 404.

The deploy workflow is www's shape minus its deploy gate: build, a dry run every time, deploy, then read
`/version.json` back from the live domain until its pins match the build. The pin bump will call it as a reusable
workflow, because a push made with the workflow's own token starts no other workflow.

The org secret `CLOUDFLARE_API_TOKEN` was granted to this repo (selected repos: api-server, engine, www, and now
showcase); the repo is public, so GitHub Free hands it over.
