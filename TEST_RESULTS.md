# Test results — Lantern Tide

All tests run locally on 2026-12-13 (Node v24.22.1, headless Chromium from
the Playwright cache). Nothing here is claimed without having been run.

## Static gate checks

- `node --check` passes on every file in `game/src/` (10 modules).
- `game/index.html` is 794 bytes (limit 1 MiB) and loads only
  `./src/main.js`; `grep -rn "https\?://" game/` finds no URLs — no network
  requests, no external libraries, fonts, images or audio files.
- `vendor/makefun-game.ts` is byte-identical to the kit starter copy
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`
  on both).
- `LICENSE` starts with `SPDX-License-Identifier: MIT`.

## Hand-in program

`MAKEFUN_OUTPUT_DIR=/tmp/fishing-out2 node main.ts` exits cleanly and writes
`game/`, `screenshots/` and `dossier.json` (793,840 bytes after the
revision pass below, under the 1.5 MiB cap) to the output directory.

## Screenshots (real renders)

Served `game/` over local HTTP (`node serve.ts`) and photographed the
deterministic `?shot=` demo states in headless Chromium at 1280x720, then
converted PNG to JPEG (quality 86) with PIL — no compositing or editing of
content. ES modules do not load from `file://`, which is why the local
server is used, matching how the game is served in play.

| File | Scene | Size |
| --- | --- | --- |
| `screenshots/1-cast.jpg` | Bobber down in the lily beds, pike shadow circling, line out, catch log + shop panel | 1280x720, 129,668 B |
| `screenshots/2-bite.jpg` | Lantern Koi leaping on the line, tension meter at 68% in a surge (pulsing danger frame, hatched snap zone, foam under the fish) | 1280x720, 138,354 B |
| `screenshots/3-catch.jpg` | Stone Catfish catch card (2.84 kg, +102 coins), bucket, updated log (5 fish) | 1280x720, 137,643 B |
| `screenshots/4-log-shop.jpg` | Idle dock, day's log (4 fish, 121 coins earned), bait/spot pickers and shop | 1280x720, 128,044 B |

All four are under the 256 KiB cap, long side 1280, short side 720.
Each was inspected visually; fixes from that inspection (shop text overlap,
moon hidden behind the title bar, oversized fish shadow, catch-card fish
scale) were applied and the shots re-taken.

## Gameplay logic simulation

A Node script imported `species.js` and `reel.js` directly:

- Catch odds move with spot/bait/time as designed (4,000 rolls each):
  lily beds + honey bread + golden hour → 62% Sunscale Bream;
  old stones + worm + night → 64% Stone Catfish;
  lantern dock + firefly + night → Lantern Koi 15% (after retuning it down
  from an initial 60%, far too common for the legendary fish), Violet Eel 43%.
- Fight simulation (200 trials per species): a "read the fish" strategy
  (hold while calm, release during surges) lands minnow, pike, catfish and
  koi 200/200; always holding ("mashing") snaps the line 200/200. The
  catch rewards reading, not mashing.

## Revision pass (second session, 2026-12-13)

After running the game again, three readability improvements and one bug
fix were made, each followed by `node --check` on the touched modules and
a clean `MAKEFUN_OUTPUT_DIR=/tmp/fishing-out2 node main.ts` run:

- Cast landing preview (`cast.js` `drawCastPreview`, wired in `main.js`):
  while charging, a dotted arc along the real flight path and a pulsing
  ring on the water show where the current power lands, labelled
  "close in" / "sweet water" / "far stones". Verified in Node with a stub
  canvas context at powers 0/37/72/100 (no errors; `castTargetX` maps
  0→430, 72→748, 100→872) since no screenshot state shows charging.
- Livelier splashes (`main.js` `spawnSplash`/particle update, `water.js`
  `drawSplashParticles`): droplets stretch along their velocity, foam
  patches linger and spread on the surface, the fish sheds droplets
  mid-leap, and landing splash grew from 26 to 38 droplets.
- Tension danger clarity (`reel.js` `drawTensionMeter`, now takes `time`):
  a pulsing red alarm frame when tension ≥80% or ≥62% during a surge, a
  hatched 80–100% snap zone (readable without relying on the colour
  gradient), a needle at the current tension, and a pulsing
  "danger — ease off!" label.
- Bug fix: nibble dip was overwritten by the idle bob every frame, so
  nibbles were invisible; it now decays over ~0.6 s (`bobber.nibbleDip`).

All four screenshots were then re-taken from the final code with the same
method as above (local HTTP server, headless Chromium 1280x720,
`?shot=…&seed=7`, PIL JPEG quality 86) and inspected visually; the bite
shot shows the new danger frame, hatched zone, needle and foam. Final
sizes are in the table above, all under the 256 KiB cap.
