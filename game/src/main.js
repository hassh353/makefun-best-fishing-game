// Lantern Tide — a dusk fishing game. Hold to cast, read the bobber's
// nibbles, strike on the plunge, then play the tension meter against a
// fighting fish. Spots, bait and the deepening dusk all change what bites;
// the catch log and shop on the right keep score of the day.
//
// Controls: mouse / Space hold-and-release to cast and reel, click to
// strike, 1/2/3 choose bait, Q/E move spot, click the shop to buy, R
// starts a new evening.

import {
  VIEW, PANEL_X, WATER_Y, ROD_TIP, BUCKET, TUNING, BAITS, SPOTS, SHOP_ITEMS,
  DAY_START_MINUTES, MINUTES_PER_SECOND, clamp, lerp, makeRng, dayPhase,
} from './config.js';
import { rollCatch } from './species.js';
import { drawSky, drawMountains, drawWater, drawDockAndFisher, drawRipples, drawSplashParticles, drawFireflies } from './water.js';
import { drawFish, drawFishShadow } from './fish.js';
import { castTargetX, bobberFlightPoint, drawBobber, drawFishingLine, drawPowerMeter, drawBiteMarker, drawCastPreview } from './cast.js';
import { createFight, updateFight, placeFightingFish, drawTensionMeter } from './reel.js';
import { computeButtons, drawTopBar, drawSidePanel, drawPrompt, drawCatchCard, drawMessageFlash } from './hud.js';
import { ensureAudio, sfx } from './audio.js';
import { applyShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 20261213);

function freshState() {
  return {
    phase: 'idle',            // idle|charging|flying|waiting|bite|reeling|caught
    minutes: DAY_START_MINUTES,
    coins: TUNING.startCoins,
    caughtCount: 0,
    totalKg: 0,
    totalEarned: 0,
    log: [],
    baitId: 'worm',
    spotId: 'dock',
    stock: { bread: 1, firefly: 0 },
    gear: { braidedLine: false, brightLantern: false },
    castPower: 0,
    chargeDir: 1,
    flyT: 0,
    bobber: null,
    hookX: 0,
    pendingCatch: null,
    shadowFish: null,
    waitTimer: 0,
    nibblesLeft: 0,
    biteTimer: 0,
    fight: null,
    lastCatch: null,
    catchAge: 0,
    flash: null,              // { text, age }
    prompt: null,
    demoHold: false,
    holding: false,
    time: 0,
  };
}

const state = freshState();
const ripples = [];
const particles = [];
let buttons = computeButtons(state);

function darkness() {
  return clamp((state.minutes - DAY_START_MINUTES) / 135, 0, 1);
}

function flash(text) {
  state.flash = { text, age: 0 };
  statusLine.textContent = text;
}

function spawnRipple(x, y, maxR = 46) {
  ripples.push({ x, y, age: 0, life: 1.15, maxR });
}

function spawnSplash(x, y, count = 22, color = '#cfe8f4') {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (rng() - 0.5) * 1.7;
    const speed = 90 + rng() * 230;
    particles.push({
      kind: 'drop',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 1.8 + rng() * 3.2,
      age: 0,
      life: 0.45 + rng() * 0.5,
      color,
    });
  }
  // Foam that lingers and spreads on the surface after the droplets fall,
  // so a leap reads as a churned patch of water, not just falling dots.
  const foamCount = Math.max(4, Math.round(count / 3));
  for (let i = 0; i < foamCount; i += 1) {
    particles.push({
      kind: 'foam',
      x: x + (rng() - 0.5) * 56,
      y: y + 4 + rng() * 8,
      vx: (rng() - 0.5) * 46,
      vy: 0,
      r: 5 + rng() * 9,
      age: 0,
      life: 0.9 + rng() * 0.8,
      color: '#eef7fb',
    });
  }
}

function baitInStock() {
  return state.baitId === 'worm' || state.stock[state.baitId] > 0;
}

function beginCharge() {
  if (!baitInStock()) {
    flash('Out of that bait — buy more or switch to Worm');
    sfx.denied();
    return;
  }
  state.phase = 'charging';
  state.castPower = 0;
  state.chargeDir = 1;
}

function releaseCast() {
  if (state.baitId !== 'worm') state.stock[state.baitId] -= 1;
  state.phase = 'flying';
  state.flyT = 0;
  state.hookX = castTargetX(state.castPower);
  sfx.castWhoosh();
}

