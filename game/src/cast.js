// Casting: the power meter, the bobber's flight, and the fishing line
// itself — slack and sagging while you wait, straight and trembling under
// tension while a fish fights.

import { ROD_TIP, WATER_Y, CAST_NEAR_X, CAST_FAR_X, clamp, lerp } from './config.js';

export function castTargetX(power) {
  return lerp(CAST_NEAR_X, CAST_FAR_X, clamp(power, 0, 100) / 100);
}

// Bobber position along its arc, t from 0 (rod tip) to 1 (splashdown).
export function bobberFlightPoint(t, targetX) {
  const x = lerp(ROD_TIP.x, targetX, t);
  const arcHeight = 150 + (targetX - CAST_NEAR_X) * 0.22;
  const y = lerp(ROD_TIP.y, WATER_Y + 6, t) - Math.sin(t * Math.PI) * arcHeight;
  return { x, y };
}

export function drawBobber(ctx, x, y, dip, glowBait) {
  if (glowBait) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
    glow.addColorStop(0, 'rgba(255,233,138,0.8)');
    glow.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 36, y - 36, 72, 72);
  }
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#e8e2d4';                       // lower half
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#d94f30';                       // red top half
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1c3e';
  ctx.fillRect(-1.6, -19, 3.2, 10);                // stem
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(0, -20, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,40,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// The line from rod tip to whatever is on the end of it. `sag` 0..1 droops
// the middle; tension colours it from pale to alarm red and adds a tremble.
export function drawFishingLine(ctx, rodTip, end, sag, tension, time) {
  const midX = (rodTip.x + end.x) / 2;
  const midY = (rodTip.y + end.y) / 2 + sag * 90;
  const tremble = tension > 0.55 ? Math.sin(time * 46) * (tension - 0.55) * 7 : 0;
  const danger = clamp((tension - 0.45) / 0.55, 0, 1);
  ctx.save();
  ctx.strokeStyle = danger > 0.05
    ? `rgba(${Math.round(lerp(240, 255, danger))},${Math.round(lerp(235, 70, danger))},${Math.round(lerp(220, 60, danger))},0.95)`
    : 'rgba(240,235,220,0.85)';
  ctx.lineWidth = 1.8 + tension * 1.2;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  ctx.quadraticCurveTo(midX + tremble, midY, end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

export function drawPowerMeter(ctx, power, time) {
  const x = 356;
  const y = 596;
  const w = 430;
  const h = 30;
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,38,0.78)';
  ctx.beginPath();
  ctx.roundRect(x - 14, y - 40, w + 28, h + 58, 14);
  ctx.fill();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER — release to throw', x, y - 14);
  const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
  gradient.addColorStop(0, '#7fc46a');
  gradient.addColorStop(0.55, '#f2c14e');
  gradient.addColorStop(0.85, '#e2703a');
  gradient.addColorStop(1, '#d94f30');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(10, (w * power) / 100), h, 8);
  ctx.fill();
  // Sweet-spot notch: far enough for big fish, short of the stones.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * 0.72 - 2, y - 5, 4, h + 10);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('sweet spot', x + w * 0.72, y + h + 20);
  const pulse = 1 + Math.sin(time * 10) * 0.04;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(22 * pulse)}px system-ui, sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(power)}%`, x + w, y - 14);
  ctx.restore();
}

// While charging, preview where this power will land: a dotted arc along
// the real flight path plus a pulsing ring on the water. Power used to be
// a blind number — now the player can aim for the sweet spot on purpose.
export function drawCastPreview(ctx, power, time) {
  const targetX = castTargetX(power);
  ctx.save();
  for (let i = 1; i <= 14; i += 1) {
    const t = i / 15;
    const point = bobberFlightPoint(t, targetX);
    const fade = 0.25 + t * 0.65;
    ctx.globalAlpha = fade * (0.75 + Math.sin(time * 6 - i * 0.7) * 0.25);
    ctx.fillStyle = '#ffe9c4';
    ctx.beginPath();
    ctx.arc(point.x, point.y, 2.2 + t * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const pulse = 1 + Math.sin(time * 7) * 0.16;
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = power >= 64 && power <= 82 ? '#a8e09a' : '#ffd98a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(targetX, WATER_Y + 10, 30 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(targetX, WATER_Y + 10, 13 * pulse, 4.5 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(16,8,36,0.8)';
  const zone = power < 38 ? 'close in' : power <= 82 ? 'sweet water' : 'far stones';
  ctx.strokeText(zone, targetX, WATER_Y - 16);
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(zone, targetX, WATER_Y - 16);
  ctx.restore();
}

// The big "!" that reads across the whole frame when a fish commits.
export function drawBiteMarker(ctx, x, y, time, windowLeft) {
  const bounce = Math.abs(Math.sin(time * 9)) * 10;
  const scale = 1 + Math.sin(time * 9) * 0.08;
  ctx.save();
  ctx.translate(x, y - 74 - bounce);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#d94f30';
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9, 24);
  ctx.lineTo(9, 24);
  ctx.lineTo(0, 42);
  ctx.closePath();
  ctx.fillStyle = '#d94f30';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 2);
  ctx.restore();
  // Shrinking ring shows how much strike window is left.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + clamp(windowLeft, 0, 1) * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
