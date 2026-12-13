// The dusk scene: gradient sky, moon, mountain silhouettes, rippling water
// with lantern reflections, the wooden dock, the fisher, and the geography
// of the three fishing spots (dock light, lily beds, old stones).

import { VIEW, PANEL_X, WATER_Y, DOCK, FISHER, BUCKET, clamp, lerp } from './config.js';

const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 173) % PANEL_X,
  y: (i * 97) % 300,
  r: 0.8 + ((i * 31) % 10) / 7,
  twinkle: i * 0.7,
}));

const LILY_PADS = [
  { x: 560, y: 512, r: 34 }, { x: 632, y: 548, r: 42 }, { x: 706, y: 516, r: 30 },
  { x: 596, y: 596, r: 46 }, { x: 690, y: 610, r: 38 }, { x: 762, y: 566, r: 28 },
];

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

// darkness: 0 at golden hour, 1 at full night.
export function drawSky(ctx, darkness, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, mixColor('#3b2a6b', '#0d0a2e', darkness));
  sky.addColorStop(0.45, mixColor('#8e4a7d', '#2a1c52', darkness));
  sky.addColorStop(0.78, mixColor('#e2703a', '#5b2a63', darkness));
  sky.addColorStop(1, mixColor('#f6a24c', '#8e4a63', darkness));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_X, WATER_Y);

  ctx.save();
  for (const star of STARS) {
    const alpha = clamp(darkness * 1.4 - 0.15, 0, 1) * (0.55 + 0.45 * Math.sin(time * 2 + star.twinkle));
    if (alpha <= 0.02) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Setting sun, sinking as darkness grows, and the moon taking over.
  const sunY = lerp(392, 478, darkness);
  const sunGlow = ctx.createRadialGradient(690, sunY, 8, 690, sunY, 190);
  sunGlow.addColorStop(0, 'rgba(255,196,110,0.85)');
  sunGlow.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(470, sunY - 200, 440, 400);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(690, sunY, 40, 0, Math.PI * 2);
  ctx.fill();

  const moonX = 852;
  const moonY = lerp(150, 84, darkness);
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 90);
  moonGlow.addColorStop(0, 'rgba(240,238,255,0.5)');
  moonGlow.addColorStop(1, 'rgba(240,238,255,0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(moonX - 95, moonY - 95, 190, 190);
  ctx.fillStyle = '#f4f1e2';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,175,200,0.5)';
  for (const [dx, dy, r] of [[-8, -4, 6], [7, 8, 4.5], [10, -10, 3.5]]) {
    ctx.beginPath();
    ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawMountains(ctx, darkness) {
  ctx.fillStyle = mixColor('#5b3a6e', '#1c1440', darkness);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const far = [[0, 372], [130, 292], [255, 356], [385, 268], [520, 348], [650, 300], [790, 366], [928, 318]];
  for (const [x, y] of far) ctx.lineTo(x, y);
  ctx.lineTo(PANEL_X, WATER_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = mixColor('#3a2456', '#120c30', darkness);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const near = [[0, 420], [110, 356], [230, 414], [350, 344], [480, 420], [610, 368], [740, 428], [850, 384], [928, 424]];
  for (const [x, y] of near) ctx.lineTo(x, y);
  ctx.lineTo(PANEL_X, WATER_Y);
  ctx.closePath();
  ctx.fill();

  // Pine silhouettes on the near ridge.
  ctx.fillStyle = mixColor('#2a1a44', '#0b0724', darkness);
  for (let i = 0; i < 26; i += 1) {
    const x = 24 + i * 36 + ((i * 53) % 17);
    const baseY = 428 - ((i * 29) % 40);
    const h = 34 + ((i * 41) % 26);
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x - 9, baseY);
    ctx.lineTo(x + 9, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawWater(ctx, darkness, time, spotId) {
  const water = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.height);
  water.addColorStop(0, mixColor('#b85c5e', '#3a2a63', darkness));
  water.addColorStop(0.25, mixColor('#6e4479', '#241a4e', darkness));
  water.addColorStop(1, mixColor('#2c2358', '#0e0a2e', darkness));
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, PANEL_X, VIEW.height - WATER_Y);

  // Sun glitter path.
  ctx.save();
  ctx.globalAlpha = 0.36 * (1 - darkness * 0.75);
  ctx.fillStyle = '#ffc46e';
  for (let i = 0; i < 34; i += 1) {
    const y = WATER_Y + 8 + i * 7.4;
    const spread = 26 + i * 4.6;
    const wobble = Math.sin(time * 2.2 + i * 1.7) * 14;
    const w = spread * (0.5 + 0.5 * Math.sin(time * 3 + i * 2.3) ** 2);
    ctx.fillRect(690 + wobble - w / 2, y, w, 3);
  }
  ctx.restore();

  // Lantern reflection shimmering off the dock.
  ctx.save();
  ctx.globalAlpha = 0.22 + darkness * 0.2;
  ctx.fillStyle = '#ffb84c';
  for (let i = 0; i < 20; i += 1) {
    const y = WATER_Y + 16 + i * 11;
    const wobble = Math.sin(time * 2.6 + i * 1.9) * (6 + i * 0.8);
    ctx.fillRect(340 + wobble - (10 + i * 0.7), y, (10 + i * 0.7) * 2, 3);
  }
  ctx.restore();

  // Gentle surface ripples everywhere.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,190,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 211 + Math.sin(time * 0.7 + i) * 22) % PANEL_X + PANEL_X) % PANEL_X;
    const y = WATER_Y + 18 + ((i * 67) % 230);
    const w = 22 + ((i * 37) % 34);
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.16, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  drawSpotGeography(ctx, spotId, time);
}

function drawSpotGeography(ctx, spotId, time) {
  // Lily beds.
  for (const pad of LILY_PADS) {
    const bob = Math.sin(time * 1.4 + pad.x) * 2;
    ctx.fillStyle = '#2e6b4f';
    ctx.beginPath();
    ctx.ellipse(pad.x, pad.y + bob, pad.r, pad.r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(pad.x, pad.y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(140,220,170,0.35)';
    ctx.beginPath();
    ctx.ellipse(pad.x - pad.r * 0.25, pad.y + bob - 3, pad.r * 0.5, pad.r * 0.14, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [fx, fy] of [[648, 540], [596, 588], [724, 604]]) {
    ctx.fillStyle = '#f2a7c3';
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 7, fy + Math.sin(a) * 3.4, 7, 4.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Old stones on the right.
  const stones = [[806, 540, 52, 30], [866, 522, 62, 38], [838, 576, 74, 34], [896, 574, 48, 28]];
  for (const [x, y, w, h] of stones) {
    ctx.fillStyle = '#4a4258';
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,190,220,0.28)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.14, y - h * 0.3, w * 0.26, h * 0.16, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // A soft ring marks the spot you are fishing.
  const ringAt = { dock: [470, 540], lilies: [655, 565], rocks: [845, 555] }[spotId];
  ctx.save();
  ctx.strokeStyle = 'rgba(255,205,120,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 9]);
  ctx.lineDashOffset = -time * 22;
  ctx.beginPath();
  ctx.ellipse(ringAt[0], ringAt[1], 118, 34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawDockAndFisher(ctx, time, rodTip, rodBend, holding) {
  // Dock planks and posts.
  ctx.fillStyle = '#4a2f22';
  ctx.fillRect(DOCK.x, DOCK.y, DOCK.width, DOCK.plankHeight);
  ctx.fillStyle = '#5d3b2a';
  for (let x = 4; x < DOCK.width; x += 46) ctx.fillRect(x, DOCK.y + 3, 40, 8);
  ctx.fillStyle = '#33200f';
  ctx.fillRect(DOCK.x, DOCK.y + DOCK.plankHeight, DOCK.width, 8);
  for (const px of [36, 168, 296]) {
    ctx.fillStyle = '#3a2517';
    ctx.fillRect(px, DOCK.y + 10, 18, 128);
    ctx.fillStyle = 'rgba(255,190,120,0.14)';
    ctx.fillRect(px + 3, DOCK.y + 10, 4, 128);
  }

  // Lantern post at the dock's end.
  const postX = 316;
  ctx.fillStyle = '#2e1c10';
  ctx.fillRect(postX, 372, 10, DOCK.y - 372);
  ctx.fillRect(postX - 4, 364, 44, 8);
  const flicker = 0.9 + 0.1 * Math.sin(time * 11) + 0.05 * Math.sin(time * 23);
  const glow = ctx.createRadialGradient(postX + 26, 392, 4, postX + 26, 392, 120 * flicker);
  glow.addColorStop(0, 'rgba(255,196,100,0.75)');
  glow.addColorStop(0.4, 'rgba(255,160,70,0.28)');
  glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(postX - 100, 272, 260, 250);
  ctx.fillStyle = '#241407';
  ctx.fillRect(postX + 14, 372, 24, 34);
  ctx.fillStyle = '#ffcf7a';
  ctx.fillRect(postX + 18, 377, 16, 24);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(postX + 26, 390, 4.5, 8 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();

  drawBucket(ctx, time);
  drawFisherFigure(ctx, time, rodTip, rodBend, holding);
}

function drawBucket(ctx, time) {
  const { x, y } = BUCKET;
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.lineTo(x + 30, y);
  ctx.lineTo(x + 24, y + 38);
  ctx.lineTo(x - 24, y + 38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a2517';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 29, y + 12);
  ctx.lineTo(x + 29, y + 12);
  ctx.moveTo(x - 26, y + 27);
  ctx.lineTo(x + 26, y + 27);
  ctx.stroke();
  ctx.strokeStyle = '#8a8f99';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 29, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  // Water sloshing in the bucket.
  ctx.fillStyle = 'rgba(120,190,230,0.75)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 27, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x + Math.sin(time * 3) * 5, y + 2, 13, 2.6, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFisherFigure(ctx, time, rodTip, rodBend, holding) {
  const fx = FISHER.x;
  const fy = FISHER.y;
  const sway = Math.sin(time * 1.6) * 1.6;
  ctx.fillStyle = '#241436';
  // Legs and boots.
  ctx.fillRect(fx - 13, fy - 52, 11, 52);
  ctx.fillRect(fx + 4, fy - 52, 11, 52);
  ctx.fillRect(fx - 16, fy - 7, 17, 7);
  ctx.fillRect(fx + 3, fy - 7, 17, 7);
  // Coat body leaning into the cast.
  ctx.beginPath();
  ctx.moveTo(fx - 19, fy - 48);
  ctx.quadraticCurveTo(fx - 23 + sway, fy - 108, fx - 6 + sway, fy - 128);
  ctx.quadraticCurveTo(fx + 16 + sway, fy - 132, fx + 20, fy - 104);
  ctx.quadraticCurveTo(fx + 22, fy - 70, fx + 18, fy - 48);
  ctx.closePath();
  ctx.fill();
  // Scarf in lantern orange.
  ctx.fillStyle = '#e2703a';
  ctx.fillRect(fx - 9 + sway, fy - 134, 24, 9);
  ctx.beginPath();
  ctx.moveTo(fx - 9 + sway, fy - 126);
  ctx.lineTo(fx - 26 + Math.sin(time * 2.4) * 4, fy - 104);
  ctx.lineTo(fx - 4 + sway, fy - 112);
  ctx.closePath();
  ctx.fill();
  // Head and wide hat.
  ctx.fillStyle = '#3a2450';
  ctx.beginPath();
  ctx.arc(fx + 5 + sway, fy - 146, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c0f2e';
  ctx.beginPath();
  ctx.ellipse(fx + 5 + sway, fy - 156, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(fx + 5 + sway, fy - 163, 16, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Arms reaching to the rod grip.
  const grip = { x: fx + 44, y: fy - 102 };
  ctx.strokeStyle = '#241436';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx + 12 + sway, fy - 118);
  ctx.quadraticCurveTo(fx + 34, fy - 112, grip.x, grip.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fx + 8 + sway, fy - 108);
  ctx.quadraticCurveTo(fx + 30, fy - 94, grip.x - 8, grip.y + 12);
  ctx.stroke();
  // The rod: a quadratic curve that bends harder under tension.
  const mid = {
    x: (grip.x + rodTip.x) / 2 + rodBend * 26,
    y: (grip.y + rodTip.y) / 2 - 34 + rodBend * 30,
  };
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 18);
  ctx.quadraticCurveTo(mid.x, mid.y, rodTip.x, rodTip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,140,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 16);
  ctx.quadraticCurveTo(mid.x, mid.y - 2, rodTip.x, rodTip.y - 1);
  ctx.stroke();
  // Reel spool, spinning while you hold.
  ctx.fillStyle = '#c8cdd6';
  ctx.beginPath();
  ctx.arc(grip.x - 2, grip.y + 16, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b6472';
  ctx.lineWidth = 2.4;
  const spin = holding ? time * 14 : 0.6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 2, grip.y + 16);
  ctx.lineTo(grip.x - 2 + Math.cos(spin) * 11, grip.y + 16 + Math.sin(spin) * 11);
  ctx.stroke();
}

export function drawRipples(ctx, ripples) {
  ctx.save();
  for (const ripple of ripples) {
    const t = ripple.age / ripple.life;
    ctx.globalAlpha = (1 - t) * 0.65;
    ctx.strokeStyle = '#ffe2b8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, 8 + t * ripple.maxR, (8 + t * ripple.maxR) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSplashParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    const fade = clamp(1 - p.age / p.life, 0, 1);
    if (p.kind === 'foam') {
      // Flat spreading foam patch on the surface.
      ctx.globalAlpha = fade * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    // Droplets stretch along their velocity, so fast spray reads as streaks.
    const speed = Math.hypot(p.vx, p.vy);
    const stretch = clamp(speed / 130, 1, 3.2);
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * stretch, p.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawFireflies(ctx, time, darkness) {
  if (darkness < 0.25) return;
  ctx.save();
  for (let i = 0; i < 16; i += 1) {
    const x = 380 + ((i * 167 + Math.sin(time * 0.6 + i * 2.1) * 46) % 520);
    const y = 430 + Math.sin(time * 1.3 + i * 1.7) * 34 + (i % 4) * 16;
    const glow = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2 + i * 2.6));
    ctx.globalAlpha = glow * darkness;
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