function splashdown() {
  state.phase = 'waiting';
  state.bobber = { x: state.hookX, y: WATER_Y + 6, dip: 0 };
  state.pendingCatch = rollCatch(
    rng, state.spotId, state.baitId, dayPhase(state.minutes), state.castPower,
  );
  state.shadowFish = null;
  state.waitTimer = 0.9 + rng() * 1.6;
  state.nibblesLeft = 1 + Math.floor(rng() * 3);
  spawnRipple(state.hookX, WATER_Y + 10, 58);
  spawnSplash(state.hookX, WATER_Y + 6, 14);
  sfx.plip();
}

function startBite() {
  state.phase = 'bite';
  const windowScale = state.gear.brightLantern ? 1.4 : 1;
  state.biteTimer = TUNING.biteWindow * windowScale;
  spawnRipple(state.bobber.x, WATER_Y + 10, 70);
  spawnSplash(state.bobber.x, WATER_Y + 4, 18);
  sfx.biteAlarm();
  statusLine.textContent = 'A fish bites! Click now!';
}

function strikeHook() {
  state.phase = 'reeling';
  state.fight = createFight(state.pendingCatch, state.castPower);
  state.fight.x = state.hookX;
  state.fight.y = WATER_Y + 26;
  state.shadowFish = null;
  spawnSplash(state.hookX, WATER_Y + 6, 30);
  sfx.hookSet();
}

function scareFish() {
  flash('Too soon! The shadow darts away…');
  state.shadowFish = null;
  state.waitTimer = 1.6 + rng() * 1.6;
  state.nibblesLeft = 1 + Math.floor(rng() * 2);
  state.pendingCatch = rollCatch(
    rng, state.spotId, state.baitId, dayPhase(state.minutes), state.castPower,
  );
  spawnRipple(state.bobber.x, WATER_Y + 10, 64);
  sfx.splash();
}

function landCatch() {
  const caught = state.fight.caught;
  state.phase = 'caught';
  state.lastCatch = caught;
  state.catchAge = 0;
  state.fight = null;
  state.bobber = null;
  state.caughtCount += 1;
  state.totalKg += caught.kg;
  state.coins += caught.coins;
  state.totalEarned += caught.coins;
  state.log.push({ species: caught.species, kg: caught.kg, coins: caught.coins });
  spawnSplash(BUCKET.x, BUCKET.y, 26, '#ffe2b8');
  sfx.splash();
  sfx.coinChime();
  statusLine.textContent = `Caught a ${caught.species.name}, ${caught.kg.toFixed(2)} kilograms.`;
}

function loseFish(reason) {
  state.phase = 'idle';
  state.fight = null;
  state.bobber = null;
  state.shadowFish = null;
  flash(reason);
}

function buyShopItem(itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return;
  if ((itemId === 'line' && state.gear.braidedLine)
    || (itemId === 'lantern' && state.gear.brightLantern)) {
    flash('Already yours');
    return;
  }
  if (state.coins < item.price) {
    flash(`Need ${item.price} coins — keep fishing!`);
    sfx.denied();
    return;
  }
  state.coins -= item.price;
  if (itemId === 'bread') state.stock.bread += 3;
  if (itemId === 'firefly') state.stock.firefly += 2;
  if (itemId === 'line') state.gear.braidedLine = true;
  if (itemId === 'lantern') state.gear.brightLantern = true;
  flash(`Bought ${item.name}`);
  sfx.shopBell();
}

function chooseBait(baitId) {
  if (state.phase !== 'idle' && state.phase !== 'caught') return;
  state.baitId = baitId;
  const bait = BAITS.find((b) => b.id === baitId);
  flash(`Bait: ${bait.name}`);
}

function chooseSpot(spotId) {
  if (state.phase !== 'idle' && state.phase !== 'caught') return;
  state.spotId = spotId;
  const spot = SPOTS.find((s) => s.id === spotId);
  flash(`Spot: ${spot.name} — ${spot.blurb}`);
}

function cycleSpot(step) {
  const index = SPOTS.findIndex((s) => s.id === state.spotId);
  chooseSpot(SPOTS[(index + step + SPOTS.length) % SPOTS.length].id);
}

function pressAction() {
  ensureAudio();
  if (state.demoHold) return;
  state.holding = true;
  if (state.phase === 'idle') beginCharge();
  else if (state.phase === 'waiting') scareFish();
  else if (state.phase === 'bite') strikeHook();
  else if (state.phase === 'caught' && state.catchAge > 0.5) state.phase = 'idle';
}

function releaseAction() {
  state.holding = false;
  if (state.demoHold) return;
  if (state.phase === 'charging') releaseCast();
}

