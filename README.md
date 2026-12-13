# Lantern Tide — Make the Best Fishing Game

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hassh353/makefun-best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hassh353/makefun-best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the make.fun bounty "Make the best fishing game": **Lantern Tide**,
an original dusk-fishing game on a lantern-lit wooden dock. The sky slides
from golden hour through violet dusk to night while you fish, and what bites
changes with the light.

## How it plays

- **Cast** — hold click or Space to charge the power meter, release to throw.
  Longer casts reach heavier fish.
- **Read the bite** — a fish shadow circles the bobber and nibbles first.
  Striking early scares it off; strike when the bobber plunges and the red
  "!" appears.
- **Reel against tension** — hold to close the distance, but the fish
  telegraphs surges by shaking. Keep holding through a surge and the line
  snaps; let go, give line, then reel again. Leaping fish, splashes and a
  trembling red line sell the fight.
- **Depth** — 3 spots (Lantern Dock, Lily Beds, Old Stones), 3 baits (Worm,
  Honey Bread, Firefly Jar) and the passing dusk shift the odds across 8
  original species, from Silver Minnow to the rare Lantern Koi.
- **The day's worth** — every catch is counted in the log with weight and
  coin value; spend coins in the shop on better bait, a braided line
  (slower tension) or a brighter lantern (longer strike window).

Controls: mouse / Space, `1` `2` `3` bait, `Q`/`E` spot, click shop rows,
`R` new evening. Sound is synthesized WebAudio (plip, splash, reel clicks,
coin chime) — no audio files, no libraries, no network requests.

## Run

```bash
node serve.ts        # play: serves game/ locally
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand in: copies game/ + screenshots/, writes dossier.json
```

## Files

- `game/index.html` — the page; loads `game/src/main.js`.
- `game/src/config.js` — layout, spots, baits, shop, tuning, seeded RNG.
- `game/src/species.js` — the 8 species and the catch-odds roll.
- `game/src/water.js` — sky, mountains, water, dock, fisher, lantern.
- `game/src/fish.js` — parametric fish drawing and underwater shadows.
- `game/src/cast.js` — power meter, bobber flight, line, bite marker.
- `game/src/reel.js` — the tension fight: surges, leaps, meters.
- `game/src/hud.js` — catch log, bait/spot pickers, shop, catch card.
- `game/src/audio.js` — synthesized sound effects.
- `game/src/shots.js` — deterministic `?shot=` demo states for screenshots.
- `game/src/main.js` — game state, input, update loop, rendering.
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — 4 real renders of the game in a browser.
- `TEST_RESULTS.md` — local test results. `TRANSCRIPT.md` — how it was built.
