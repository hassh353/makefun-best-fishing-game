// Interface: the title and clock over the sky, the right-hand panel with
// the day's catch log, bait and spot pickers and the little shop, the
// prompt banner, and the catch card that celebrates each fish.

import { VIEW, PANEL_X, BAITS, SPOTS, SHOP_ITEMS, formatClock, dayPhase, clamp } from './config.js';
import { drawFish } from './fish.js';
import { rarityLabel } from './species.js';

const PANEL_W = VIEW.width - PANEL_X;
const PAD = 18;

function panelBox(ctx, x, y, w, h, radius = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

// Clickable rectangles, shared by drawing and input so they never drift.
export function computeButtons(state) {
  const buttons = [];
  const chipW = (PANEL_W - PAD * 2 - 16) / 3;
  BAITS.forEach((bait, i) => {
    buttons.push({
      kind: 'bait', id: bait.id,
      x: PANEL_X + PAD + i * (chipW + 8), y: 402, w: chipW, h: 52,
    });
  });
  SPOTS.forEach((spot, i) => {
    buttons.push({
      kind: 'spot', id: spot.id,
      x: PANEL_X + PAD + i * (chipW + 8), y: 486, w: chipW, h: 52,
    });
  });
  SHOP_ITEMS.forEach((item, i) => {
    buttons.push({
      kind: 'shop', id: item.id,
      x: PANEL_X + PAD, y: 570 + i * 32, w: PANEL_W - PAD * 2, h: 28,
    });
  });
  return buttons;
}

export function drawTopBar(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,8,36,0.55)';
  panelBox(ctx, 18, 16, 470, 74, 16);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🏮 Lantern Tide', 36, 56);
  const phaseName = { golden: 'Golden hour', dusk: 'Dusk', night: 'Night — rare fish rise' }[dayPhase(state.minutes)];
  ctx.fillStyle = '#f4e8ff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`🕐 ${formatClock(state.minutes)} · ${phaseName}`, 38, 80);
  ctx.restore();
}

function drawCatchSummary(ctx, state) {
  const x = PANEL_X + PAD;
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText("TODAY'S CATCH", x, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`🐟 ${state.caughtCount}`, x, 88);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(`🪙 ${state.coins} coins`, x + 118, 88);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText(
    `${state.totalKg.toFixed(2)} kg landed · ${state.totalEarned} coins earned today`,
    x, 114,
  );
}

function drawCatchLog(ctx, state) {
  const x = PANEL_X + PAD;
  let y = 146;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#a98fd0';
  ctx.fillText('CATCH LOG', x, y);
  y += 12;
  const rows = state.log.slice(-5).reverse();
  if (rows.length === 0) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#8f7ab8';
    ctx.fillText('Nothing yet — the lantern is lit.', x, y + 24);
  }
  for (const entry of rows) {
    y += 34;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    panelBox(ctx, x, y - 24, PANEL_W - PAD * 2, 30, 8);
    ctx.fill();
    ctx.fillStyle = entry.species.body;
    ctx.beginPath();
    ctx.ellipse(x + 24, y - 9, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 9);
    ctx.lineTo(x + 4, y - 16);
    ctx.lineTo(x + 4, y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillText(entry.species.name, x + 40, y - 3);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(`${entry.kg.toFixed(2)} kg · +${entry.coins}🪙`, PANEL_X + PANEL_W - PAD - 8, y - 3);
    ctx.textAlign = 'left';
  }
  return y;
}