function update(dt) {
  state.time += dt;
  if (state.flash) {
    state.flash.age += dt;
    if (state.flash.age > 2.4) state.flash = null;
  }
  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    ripples[i].age += dt;
    if (ripples[i].age > ripples[i].life) ripples.splice(i, 1);
  }
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'foam') {
      p.vx *= 1 - dt * 1.6;                 // foam drifts, slows, spreads
      p.r += dt * 9;
    } else {
      p.vy += 640 * dt;
    }
    if (p.age > p.life) particles.splice(i, 1);
  }
  if (state.demoHold) return;               // screenshot beats hold still
  state.minutes += MINUTES_PER_SECOND * dt;

  if (state.phase === 'charging') {
    state.castPower += state.chargeDir * TUNING.chargeSpeed * dt;
    if (state.castPower >= 100) { state.castPower = 100; state.chargeDir = -1; }
    if (state.castPower <= 0) { state.castPower = 0; state.chargeDir = 1; }
  } else if (state.phase === 'flying') {
    state.flyT += dt / 0.85;
    if (state.flyT >= 1) splashdown();
  } else if (state.phase === 'waiting') {
    updateWaiting(dt);
  } else if (state.phase === 'bite') {
    state.biteTimer -= dt;
    state.bobber.dip = 15 + Math.sin(state.time * 16) * 3;
    if (state.biteTimer <= 0) loseFish('It spat the hook… strike on the plunge!');
  } else if (state.phase === 'reeling') {
    updateReeling(dt);
  } else if (state.phase === 'caught') {
    state.catchAge += dt;
  }
}

function updateWaiting(dt) {
  const bobber = state.bobber;
  // Nibble dip decays instead of being overwritten next frame (the old code
  // reset dip to the idle bob every frame, so nibbles were invisible).
  bobber.nibbleDip = Math.max(0, (bobber.nibbleDip || 0) - dt * 14);
  bobber.dip = Math.sin(state.time * 2.4) * 2.2 + bobber.nibbleDip;
  if (!state.shadowFish) {
    state.waitTimer -= dt;
    if (state.waitTimer <= 0) {
      const fromLeft = rng() < 0.5;
      state.shadowFish = {
        species: state.pendingCatch.species,
        x: bobber.x + (fromLeft ? -230 : 230),
        y: WATER_Y + 58 + rng() * 40,
        angle: fromLeft ? 0 : Math.PI,
        approach: 0,
        nibbleTimer: 1.1 + rng(),
      };
    }
    return;
  }
  const shadow = state.shadowFish;
  shadow.approach = clamp(shadow.approach + dt / 3.4, 0, 1);
  const circle = state.time * 0.9;
  const orbitR = lerp(150, 34, shadow.approach);
  const targetX = bobber.x + Math.cos(circle) * orbitR;
  const targetY = WATER_Y + 52 + Math.sin(circle * 1.3) * 20;
  const dx = targetX - shadow.x;
  const dy = targetY - shadow.y;
  shadow.x += dx * Math.min(1, dt * 1.7);
  shadow.y += dy * Math.min(1, dt * 1.7);
  shadow.angle = Math.atan2(dy, dx);

  shadow.nibbleTimer -= dt;
  if (shadow.nibbleTimer <= 0 && shadow.approach > 0.45) {
    if (state.nibblesLeft > 0) {
      state.nibblesLeft -= 1;
      bobber.nibbleDip = 9;
      spawnRipple(bobber.x, WATER_Y + 10, 34);
      sfx.nibble();
      shadow.nibbleTimer = 0.8 + rng() * 0.9;
    } else {
      startBite();
    }
  }
}

function updateReeling(dt) {
  const fight = state.fight;
  const wasAirborne = fight.jumpT >= 0;
  const result = updateFight(fight, dt, state.holding, state.gear, rng);
  const airborne = placeFightingFish(fight, state.hookX, WATER_Y, dt, state.time, rng);
  if (airborne && !wasAirborne) spawnSplash(fight.x, WATER_Y + 8, 20);
  if (airborne && Math.floor(state.time * 22) !== Math.floor((state.time - dt) * 22)) {
    // Droplets shed off the fish mid-leap, trailing its arc.
    spawnSplash(fight.x + (rng() - 0.5) * 30, fight.y + 14, 2);
  }
  if (!airborne && wasAirborne) {
    spawnSplash(fight.x, WATER_Y + 8, 38);
    spawnRipple(fight.x, WATER_Y + 12, 62);
    sfx.splash();
  }
  if (state.holding && Math.floor(state.time * 9) !== Math.floor((state.time - dt) * 9)) {
    sfx.reelClick();
  }
  if (result === 'caught') landCatch();
  else if (result === 'snapped') { sfx.lineSnap(); loseFish('SNAP! The line broke — ease off on surges'); }
  else if (result === 'escaped') loseFish('It shook free at the surface…');
}

