# 2026-12-23: a trailer over the Worker's cap

- The 12-23 pin bump moved Driftwood to `79633a6`, whose 45 s web
  trailer is 25.3 MiB. The Worker takes 25 MiB a file, so both deploys
  that day failed, for every zone, and the site stayed on 12-22.
- The room re-encoded the copy to 22.0 MiB (`d11b1dd1`), and its media
  check now refuses a -web or -loop copy over 25 MiB.
- Here, the bump now holds back a pin whose published media has a file
  over the cap and names it, so one room's big file never stops the
  other zones from shipping.