function drawChips(ctx, state, buttons, kind, title, items, selectedId, subLabel) {
  const x = PANEL_X + PAD;
  const first = buttons.find((b) => b.kind === kind);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#a98fd0';
  ctx.textAlign = 'left';
  ctx.fillText(title, x, first.y - 10);
  for (const item of items) {
    const button = buttons.find((b) => b.kind === kind && b.id === item.id);
    const selected = item.id === selectedId;
    ctx.fillStyle = selected ? '#e2703a' : 'rgba(255,255,255,0.09)';
    panelBox(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const lines = item.name.split(' ');
    if (lines.length > 1 && item.name.length > 11) {
      ctx.fillText(lines[0], button.x + button.w / 2, button.y + 21);
      ctx.fillText(lines.slice(1).join(' '), button.x + button.w / 2, button.y + 39);
    } else {
      ctx.fillText(item.name, button.x + button.w / 2, button.y + 24);
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = selected ? '#ffe9c4' : '#a98fd0';
      ctx.fillText(subLabel(item), button.x + button.w / 2, button.y + 42);
    }
    ctx.textAlign = 'left';
  }
}

function drawShop(ctx, state, buttons) {
  const x = PANEL_X + PAD;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#a98fd0';
  ctx.fillText('SHOP — spend the day\'s coins', x, 560);
  for (const item of SHOP_ITEMS) {
    const button = buttons.find((b) => b.kind === 'shop' && b.id === item.id);
    const owned = (item.id === 'line' && state.gear.braidedLine)
      || (item.id === 'lantern' && state.gear.brightLantern);
    const afford = state.coins >= item.price;
    ctx.fillStyle = owned ? 'rgba(127,196,106,0.2)' : afford ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)';
    panelBox(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    ctx.fillStyle = owned ? '#a8e09a' : afford ? '#ffffff' : '#8f7ab8';
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(item.name, button.x + 10, button.y + 19);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#cbb8e8';
    const stockNote = item.id === 'bread' ? ` (x${state.stock.bread})`
      : item.id === 'firefly' ? ` (x${state.stock.firefly})` : '';
    ctx.fillText(item.blurb + stockNote, button.x + 146, button.y + 19);
    ctx.textAlign = 'right';
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.fillStyle = owned ? '#a8e09a' : '#ffd98a';
    ctx.fillText(owned ? 'OWNED' : `${item.price}🪙`, button.x + button.w - 10, button.y + 19);
    ctx.textAlign = 'left';
  }
}

export function drawSidePanel(ctx, state, buttons) {
  ctx.save();
  const gradient = ctx.createLinearGradient(PANEL_X, 0, VIEW.width, 0);
  gradient.addColorStop(0, 'rgba(24,13,48,0.94)');
  gradient.addColorStop(1, 'rgba(16,8,36,0.97)');
  ctx.fillStyle = gradient;
  ctx.fillRect(PANEL_X, 0, PANEL_W, VIEW.height);
  ctx.fillStyle = 'rgba(255,205,120,0.5)';
  ctx.fillRect(PANEL_X, 0, 3, VIEW.height);

  drawCatchSummary(ctx, state);
  drawCatchLog(ctx, state);
  drawChips(ctx, state, buttons, 'bait', 'BAIT  [1] [2] [3]', BAITS, state.baitId,
    (bait) => (bait.id === 'worm' ? '∞ free' : `x${state.stock[bait.id]}`));
  drawChips(ctx, state, buttons, 'spot', 'SPOT  [Q] / [E] to move', SPOTS, state.spotId,
    () => '');
  const bait = BAITS.find((b) => b.id === state.baitId);
  drawShop(ctx, state, buttons);
  ctx.font = '13.5px system-ui, sans-serif';
  ctx.fillStyle = '#8f7ab8';
  ctx.fillText(`On the hook: ${bait.name} — ${bait.blurb}`, PANEL_X + PAD, VIEW.height - 8);
  ctx.restore();
}

export function drawPrompt(ctx, headline, detail) {
  if (!headline) return;
  ctx.save();
  ctx.font = 'bold 27px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(headline).width, 340) + 56;
  const x = (PANEL_X - w) / 2;
  const y = 108;
  ctx.fillStyle = 'rgba(16,8,36,0.72)';
  panelBox(ctx, x, y, w, detail ? 82 : 56, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(headline, PANEL_X / 2, y + 38);
  if (detail) {
    ctx.font = '16.5px system-ui, sans-serif';
    ctx.fillStyle = '#e8d8ff';
    ctx.fillText(detail, PANEL_X / 2, y + 64);
  }
  ctx.restore();
}

export function drawCatchCard(ctx, caught, age, time) {
  const pop = clamp(age / 0.35, 0, 1);
  const scale = 0.8 + 0.2 * (1 - (1 - pop) ** 3);
  const w = 460;
  const h = 300;
  const x = (PANEL_X - w) / 2;
  const y = 176;
  ctx.save();
  ctx.translate(PANEL_X / 2, y + h / 2);
  ctx.scale(scale, scale);
  ctx.translate(-PANEL_X / 2, -(y + h / 2));
  ctx.fillStyle = 'rgba(22,12,46,0.94)';
  panelBox(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`★ ${rarityLabel(caught.species)} CATCH ★`, PANEL_X / 2, y + 40);

  const wag = Math.sin(time * 7) * 0.7;
  drawFish(ctx, caught.species, PANEL_X / 2, y + 118, 1.72, Math.sin(time * 2.2) * 0.05, wag);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText(caught.species.name, PANEL_X / 2, y + 196);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(`${caught.kg.toFixed(2)} kg   ·   +${caught.coins} coins 🪙`, PANEL_X / 2, y + 232);
  ctx.font = 'italic 16.5px Georgia, serif';
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText(caught.species.note, PANEL_X / 2, y + 260);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#a8e09a';
  ctx.fillText('Into the bucket! Click or press Space to cast again', PANEL_X / 2, y + 286);
  ctx.restore();
}

export function drawMessageFlash(ctx, text, age) {
  const alpha = clamp(1 - age / 2.2, 0, 1);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(16,8,36,0.85)';
  const y = 250 - age * 22;
  ctx.strokeText(text, PANEL_X / 2, y);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(text, PANEL_X / 2, y);
  ctx.restore();
}