function rodTipNow() {
  if (state.phase === 'charging') {
    const pull = state.castPower / 100;
    return { x: ROD_TIP.x - pull * 58, y: ROD_TIP.y - pull * 66 };
  }
  if (state.phase === 'reeling' && state.fight) {
    return {
      x: ROD_TIP.x + state.fight.tension * 34,
      y: ROD_TIP.y + state.fight.tension * 58,
    };
  }
  if (state.phase === 'bite') return { x: ROD_TIP.x + 10, y: ROD_TIP.y + 22 };
  return { x: ROD_TIP.x + Math.sin(state.time * 1.6) * 3, y: ROD_TIP.y + Math.sin(state.time * 2.1) * 3 };
}

function promptForPhase() {
  if (state.demoHold && state.prompt) return state.prompt;
  switch (state.phase) {
    case 'idle': return ['Hold CLICK or SPACE to cast', 'Pick bait [1-3] and a spot [Q/E] first — dusk changes the fish'];
    case 'charging': return ['Release to throw!', 'Longer casts reach heavier fish'];
    case 'flying': return null;
    case 'waiting': return state.shadowFish
      ? ['A shadow circles… read the nibbles', 'Do NOT strike yet — wait for the plunge']
      : ['Bobber down. Patience…', 'Watch the water under the lantern light'];
    case 'bite': return ['STRIKE! Click now!', null];
    case 'reeling': return null;
    case 'caught': return null;
    default: return null;
  }
}

function drawScene() {
  const dark = darkness();
  const rodTip = rodTipNow();
  const bend = state.phase === 'reeling' && state.fight ? state.fight.tension
    : state.phase === 'charging' ? state.castPower / 160 : 0.08;

  drawSky(ctx, dark, state.time);
  drawMountains(ctx, dark);
  drawWater(ctx, dark, state.time, state.spotId);

  if (state.shadowFish && (state.phase === 'waiting' || state.demoHold)) {
    const shadow = state.shadowFish;
    drawFishShadow(ctx, shadow.species, shadow.x, shadow.y, 1.02,
      shadow.angle, Math.sin(state.time * 6), 0.48);
  }
  drawRipples(ctx, ripples);

  // Line and whatever hangs on it, behind the dock furniture.
  const glowBait = state.baitId === 'firefly';
  if (state.phase === 'flying') {
    const point = bobberFlightPoint(clamp(state.flyT, 0, 1), state.hookX);
    drawFishingLine(ctx, rodTip, point, 0.25, 0.1, state.time);
    drawBobber(ctx, point.x, point.y, 0, glowBait);
  } else if ((state.phase === 'waiting' || state.phase === 'bite') && state.bobber) {
    drawFishingLine(ctx, rodTip, state.bobber, state.phase === 'bite' ? 0.05 : 0.55,
      state.phase === 'bite' ? 0.6 : 0.05, state.time);
    drawBobber(ctx, state.bobber.x, state.bobber.y, state.bobber.dip, glowBait);
    if (state.phase === 'bite') {
      const total = TUNING.biteWindow * (state.gear.brightLantern ? 1.4 : 1);
      drawBiteMarker(ctx, state.bobber.x, state.bobber.y, state.time,
        state.demoHold ? 0.62 : state.biteTimer / total);
    }
  } else if (state.phase === 'reeling' && state.fight) {
    const fight = state.fight;
    const scale = clamp(0.85 + fight.caught.kg * 0.28, 0.9, 1.75);
    const mouth = { x: fight.x - fight.caught.species.length * scale * 0.42, y: fight.y - 6 };
    drawFishingLine(ctx, rodTip, mouth, 0.02, fight.tension, state.time);
    drawFish(ctx, fight.caught.species, fight.x, fight.y, scale, fight.angle,
      Math.sin(state.time * 11) * (fight.state === 'surge' ? 1 : 0.6));
    if (fight.state === 'warning') {
      ctx.save();
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(16,8,36,0.85)';
      ctx.strokeText('…it shakes…', fight.x, fight.y - 64);
      ctx.fillStyle = '#ffd98a';
      ctx.fillText('…it shakes…', fight.x, fight.y - 64);
      ctx.restore();
    }
  } else if (state.phase === 'idle' || state.phase === 'charging') {
    const hang = {
      x: rodTip.x + 16 + Math.sin(state.time * 2) * 4,
      y: rodTip.y + 74,
    };
    drawFishingLine(ctx, rodTip, hang, 0.1, 0, state.time);
    drawBobber(ctx, hang.x, hang.y, 0, glowBait);
  }

  drawDockAndFisher(ctx, state.time, rodTip, bend, state.holding && state.phase === 'reeling');
  drawSplashParticles(ctx, particles);
  drawFireflies(ctx, state.time, dark);

  if (state.phase === 'caught' && state.lastCatch) {
    // The fish arcs into the bucket, then the card celebrates it.
    if (state.catchAge < 0.85) {
      const t = clamp(state.catchAge / 0.85, 0, 1);
      const x = lerp(392, BUCKET.x, t);
      const y = lerp(WATER_Y + 10, BUCKET.y - 6, t) - Math.sin(t * Math.PI) * 190;
      drawFish(ctx, state.lastCatch.species, x, y, 1.25, Math.PI + (t - 0.5) * 2.2,
        Math.sin(state.time * 12));
    }
    if (state.catchAge > 0.45) drawCatchCard(ctx, state.lastCatch, state.catchAge - 0.45, state.time);
  }

  drawTopBar(ctx, state);
  const prompt = promptForPhase();
  if (prompt) drawPrompt(ctx, prompt[0], prompt[1]);
  if (state.phase === 'charging') {
    drawCastPreview(ctx, state.castPower, state.time);
    drawPowerMeter(ctx, state.castPower, state.time);
  }
  if (state.phase === 'reeling' && state.fight) drawTensionMeter(ctx, state.fight, state.holding, state.time);
  if (state.flash) drawMessageFlash(ctx, state.flash.text, state.flash.age);
  buttons = computeButtons(state);
  drawSidePanel(ctx, state, buttons);
}

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}

