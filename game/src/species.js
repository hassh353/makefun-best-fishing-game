// The fish of Lantern Tide: eight original species whose odds shift with the
// spot you fish, the bait on the hook and how far dusk has fallen. Each one
// carries its own colours and pattern so the catch card reads at a glance.

export const SPECIES = [
  {
    id: 'minnow', name: 'Silver Minnow', body: '#c8d6e2', belly: '#eef4f8',
    fin: '#8fb0c4', pattern: 'stripe', patternColor: '#7d9db4',
    minKg: 0.08, maxKg: 0.35, coinsPerKg: 26, fight: 0.35, length: 54,
    spots: { dock: 3, lilies: 2, rocks: 1 },
    baits: { worm: 3, bread: 2, firefly: 1 },
    times: { golden: 3, dusk: 2, night: 1 },
    note: 'Small, quick, and honest work.',
  },
  {
    id: 'perch', name: 'Ember Perch', body: '#e2703a', belly: '#f6c177',
    fin: '#b34a24', pattern: 'bars', patternColor: '#8a3418',
    minKg: 0.3, maxKg: 1.1, coinsPerKg: 34, fight: 0.55, length: 78,
    spots: { dock: 4, lilies: 1, rocks: 1 },
    baits: { worm: 3, bread: 1, firefly: 2 },
    times: { golden: 3, dusk: 3, night: 1 },
    note: 'Glows like a coal under the lantern.',
  },
  {
    id: 'bream', name: 'Sunscale Bream', body: '#e8b64c', belly: '#f7df9a',
    fin: '#c78f2e', pattern: 'scales', patternColor: '#b57f24',
    minKg: 0.5, maxKg: 1.8, coinsPerKg: 30, fight: 0.5, length: 88,
    spots: { dock: 2, lilies: 3, rocks: 1 },
    baits: { worm: 1, bread: 4, firefly: 1 },
    times: { golden: 4, dusk: 2, night: 0.4 },
    note: 'Round as a coin, fond of honey.',
  },
  {
    id: 'carp', name: 'Dusk Carp', body: '#7a5c8f', belly: '#c9a8d8',
    fin: '#573f6b', pattern: 'scales', patternColor: '#4c3560',
    minKg: 0.8, maxKg: 3.4, coinsPerKg: 28, fight: 0.75, length: 104,
    spots: { dock: 2, lilies: 2, rocks: 2 },
    baits: { worm: 2, bread: 4, firefly: 1 },
    times: { golden: 1, dusk: 4, night: 2 },
    note: 'Slow, heavy, and worth the wait.',
  },
  {
    id: 'pike', name: 'Reed Pike', body: '#4e7d4a', belly: '#b9d6a4',
    fin: '#355c33', pattern: 'spots', patternColor: '#d8e8b0',
    minKg: 0.7, maxKg: 2.8, coinsPerKg: 40, fight: 0.9, length: 118,
    spots: { dock: 0.5, lilies: 5, rocks: 1 },
    baits: { worm: 3, bread: 0.5, firefly: 2 },
    times: { golden: 2, dusk: 3, night: 1 },
    note: 'An ambush with teeth, in the pads.',
  },
  {
    id: 'catfish', name: 'Stone Catfish', body: '#5b6472', belly: '#a8b2c0',
    fin: '#3e4652', pattern: 'whiskers', patternColor: '#d5dde6',
    minKg: 1.0, maxKg: 4.6, coinsPerKg: 36, fight: 1.0, length: 112,
    spots: { dock: 1, lilies: 1, rocks: 5 },
    baits: { worm: 4, bread: 1, firefly: 1 },
    times: { golden: 1, dusk: 3, night: 3 },
    note: 'Lives under the old stones. Pulls like one.',
  },
  {
    id: 'eel', name: 'Violet Eel', body: '#6d4fa1', belly: '#b79ae0',
    fin: '#4a3373', pattern: 'ribbon', patternColor: '#e3c8ff',
    minKg: 0.4, maxKg: 1.6, coinsPerKg: 55, fight: 0.85, length: 122,
    spots: { dock: 1, lilies: 2, rocks: 3 },
    baits: { worm: 1, bread: 0.4, firefly: 4 },
    times: { golden: 0.3, dusk: 2, night: 5 },
    note: 'Only rises once the sky is violet.',
  },
  {
    id: 'koi', name: 'Lantern Koi', body: '#f2e3c9', belly: '#fff7e8',
    fin: '#e2703a', pattern: 'patches', patternColor: '#d94f30',
    minKg: 0.6, maxKg: 2.2, coinsPerKg: 95, fight: 0.7, length: 96,
    spots: { dock: 1.6, lilies: 1, rocks: 0.5 },
    baits: { worm: 0.4, bread: 1, firefly: 2 },
    times: { golden: 0.5, dusk: 1.6, night: 2.2 },
    note: 'The pond keeps one lit lantern of its own.',
  },
];

export function speciesWeight(species, spotId, baitId, phase, castPower) {
  const farBonus = 0.7 + castPower / 100; // long casts reach heavier water
  return species.spots[spotId] * species.baits[baitId] * species.times[phase] * farBonus;
}

// Pick which fish takes the bait, and how big it is. A long cast skews the
// same species heavier, so power is a choice, not just a longer wait.
export function rollCatch(rng, spotId, baitId, phase, castPower) {
  const weights = SPECIES.map((s) => speciesWeight(s, spotId, baitId, phase, castPower));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) { species = SPECIES[i]; break; }
  }
  const sizeRoll = Math.pow(rng(), 1.35 - castPower / 260);
  const kg = species.minKg + (species.maxKg - species.minKg) * Math.min(1, sizeRoll);
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg));
  return { species, kg, coins };
}

export function rarityLabel(species) {
  if (species.coinsPerKg >= 90) return 'LEGENDARY';
  if (species.coinsPerKg >= 50) return 'RARE';
  if (species.coinsPerKg >= 36) return 'UNCOMMON';
  return 'COMMON';
}
