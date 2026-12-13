// The reel-in fight: a fish alternates between calm runs and telegraphed
// surges. Hold to close the distance, but tension climbs fast while it
// surges — let go and give line, or the line snaps. Reading the fish,
// not mashing, is the whole skill.

import { TUNING, clamp } from './config.js';

export function createFight(caught, castPower) {
  return {
    caught,
    distance: 0.35 + castPower / 160,   // 0 = at the dock, 1 = far out
    tension: 0.18,
    state: 'calm',                      // 'calm' | 'warning' | 'surge'
    stateTimer: 1.1,
    jumpTimer: 1.6,
    jumpT: -1,                          // >=0 while the fish is airborne
    x: 0,
    y: 0,
    angle: 0,
  };
}

// Advance the fight one step. Returns 'caught', 'snapped', 'escaped' or null.
export function updateFight(fight, dt, holding, gear, rng) {
  const strength = fight.caught.species.fight;
  fight.stateTimer -= dt;
  if (fight.stateTimer <= 0) {
    if (fight.state === 'calm') {
      fight.state = 'warning';
      fight.stateTimer = 0.55;                       // the fish shakes: get ready
    } else if (fight.state === 'warning') {
      fight.state = 'surge';
      fight.stateTimer = 0.9 + rng() * 0.9 * strength;
    } else {
      fight.state = 'calm';
      fight.stateTimer = 1.2 + rng() * 1.3;
    }
  }

  const lineFactor = gear.braidedLine ? 0.65 : 1;
  if (holding) {
    const rise = fight.state === 'surge'
      ? TUNING.tensionRiseFighting * (0.7 + strength * 0.6)
      : TUNING.tensionRise * (0.7 + strength * 0.5);
    fight.tension += rise * lineFactor * dt;
    const grip = fight.state === 'surge' ? 0.25 : 1;
    fight.distance -= TUNING.reelSpeed * grip * dt * (1.15 - strength * 0.35);
  } else {
    fight.tension -= TUNING.tensionFall * dt;
    if (fight.state === 'surge') {
      fight.distance += TUNING.fishPullBack * (0.6 + strength) * dt;
    }
  }
  fight.tension = clamp(fight.tension, 0, 1.05);
  fight.distance = clamp(fight.distance, 0, 1.08);

  if (fight.tension >= 1) return 'snapped';
  if (fight.distance >= 1.05) return 'escaped';
  if (fight.distance <= 0.02) return 'caught';
  return null;
}

// Where the fish is on screen: between the dock edge and where it was
// hooked, thrashing at the surface and leaping now and then.
export function placeFightingFish(fight, hookX, waterY, dt, time, rng) {
  const dockEdgeX = 356;
  fight.x = dockEdgeX + (hookX - dockEdgeX) * clamp(fight.distance, 0, 1);
  fight.jumpTimer -= dt;
  if (fight.jumpT < 0 && fight.jumpTimer <= 0) {
    fight.jumpT = 0;
    fight.jumpTimer = 1.4 + rng() * 1.6;
  }
  let airborne = false;
  if (fight.jumpT >= 0) {
    fight.jumpT += dt / 0.72;
    if (fight.jumpT >= 1) {
      fight.jumpT = -1;
    } else {
      airborne = true;
    }
  }
  const thrash = Math.sin(time * 13) * (fight.state === 'surge' ? 9 : 4);
  if (airborne) {
    const t = fight.jumpT;
    fight.y = waterY + 16 - Math.sin(t * Math.PI) * 96;
    fight.angle = Math.PI + (t - 0.5) * 1.9;         // nose toward the dock, arcing over
  } else {
    fight.y = waterY + 30 + Math.sin(time * 5.2) * 5;
    fight.angle = Math.PI + Math.sin(time * 9) * 0.16 + thrash * 0.008;
  }
  return airborne;
}

export function drawTensionMeter(ctx, fight, holding, time = 0) {
  const x = 356;
  const y = 596;
  const w = 430;
  const h = 30;
  const tension = clamp(fight.tension, 0, 1);
  // Danger = near the snap point, or a surge already loading the line.
  const danger = tension >= 0.8 || (fight.state === 'surge' && tension >= 0.62);
  const pulse = 0.5 + Math.sin(time * 11) * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,38,0.82)';
  ctx.beginPath();
  ctx.roundRect(x - 14, y - 44, w + 28, h + 72, 14);
  ctx.fill();
  if (danger) {
    // Pulsing alarm frame: readable in peripheral vision while watching
    // the fish, which is where the player's eyes actually are.
    ctx.strokeStyle = `rgba(255,${Math.round(70 + pulse * 60)},55,${0.55 + pulse * 0.45})`;
    ctx.lineWidth = 3 + pulse * 2.5;
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 44, w + 28, h + 72, 14);
    ctx.stroke();
  }

  const label = fight.state === 'surge'
    ? 'IT SURGES — LET GO!'
    : fight.state === 'warning'
      ? 'It shakes… ease off'
      : holding ? 'Reeling… steady' : 'HOLD to reel it in';
  ctx.fillStyle = fight.state === 'surge' ? '#ff8a70' : '#ffe9c4';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = tension > 0.75 ? '#ff6a55' : '#ffe9c4';
  ctx.fillText(`LINE ${Math.round(tension * 100)}%`, x + w, y - 16);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
  gradient.addColorStop(0, '#7fc46a');
  gradient.addColorStop(0.55, '#f2c14e');
  gradient.addColorStop(0.8, '#e2703a');
  gradient.addColorStop(1, '#ff3b30');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(10, w * tension), h, 8);
  ctx.fill();
  // Hatched snap zone (80-100%): distinct even for colour-blind players,
  // who cannot rely on the green-to-red gradient alone.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + w * 0.8, y, w * 0.2, h, 8);
  ctx.clip();
  ctx.strokeStyle = danger ? `rgba(255,255,255,${0.55 + pulse * 0.4})` : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 3;
  for (let hx = x + w * 0.8 - h; hx < x + w; hx += 13) {
    ctx.beginPath();
    ctx.moveTo(hx, y + h);
    ctx.lineTo(hx + h, y);
    ctx.stroke();
  }
  ctx.restore();
  // Needle at the current tension so the exact value reads at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  const needleX = x + w * tension;
  ctx.moveTo(needleX - 6, y - 8);
  ctx.lineTo(needleX + 6, y - 8);
  ctx.lineTo(needleX, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + w * 0.8 - 2, y - 5, 4, h + 10);
  ctx.font = danger ? `bold ${Math.round(15 + pulse * 3)}px system-ui, sans-serif` : 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = danger ? '#ff8a70' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(danger ? '⚠ danger — ease off!' : 'danger', x + w * (danger ? 0.74 : 0.9), y + h + 19);

  // Distance-to-dock bar underneath.
  const dy = y + h + 26;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, dy, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#8fd0e8';
  ctx.beginPath();
  ctx.roundRect(x, dy, Math.max(8, w * (1 - clamp(fight.distance, 0, 1))), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#cfe8f4';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('fish → dock', x, dy + 26);
  ctx.restore();
}
