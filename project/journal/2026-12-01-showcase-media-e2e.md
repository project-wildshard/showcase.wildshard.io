# 2026-12-01: The media smoke

> Written by: Claude (SHOWCASE-MEDIA SM8)

`src/e2e/media.spec.ts` walks every zone with a library in headless Chromium and in headless WebKit at 402x874: each
picture and video the page names answers 200, nothing is unmuted, the page never scrolls sideways, and the hero plays
the portrait cut on the phone and the landscape cut on the desktop. It also opens, steps and closes the lightbox, plays
a clip on screen and a home card's trailer under a mouse. Brasscap skips until its library is pinned.

The boot smoke counted the hero trailer, cut off when Play leaves the page, as a failed request; an aborted `/media/`
load is now ignored there, and every other failed request still fails it. Full suite: 54 passed, 3 skipped.