function render() {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const offsetX = (canvas.width - VIEW.width * scale) / 2;
  const offsetY = (canvas.height - VIEW.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#140a2c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawScene();
  return { scale, offsetX, offsetY };
}

let viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };
function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return {
    x: (px - viewTransform.offsetX) / viewTransform.scale,
    y: (py - viewTransform.offsetY) / viewTransform.scale,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const point = toGameCoords(event);
  const hit = buttons.find((b) => point.x >= b.x && point.x <= b.x + b.w
    && point.y >= b.y && point.y <= b.y + b.h);
  if (hit && point.x > PANEL_X) {
    ensureAudio();
    if (hit.kind === 'bait') chooseBait(hit.id);
    else if (hit.kind === 'spot') chooseSpot(hit.id);
    else if (hit.kind === 'shop' && (state.phase === 'idle' || state.phase === 'caught')) buyShopItem(hit.id);
    return;
  }
  pressAction();
});
window.addEventListener('pointerup', releaseAction);
window.addEventListener('resize', fitCanvas);

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (event.code === 'Space') {
    event.preventDefault();
    pressAction();
  } else if (event.key === '1') chooseBait('worm');
  else if (event.key === '2') chooseBait('bread');
  else if (event.key === '3') chooseBait('firefly');
  else if (event.key === 'q' || event.key === 'Q') cycleSpot(-1);
  else if (event.key === 'e' || event.key === 'E') cycleSpot(1);
  else if (event.key === 'r' || event.key === 'R') {
    const gear = state.gear;
    Object.assign(state, freshState(), { gear });
    flash('A new evening on the dock');
  }
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') releaseAction();
});

// Screenshot demo states (?shot=cast|bite|catch|log), same render path.
if (applyShotState(state, params.get('shot'))) {
  if (state.phase === 'waiting' && state.bobber) {
    spawnRipple(state.bobber.x, WATER_Y + 10, 52);
    spawnRipple(state.bobber.x, WATER_Y + 10, 30);
  }
  if (state.phase === 'reeling' && state.fight) {
    spawnSplash(state.fight.x, WATER_Y + 8, 26);
    spawnRipple(state.fight.x, WATER_Y + 12, 66);
  }
  if (state.phase === 'caught') spawnSplash(BUCKET.x, BUCKET.y, 18, '#ffe2b8');
  state.time = 4.2;
}

fitCanvas();
let lastTimestamp = performance.now();
function frame(now) {
  const dt = clamp((now - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = now;
  update(dt);
  viewTransform = render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
statusLine.textContent = 'Lantern Tide. Hold click or Space to cast.';
