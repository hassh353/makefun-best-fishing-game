// Drawing fish: one parametric body whose colours, pattern and proportions
// come from the species table, plus the dark shadow shape you watch under
// the surface while you wait for a bite.

function fishOutline(ctx, length, height) {
  const half = length / 2;
  ctx.beginPath();
  ctx.moveTo(half, 0);                                   // nose
  ctx.quadraticCurveTo(half * 0.35, -height * 0.62, -half * 0.55, -height * 0.34);
  ctx.quadraticCurveTo(-half * 0.85, -height * 0.1, -half, 0);
  ctx.quadraticCurveTo(-half * 0.85, height * 0.1, -half * 0.55, height * 0.34);
  ctx.quadraticCurveTo(half * 0.35, height * 0.62, half, 0);
  ctx.closePath();
}

function drawTailAndFins(ctx, species, length, height, wag) {
  const half = length / 2;
  ctx.fillStyle = species.fin;
  ctx.beginPath();                                       // forked tail
  ctx.moveTo(-half * 0.92, 0);
  ctx.lineTo(-half - length * 0.3, -height * 0.62 + wag * 6);
  ctx.lineTo(-half - length * 0.2, wag * 3);
  ctx.lineTo(-half - length * 0.3, height * 0.62 + wag * 6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();                                       // dorsal fin
  ctx.moveTo(-length * 0.08, -height * 0.5);
  ctx.quadraticCurveTo(length * 0.08, -height * 0.95, length * 0.24, -height * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();                                       // pectoral fin
  ctx.moveTo(length * 0.14, height * 0.18);
  ctx.quadraticCurveTo(length * 0.02, height * 0.62, -length * 0.1, height * 0.3);
  ctx.closePath();
  ctx.fill();
}

function drawPattern(ctx, species, length, height) {
  ctx.save();
  fishOutline(ctx, length, height);
  ctx.clip();
  ctx.fillStyle = species.patternColor;
  const half = length / 2;
  if (species.pattern === 'bars') {
    for (let i = 0; i < 4; i += 1) {
      const x = half * 0.45 - i * length * 0.22;
      ctx.beginPath();
      ctx.ellipse(x, 0, length * 0.055, height * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe' || species.pattern === 'ribbon') {
    ctx.fillRect(-half, -height * 0.09, length, height * 0.18);
    if (species.pattern === 'ribbon') ctx.fillRect(-half, height * 0.24, length, height * 0.08);
  } else if (species.pattern === 'spots') {
    const spots = [[0.3, -0.2], [0.05, 0.15], [-0.2, -0.18], [-0.42, 0.1], [0.18, 0.3]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx * length, fy * height, height * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    const patches = [[0.28, -0.22, 0.3], [-0.05, 0.18, 0.36], [-0.38, -0.12, 0.26]];
    for (const [fx, fy, fr] of patches) {
      ctx.beginPath();
      ctx.ellipse(fx * length, fy * height, fr * height, fr * height * 0.72, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = species.patternColor;
    ctx.lineWidth = 2;
    for (let row = -2; row <= 2; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        ctx.beginPath();
        ctx.arc(half * 0.5 - col * length * 0.16, row * height * 0.24, height * 0.17, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.patternColor;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(length * 0.46, side * height * 0.12);
      ctx.quadraticCurveTo(length * 0.66, side * height * 0.34, length * 0.8, side * height * 0.22);
      ctx.stroke();
    }
  }
}

// Draw a full-colour fish centred at (x, y), nose pointing along `angle`.
export function drawFish(ctx, species, x, y, scale, angle, wag, flip = false) {
  const length = species.length * scale;
  const height = length * (species.id === 'eel' ? 0.3 : 0.44);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(1, -1);
  drawTailAndFins(ctx, species, length, height, wag);
  const gradient = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
  gradient.addColorStop(0, species.body);
  gradient.addColorStop(0.75, species.body);
  gradient.addColorStop(1, species.belly);
  fishOutline(ctx, length, height);
  ctx.fillStyle = gradient;
  ctx.fill();
  drawPattern(ctx, species, length, height);
  ctx.strokeStyle = 'rgba(20,12,40,0.35)';
  ctx.lineWidth = 2;
  fishOutline(ctx, length, height);
  ctx.stroke();
  ctx.beginPath();                                       // gill curve
  ctx.arc(length * 0.3, 0, height * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';                             // eye
  ctx.beginPath();
  ctx.arc(length * 0.34, -height * 0.14, height * 0.105, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b1030';
  ctx.beginPath();
  ctx.arc(length * 0.365, -height * 0.14, height * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The underwater silhouette that circles the bobber before it bites.
export function drawFishShadow(ctx, species, x, y, scale, angle, wag, alpha = 0.5) {
  const length = species.length * scale;
  const height = length * 0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#12082b';
  ctx.beginPath();
  ctx.moveTo(-length * 0.45, 0);
  ctx.lineTo(-length * 0.78, -height * 0.6 + wag * 7);
  ctx.lineTo(-length * 0.68, wag * 3);
  ctx.lineTo(-length * 0.78, height * 0.6 + wag * 7);
  ctx.closePath();
  ctx.fill();
  fishOutline(ctx, length, height);
  ctx.fill();
  ctx.restore();
}
