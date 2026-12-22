# Driftwood: the mouse owns the camera

> Written by: Claude

- 12-22 (Jake): "the driftwood v3 camera keeps pulling to enemies and
  fighting my own mouse controls", "see how the other 8 cleanrooms do it
  and fix it".
- Driftwood `9a26713`: with a mouse, only the player turns the view. In
  the real game, with crabs attacking and the mouse at rest, the old
  camera turned 18.4 degrees by itself and the new one 0.
- Built and booted through the pin gate before the pin moved: clean.
- The iPhone refresh fix is separate and comes with a later pin.
- The pin's push failed twice at a load of 70 to 80, on stopwatches
  alone: `lsof` over 2 s, the peers script over 5 s, the session brief
  over 5 s. Their limits are now 10, 20 and 18 s. What each test checks
  is unchanged. All pass at a load of 70.
