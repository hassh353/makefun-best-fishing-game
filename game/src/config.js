// Lantern Tide layout and tuning constants. The whole game is drawn on one
// 1280x720 logical canvas that letterboxes to fit the window, so every
// coordinate in the other modules is in this fixed space.

export const VIEW = { width: 1280, height: 720 };
export const PANEL_X = 928;              // right-hand log / shop panel starts here
export const WATER_Y = 452;              // waterline
export const DOCK = { x: 0, y: 548, width: 330, plankHeight: 26 };
export const FISHER = { x: 196, y: DOCK.y };        // feet on the dock
export const ROD_TIP = { x: 332, y: 318 };          // resting rod tip
export const BUCKET = { x: 92, y: 512 };
export const CAST_NEAR_X = 430;          // weakest cast lands here
export const CAST_FAR_X = 872;           // strongest cast lands here

export const DAY_START_MINUTES = 17 * 60 + 35;  // 17:35, golden hour
export const MINUTES_PER_SECOND = 0.55;         // dusk deepens as you fish
export const NIGHT_MINUTES = 19 * 60 + 30;      // after this it is full night

export const BAITS = [
  { id: 'worm', name: 'Worm', key: '1', price: 0, blurb: 'Reliable. Everything nibbles.' },
  { id: 'bread', name: 'Honey Bread', key: '2', price: 8, blurb: 'Bream and carp love it.' },
  { id: 'firefly', name: 'Firefly Jar', key: '3', price: 18, blurb: 'Glows. Night fish rise.' },
];

export const SPOTS = [
  { id: 'dock', name: 'Lantern Dock', key: 'Q', blurb: 'Perch under the light.' },
  { id: 'lilies', name: 'Lily Beds', key: 'E', blurb: 'Pike hide in the pads.' },
  { id: 'rocks', name: 'Old Stones', key: 'E', blurb: 'Catfish on the bottom.' },
];

export const SHOP_ITEMS = [
  { id: 'bread', name: 'Honey Bread x3', price: 8, blurb: '+3 bread' },
  { id: 'firefly', name: 'Firefly Jar x2', price: 18, blurb: '+2 glow bait' },
  { id: 'line', name: 'Braided Line', price: 60, blurb: 'tension -35%' },
  { id: 'lantern', name: 'Bright Lantern', price: 45, blurb: 'bite window +40%' },
];

export const TUNING = {
  chargeSpeed: 95,          // power points per second while holding
  biteWindow: 0.95,         // seconds to strike once the bobber plunges
  tensionRise: 0.38,        // per second while reeling a calm fish
  tensionRiseFighting: 0.85,
  tensionFall: 0.55,        // per second while you let the fish run
  reelSpeed: 0.145,          // distance closed per second while holding
  fishPullBack: 0.045,      // distance the fish regains while you rest
  startCoins: 34,
};

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Deterministic RNG (mulberry32) so ?seed= and the screenshot modes are stable.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatClock(minutes) {
  const total = Math.floor(minutes) % (24 * 60);
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function dayPhase(minutes) {
  if (minutes < 18 * 60 + 25) return 'golden';
  if (minutes < NIGHT_MINUTES) return 'dusk';
  return 'night';
}
