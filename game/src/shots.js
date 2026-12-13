// Deterministic demo states for screenshots: ?shot=cast|bite|catch|log
// arranges a real game state (same code paths as play, seeded RNG) so the
// maker can photograph each beat of the game honestly.

import { SPECIES } from './species.js';

function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

function seedTheDay(state) {
  state.minutes = 18 * 60 + 42;              // deep dusk
  state.coins = 87;
  state.caughtCount = 4;
  state.totalKg = 3.86;
  state.totalEarned = 121;
  state.stock = { bread: 2, firefly: 1 };
  state.log = [
    { species: speciesById('perch'), kg: 0.72, coins: 24 },
    { species: speciesById('bream'), kg: 1.18, coins: 35 },
    { species: speciesById('carp'), kg: 1.64, coins: 46 },
    { species: speciesById('minnow'), kg: 0.32, coins: 16 },
  ];
}

// Mutates `state` into the named scene. Returns true if a shot was applied.
export function applyShotState(state, shotName) {
  if (!shotName) return false;
  seedTheDay(state);
  state.demoHold = true;                     // hold the beat for the camera

  if (shotName === 'cast') {
    state.phase = 'waiting';
    state.spotId = 'lilies';
    state.baitId = 'bread';
    state.castPower = 72;
    state.bobber = { x: 742, y: 458, dip: 0 };
    state.shadowFish = { species: speciesById('pike'), x: 664, y: 506, angle: -0.1, approach: 0.75 };
    state.prompt = ['A shadow circles the bobber…', 'Wait for the plunge — striking early scares it off'];
  } else if (shotName === 'bite') {
    state.phase = 'reeling';
    state.spotId = 'dock';
    state.baitId = 'firefly';
    state.castPower = 64;
    state.bobber = { x: 706, y: 458, dip: 6 };
    state.hookX = 706;
    state.fight = {
      caught: { species: speciesById('koi'), kg: 1.42, coins: 135 },
      distance: 0.52, tension: 0.68, state: 'surge', stateTimer: 99,
      jumpTimer: 99, jumpT: 0.42, x: 538, y: 386, angle: Math.PI - 0.35,
    };
    state.prompt = ['Lantern Koi on the line!', 'It surges — let go before the line snaps'];
  } else if (shotName === 'catch') {
    state.phase = 'caught';
    state.spotId = 'rocks';
    state.baitId = 'worm';
    state.castPower = 80;
    state.bobber = { x: 356, y: 452, dip: 0 };
    state.lastCatch = { species: speciesById('catfish'), kg: 2.84, coins: 102 };
    state.caughtCount = 5;
    state.totalKg = 6.7;
    state.coins = 189;
    state.totalEarned = 223;
    state.log.push({ species: speciesById('catfish'), kg: 2.84, coins: 102 });
    state.catchAge = 1.05;
    state.prompt = null;
  } else if (shotName === 'log') {
    state.phase = 'idle';
    state.spotId = 'lilies';
    state.baitId = 'firefly';
    state.castPower = 0;
    state.bobber = null;
    state.coins = 132;
    state.prompt = ['The day so far: 4 fish, 121 coins', 'Spend them in the shop, then cast into the night'];
  } else {
    return false;
  }
  return true;
}
