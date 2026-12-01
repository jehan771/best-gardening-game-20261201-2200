// Harvest Hollow — all canvas drawing: golden-hour garden, beds, crops at
// four growth stages, panels, calendar, overlays and weather effects.
// One logical canvas of 1280x720, scaled to fit the window.
'use strict';

const VIEW_W = 1280;
const VIEW_H = 720;

// Layout rectangles, shared with input.js (hit testing) via Layout.
const Layout = {
  header: { x: 0, y: 0, w: 1280, h: 60 },
  calendar: { x: 16, y: 66, w: 1248, h: 26 },
  leftPanel: { x: 16, y: 100, w: 216, h: 548 },
  beds: { x: 248, y: 100, w: 716, h: 548 },
  rightPanel: { x: 980, y: 100, w: 284, h: 548 },
  footer: { x: 0, y: 656, w: 1280, h: 64 },
  bedW: 167, bedH: 172, bedGapX: 16, bedGapY: 14,
};

function bedRect(i) {
  const col = i % 4, row = Math.floor(i / 4);
  return {
    x: Layout.beds.x + col * (Layout.bedW + Layout.bedGapX),
    y: Layout.beds.y + row * (Layout.bedH + Layout.bedGapY),
    w: Layout.bedW, h: Layout.bedH,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || '600') + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// Shorten a string with … so it fits maxWidth at the current font.
function ellipsize(ctx, s, maxWidth) {
  if (ctx.measureText(s).width <= maxWidth) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + '…').width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, lo) + '…';
}

function drawSky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (state.weather === 'rainy') {
    g.addColorStop(0, '#7d8aa0'); g.addColorStop(0.5, '#a8b0bd'); g.addColorStop(1, '#c9b489');
  } else if (state.weather === 'cloudy') {
    g.addColorStop(0, '#f2c98a'); g.addColorStop(0.55, '#f7dcb0'); g.addColorStop(1, '#e8b96f');
  } else {
    g.addColorStop(0, '#ffb347'); g.addColorStop(0.45, '#ffcf7d'); g.addColorStop(1, '#f7e3a1');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low golden sun.
  const sx = 1120, sy = 118;
  const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
  sg.addColorStop(0, 'rgba(255,244,200,0.95)');
  sg.addColorStop(0.4, 'rgba(255,214,120,0.55)');
  sg.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 100, sy - 100, 200, 200);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,250,235,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * 6 + i * 470) % 1500) - 110;
    const cy = 52 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills and fence line.
  ctx.fillStyle = '#8fae62';
  ctx.beginPath();
  ctx.moveTo(0, 640); ctx.quadraticCurveTo(320, 560, 640, 620);
  ctx.quadraticCurveTo(960, 668, 1280, 600); ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
  ctx.fill();
  ctx.fillStyle = '#7ba050';
  ctx.beginPath();
  ctx.moveTo(0, 668); ctx.quadraticCurveTo(420, 620, 1280, 664); ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
  ctx.fill();
}

function drawHeader(ctx, state) {
  ctx.fillStyle = 'rgba(43,32,18,0.88)';
  ctx.fillRect(0, 0, VIEW_W, 60);
  text(ctx, '🌻 HARVEST HOLLOW', 18, 30, 26, '#ffd97a', 'left', '800');
  text(ctx, 'Day ' + state.day + ' / ' + SEASON_DAYS, 330, 30, 20, '#ffffff', 'left', '700');
  // Coins.
  ctx.fillStyle = '#3a2c14';
  roundRect(ctx, 470, 12, 150, 36, 18); ctx.fill();
  text(ctx, '🪙 ' + state.coins + 'c', 545, 31, 20, '#ffd97a', 'center', '800');
  // Goal progress.
  const gx = 640, gw = 330;
  ctx.fillStyle = '#3a2c14';
  roundRect(ctx, gx, 12, gw, 36, 18); ctx.fill();
  const frac = Math.min(1, state.earned / GOAL_COINS);
  ctx.fillStyle = '#ffb52e';
  if (frac > 0) { roundRect(ctx, gx + 3, 15, Math.max(12, (gw - 6) * frac), 30, 15); ctx.fill(); }
  text(ctx, 'Goal ' + state.earned + ' / ' + GOAL_COINS + 'c', gx + gw / 2, 31, 16, '#ffffff', 'center', '800');
  // Weather.
  const wIcon = state.weather === 'rainy' ? '🌧 Rainy' : state.weather === 'cloudy' ? '⛅ Cloudy' : '☀️ Sunny';
  text(ctx, wIcon, 1010, 30, 18, '#ffffff', 'left', '700');
  text(ctx, 'Season ends Day 10', 1262, 30, 13, '#ffcf7d', 'right', '600');
}

function drawCalendar(ctx, state) {
  const c = Layout.calendar;
  const cw = c.w / SEASON_DAYS;
  text(ctx, 'SEASON', 16, c.y + 13, 12, '#5a3d16', 'left', '800');
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = 84 + (d - 1) * ((c.w - 84) / SEASON_DAYS);
    const w = (c.w - 84) / SEASON_DAYS - 4;
    const past = d < state.day, today = d === state.day;
    ctx.fillStyle = today ? '#ff8c1a' : past ? '#b98d4f' : 'rgba(255,255,255,0.85)';
    roundRect(ctx, x, c.y, w, c.h, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,61,22,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, 'D' + d, x + w / 2, c.y + 13, 12, today ? '#fff' : '#5a3d16', 'center', '800');
  }
}

function drawSeedPanel(ctx, state, hover) {
  const p = Layout.leftPanel;
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(90,61,22,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, '🌱 SEED SHOP', p.x + 14, p.y + 22, 15, '#5a3d16', 'left', '800');
  text(ctx, 'click a seed, then a bed', p.x + 14, p.y + 42, 11, '#8a6b3a', 'left', '600');
  let y = p.y + 62;
  CROPS.forEach((crop, idx) => {
    const sel = state.tool === 'seed:' + crop.id;
    const have = state.seeds[crop.id] || 0;
    const afford = state.coins >= crop.seed;
    const row = { x: p.x + 10, y, w: p.w - 20, h: 46 };
    if (sel) { ctx.fillStyle = '#ffe9b0'; roundRect(ctx, row.x, row.y, row.w, row.h, 9); ctx.fill(); }
    else if (hover && hover.kind === 'seed' && hover.index === idx) { ctx.fillStyle = '#fff6dd'; roundRect(ctx, row.x, row.y, row.w, row.h, 9); ctx.fill(); }
    drawCropMini(ctx, crop, row.x + 22, row.y + 23, 2);
    text(ctx, crop.name, row.x + 44, row.y + 15, 13, '#3a2c14', 'left', '800');
    text(ctx, crop.days + 'd  ·  ' + crop.pay + 'c', row.x + 44, row.y + 33, 11, '#7a5c2e', 'left', '600');
    text(ctx, '🪙' + crop.seed, row.x + row.w - 64, row.y + 15, 13, afford ? '#3a2c14' : '#c0392b', 'left', '800');
    text(ctx, 'x' + have, row.x + row.w - 64, row.y + 33, 12, '#7a5c2e', 'left', '700');
    // Buy one more seed: green + button at the row's right end.
    ctx.fillStyle = afford ? '#3f8f3a' : '#b9a488';
    ctx.beginPath(); ctx.arc(row.x + row.w - 20, row.y + 23, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, '+', row.x + row.w - 20, row.y + 24, 18, '#fff', 'center', '800');
    y += 52;
  });
  // Harvest basket.
  const by = p.y + 62 + CROPS.length * 52 + 6;
  ctx.fillStyle = '#f3e2b8';
  roundRect(ctx, p.x + 10, by, p.w - 20, 92, 9); ctx.fill();
  text(ctx, '🧺 HARVEST BASKET', p.x + 22, by + 16, 13, '#5a3d16', 'left', '800');
  const entries = Object.entries(state.basket).filter((e) => e[1] > 0);
  if (!entries.length) text(ctx, 'Nothing harvested yet —', p.x + 22, by + 40, 12, '#8a6b3a', 'left', '600');
  if (!entries.length) text(ctx, 'plant, water, harvest!', p.x + 22, by + 58, 12, '#8a6b3a', 'left', '600');
  entries.slice(0, 3).forEach((e, k) => {
    const crop = CROP_BY_ID[e[0]];
    drawCropMini(ctx, crop, p.x + 34, by + 38 + k * 18, 1);
    text(ctx, crop.name + ' × ' + e[1], p.x + 50, by + 38 + k * 18, 12, '#3a2c14', 'left', '700');
  });
  if (entries.length > 3) text(ctx, '+ ' + (entries.length - 3) + ' more…', p.x + 22, by + 76, 11, '#8a6b3a', 'left', '600');
  text(ctx, 'Harvested: ' + state.harvestedCount + '  ·  Earned: ' + state.earned + 'c', p.x + 14, p.y + p.h - 14, 12, '#5a3d16', 'left', '700');
}

// Tiny crop icon for the seed shop and basket: the ready fruit, so each
// crop is recognisable at a glance instead of six identical sprouts.
function drawCropMini(ctx, crop, cx, cy, stage) {
  void stage;
  drawCrop(ctx, crop, cx, cy, 3, 0.85);
}

// The crop itself, drawn at one of four stages, scaled by `s`.
// Stage 0 seed dots, 1 sprout, 2 growing plant, 3 ready with fruit.
function drawCrop(ctx, crop, cx, cy, stage, s) {
  const u = 10 * s;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    ctx.fillStyle = '#8a6b3a';
    ctx.beginPath(); ctx.arc(-u * 0.4, u * 0.5, u * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(u * 0.35, u * 0.6, u * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, u * 0.3, u * 0.24, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, u * 0.7); ctx.quadraticCurveTo(0, u * 0.1, -u * 0.55, -u * 0.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, u * 0.7); ctx.quadraticCurveTo(0, u * 0.1, u * 0.55, -u * 0.25); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-u * 0.55, -u * 0.3, u * 0.42, u * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(u * 0.55, -u * 0.3, u * 0.42, u * 0.2, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    const tall = crop.id === 'sunflower' || crop.id === 'tomato';
    const h = tall ? 2.1 : 1.5;
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, u * 0.8); ctx.quadraticCurveTo(u * 0.15, 0, 0, -u * h); ctx.stroke();
    // Leaves.
    ctx.fillStyle = crop.leaf;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * u * 0.55, -u * (h - 0.55), u * 0.55, u * 0.28, side * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 2) {
      // Bud / young fruit.
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, -u * h, u * 0.32, 0, Math.PI * 2); ctx.fill();
    } else {
      drawFruit(ctx, crop, 0, -u * h, u, h);
    }
  }
  ctx.restore();
}

function drawFruit(ctx, crop, x, y, u, h) {
  ctx.save();
  ctx.translate(x, y);
  if (crop.id === 'sunflower') {
    ctx.fillStyle = '#ffc93c';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * u * 0.85, Math.sin(a) * u * 0.85, u * 0.5, u * 0.22, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath(); ctx.arc(0, 0, u * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath(); ctx.arc(-u * 0.2, -u * 0.15, u * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(u * 0.22, u * 0.18, u * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(0, u * 0.35, u * 1.05, u * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c85f0e'; ctx.lineWidth = 2 * (u / 10);
    ctx.beginPath(); ctx.moveTo(0, -u * 0.45); ctx.quadraticCurveTo(u * 0.5, u * 0.35, 0, u * 1.15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -u * 0.45); ctx.quadraticCurveTo(-u * 0.5, u * 0.35, 0, u * 1.15); ctx.stroke();
    ctx.strokeStyle = '#3e7d32'; ctx.lineWidth = 3 * (u / 10);
    ctx.beginPath(); ctx.moveTo(0, -u * 0.45); ctx.quadraticCurveTo(u * 0.2, -u * 0.8, u * 0.45, -u * 0.7); ctx.stroke();
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * u * 0.55, u * 0.15 + Math.sin(a) * u * 0.5, u * 0.45, u * 0.6, a * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.moveTo(-u * 0.55, -u * 0.2); ctx.quadraticCurveTo(0, -u * 0.6, u * 0.55, -u * 0.2);
    ctx.quadraticCurveTo(u * 0.3, u * 0.9, 0, u * 1.15); ctx.quadraticCurveTo(-u * 0.3, u * 0.9, -u * 0.55, -u * 0.2); ctx.fill();
    ctx.strokeStyle = '#c85f0e'; ctx.lineWidth = 1.6 * (u / 10);
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-u * 0.3, u * (0.2 + i * 0.35)); ctx.lineTo(u * 0.3, u * (0.2 + i * 0.35)); ctx.stroke(); }
  } else {
    // Radish / tomato: round fruit clusters.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(-u * 0.42, u * 0.1, u * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(u * 0.42, u * 0.1, u * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -u * 0.45, u * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(-u * 0.55, -u * 0.05, u * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-u * 0.13, -u * 0.6, u * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBeds(ctx, state, hover, t) {
  for (let i = 0; i < state.beds.length; i++) {
    const b = state.beds[i];
    const r = bedRect(i);
    const isHover = hover && hover.kind === 'bed' && hover.index === i;
    // Soil.
    ctx.fillStyle = b.wet ? '#6b4a26' : '#8a6238';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.fillStyle = b.wet ? '#5d3f20' : '#7a542c';
    roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 9); ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      ctx.beginPath(); ctx.moveTo(r.x + 14, r.y + (r.h / 4) * f); ctx.lineTo(r.x + r.w - 14, r.y + (r.h / 4) * f); ctx.stroke();
    }
    if (b.wet) {
      ctx.fillStyle = 'rgba(120,180,255,0.25)';
      roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 9); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(r.x + 40, r.y + 26, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Bed number (bottom-right, clear of the badges and pips).
    text(ctx, String(i + 1), r.x + r.w - 12, r.y + r.h - 14, 11, 'rgba(255,240,210,0.8)', 'right', '700');
    if (b.crop) {
      const crop = CROP_BY_ID[b.crop];
      const stage = cropStage(crop, b.progress);
      if (b.wilted) {
        drawWilted(ctx, r.x + r.w / 2, r.y + r.h / 2 - 4);
        text(ctx, 'WILTED — click to clear', r.x + r.w / 2, r.y + r.h - 32, 11, '#ffb14d', 'center', '800');
      } else {
        const pulse = stage === 3 ? 1 + Math.sin(t / 300 + i) * 0.04 : 1;
        drawCrop(ctx, crop, r.x + r.w / 2, r.y + r.h / 2 + 14, stage, 2.1 * pulse);
      }
      if (stage === 3 && !b.wilted) {
        // Ready glow + harvest value.
        ctx.strokeStyle = 'rgba(255,213,74,0.95)'; ctx.lineWidth = 3;
        roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 11); ctx.stroke();
        const v = cropValue(crop, b, state.demand);
        ctx.fillStyle = '#ffd54a';
        roundRect(ctx, r.x + r.w - 62, r.y + 8, 54, 22, 11); ctx.fill();
        text(ctx, '🪙' + v, r.x + r.w - 35, r.y + 20, 13, '#3a2c14', 'center', '800');
      }
      // Growth pips.
      for (let p = 0; p < crop.days; p++) {
        ctx.fillStyle = p < b.progress ? '#ffd54a' : 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(r.x + r.w / 2 - (crop.days - 1) * 8 + p * 16, r.y + r.h - 14, 5, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, b.wilted ? '' : crop.name, r.x + r.w / 2, r.y + r.h - 32, 12, '#fff3d6', 'center', '700');
      if (b.aphid) {
        drawAphids(ctx, r.x + r.w / 2, r.y + r.h / 2 - 8, t);
        ctx.fillStyle = '#e23b2e';
        roundRect(ctx, r.x + 8, r.y + 8, 58, 22, 11); ctx.fill();
        text(ctx, '⚠ APHID', r.x + 37, r.y + 20, 11, '#fff', 'center', '800');
      }
      if (b.bee) {
        drawBee(ctx, r.x + r.w - 34, r.y + r.h - 40, t);
        ctx.fillStyle = '#ffd54a';
        roundRect(ctx, r.x + r.w - 66, r.y + r.h - 70, 58, 20, 10); ctx.fill();
        text(ctx, '+6c 🍯', r.x + r.w - 37, r.y + r.h - 59, 11, '#3a2c14', 'center', '800');
      }
    } else {
      text(ctx, b.wilted ? '' : 'empty', r.x + r.w / 2, r.y + r.h / 2, 13, 'rgba(255,240,210,0.55)', 'center', '600');
      if (b.wilted) text(ctx, 'wilted — shovel it', r.x + r.w / 2, r.y + r.h / 2, 12, '#e8b04b', 'center', '700');
    }
    if (isHover) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 12); ctx.stroke();
    }
  }
}

function drawWilted(ctx, cx, cy) {
  ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy + 26); ctx.quadraticCurveTo(cx - 8, cy + 4, cx - 24, cy - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy + 26); ctx.quadraticCurveTo(cx + 8, cy + 6, cx + 22, cy - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy + 26); ctx.quadraticCurveTo(cx, cy + 2, cx - 2, cy - 16); ctx.stroke();
  ctx.fillStyle = '#a9803e';
  ctx.beginPath(); ctx.ellipse(cx - 24, cy - 10, 13, 6, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 22, cy - 6, 12, 6, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx - 2, cy - 18, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
}

function drawAphids(ctx, cx, cy, t) {
  ctx.fillStyle = '#2b2118';
  for (let i = 0; i < 3; i++) {
    const ox = Math.sin(t / 240 + i * 2.1) * 6 + (i - 1) * 14;
    const oy = Math.cos(t / 300 + i) * 4;
    ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + ox - 3, cy + oy - 4, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + ox + 3, cy + oy - 4, 1.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBee(ctx, cx, cy, t) {
  const bx = cx + Math.sin(t / 220) * 8;
  const by = cy + Math.cos(t / 180) * 6;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(bx - 4, by - 7, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(bx + 4, by - 7, 6, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffcf3d';
  ctx.beginPath(); ctx.ellipse(bx, by, 7, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(bx - 2, by - 5, 3, 10);
  ctx.fillRect(bx + 3, by - 4, 2, 8);
}

function drawRightPanel(ctx, state, hover) {
  const p = Layout.rightPanel;
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(90,61,22,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  let y = p.y + 14;
  // Market demand card.
  const demand = CROP_BY_ID[state.demand];
  ctx.fillStyle = '#fff0c2';
  roundRect(ctx, p.x + 12, y, p.w - 24, 58, 10); ctx.fill();
  text(ctx, '📈 MARKET DEMAND', p.x + 24, y + 15, 12, '#8a5a00', 'left', '800');
  drawCropMini(ctx, demand, p.x + 40, y + 40, 3);
  text(ctx, demand.name + ' pays DOUBLE today', p.x + 58, y + 40, 14, '#3a2c14', 'left', '800');
  y += 70;
  // Watering can.
  text(ctx, '💧 WATERING CAN  [C]', p.x + 14, y + 8, 14, '#5a3d16', 'left', '800');
  const canX = p.x + 14, canW = p.w - 28;
  ctx.fillStyle = '#d9c39a';
  roundRect(ctx, canX, y + 22, canW, 16, 8); ctx.fill();
  ctx.fillStyle = '#3f9be0';
  if (state.can > 0) { roundRect(ctx, canX + 2, y + 24, (canW - 4) * (state.can / CAN_MAX), 12, 6); ctx.fill(); }
  text(ctx, state.can + ' / ' + CAN_MAX + ' water', canX + canW / 2, y + 30, 12, '#fff', 'center', '800');
  drawCan(ctx, p.x + p.w - 52, y + 62, state.can / CAN_MAX);
  text(ctx, '1 water per bed · refill free', p.x + 14, y + 62, 12, '#7a5c2e', 'left', '600');
  text(ctx, 'at the pond [R]', p.x + 14, y + 80, 12, '#7a5c2e', 'left', '600');
  y += 96;
  // Pond (clickable refill).
  const pond = { x: p.x + 12, y, w: p.w - 24, h: 74 };
  const pondHover = hover && hover.kind === 'pond';
  const pg = ctx.createLinearGradient(pond.x, pond.y, pond.x, pond.y + pond.h);
  pg.addColorStop(0, '#5fb3e8'); pg.addColorStop(1, '#2f7fb8');
  ctx.fillStyle = pg;
  roundRect(ctx, pond.x, pond.y, pond.w, pond.h, 34); ctx.fill();
  if (pondHover) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(pond.x + 60, pond.y + 22, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(pond.x + pond.w - 70, pond.y + 50, 44, 7, 0, 0, Math.PI * 2); ctx.fill();
  text(ctx, '🏞️ THE POND — click to refill', pond.x + pond.w / 2, pond.y + pond.h / 2, 14, '#fff', 'center', '800');
  y += 86;
  // Tools.
  text(ctx, '🧰 TOOLS', p.x + 14, y + 8, 14, '#5a3d16', 'left', '800');
  const tools = [
    { id: 'can', label: 'Can', key: '[C]', icon: '💧' },
    { id: 'shovel', label: 'Shovel', key: '[S]', icon: '🪏' },
    { id: 'compost', label: 'Compost ×' + state.compost, key: '[K]', icon: '🍂' },
  ];
  let tx = p.x + 12;
  for (const tool of tools) {
    const sel = state.tool === tool.id;
    const w = 82;
    const rect = { x: tx, y: y + 20, w, h: 40 };
    ctx.fillStyle = sel ? '#ffe9b0' : '#f3e2b8';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ff8c1a'; ctx.lineWidth = 2; ctx.stroke(); }
    if (hover && hover.kind === 'tool' && hover.index === tool.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, tool.icon + ' ' + tool.label, rect.x + w / 2, rect.y + 14, 11.5, '#3a2c14', 'center', '800');
    text(ctx, tool.key, rect.x + w / 2, rect.y + 30, 10, '#a98a56', 'center', '700');
    tx += w + 6;
  }
  y += 72;
  // END DAY button.
  const endBtn = { x: p.x + 12, y, w: p.w - 24, h: 52 };
  const endHover = hover && hover.kind === 'endday';
  ctx.fillStyle = endHover ? '#ff9d2e' : '#ff8c1a';
  roundRect(ctx, endBtn.x, endBtn.y, endBtn.w, endBtn.h, 12); ctx.fill();
  ctx.strokeStyle = '#b35c00'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '🌙 END DAY  [E]', endBtn.x + endBtn.w / 2, endBtn.y + 27, 19, '#fff', 'center', '800');
  y += 64;
  // Event feed (ellipsised to the panel width).
  text(ctx, '📜 GARDEN NEWS', p.x + 14, y + 8, 12, '#5a3d16', 'left', '800');
  state.log.slice(-3).forEach((line, k) => {
    text(ctx, '• ' + ellipsize(ctx, line, p.w - 34), p.x + 14, y + 28 + k * 17, 11.5, '#6b4e26', 'left', '600');
  });
}

function drawCan(ctx, cx, cy, frac) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#4a90c2';
  roundRect(ctx, -22, -16, 40, 30, 8); ctx.fill();
  ctx.fillStyle = '#3a7aa8';
  roundRect(ctx, -22, -16, 40, 10, 8); ctx.fill();
  ctx.strokeStyle = '#4a90c2'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, -6); ctx.quadraticCurveTo(-40, -2, -38, 10); ctx.stroke();
  ctx.fillStyle = '#7db8dd';
  ctx.beginPath(); ctx.arc(-38, 12, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2f6b96';
  roundRect(ctx, 18, -12, 8, 22, 4); ctx.fill();
  ctx.fillStyle = '#bfe3ff';
  ctx.fillRect(-16, -2, 28, 3);
  ctx.fillStyle = frac > 0.3 ? '#bfe3ff' : '#ffb3a0';
  text(ctx, Math.round(frac * 10) + '', 0, 8, 12, '#fff', 'center', '800');
  ctx.restore();
}

function drawFooter(ctx, state) {
  ctx.fillStyle = 'rgba(43,32,18,0.88)';
  ctx.fillRect(0, 656, VIEW_W, 64);
  text(ctx, 'Click a seed, then a bed to plant  ·  Can waters  ·  Click a ready crop to harvest  ·  Shovel clears wilted plants  ·  Compost grows +1 instantly',
    640, 676, 14, '#ffe9b0', 'center', '600');
  text(ctx, 'Keys:  1-6 seeds   C can   S shovel   K compost   R refill   E end day   M sound   H help',
    430, 700, 13, '#ffffff', 'center', '700');
  // Tool in hand, right-aligned so it never collides with the hints.
  const toolLabel = state.tool.startsWith('seed:')
    ? 'Holding: ' + CROP_BY_ID[state.selectedSeed].name + ' seeds'
    : state.tool === 'can' ? 'Holding: watering can'
    : state.tool === 'shovel' ? 'Holding: shovel'
    : 'Holding: compost';
  text(ctx, toolLabel + (AudioFX.enabled ? '  ·  🔊 on [M]' : '  ·  🔇 muted [M]'), 1262, 700, 12, '#ffcf7d', 'right', '700');
}

function drawRain(ctx, state, t) {
  if (state.weather !== 'rainy' && !state.rainFx) return;
  ctx.strokeStyle = 'rgba(180,210,255,0.55)';
  ctx.lineWidth = 1.5;
  const n = 70;
  for (let i = 0; i < n; i++) {
    const x = ((i * 173 + t * 0.55) % 1400) - 60;
    const y = ((i * 97 + t * 1.1) % 760) - 20;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
  }
}

// Golden-hour life: drifting pollen, a wandering butterfly and soft sun rays.
function drawAmbience(ctx, state, t) {
  if (state.weather === 'rainy') return;
  // Sun rays.
  ctx.save();
  ctx.translate(1120, 118);
  ctx.fillStyle = 'rgba(255,220,130,0.10)';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(300, -14); ctx.lineTo(300, 14);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Pollen motes drifting over the garden.
  for (let i = 0; i < 26; i++) {
    const px = ((i * 211 + t * 0.012 * (1 + (i % 3))) % 1300) - 10;
    const py = 110 + ((i * 137) % 480) + Math.sin(t / 900 + i * 1.7) * 10;
    const a = 0.25 + 0.2 * Math.sin(t / 400 + i);
    ctx.fillStyle = 'rgba(255,230,150,' + Math.max(0.05, a).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(px, py, 2 + (i % 3) * 0.7, 0, Math.PI * 2); ctx.fill();
  }
  // One butterfly looping the beds.
  const bx = 620 + Math.sin(t / 2600) * 320;
  const by = 300 + Math.sin(t / 1700) * 90;
  const flap = Math.sin(t / 90) * 0.7;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = '#ff9d5c';
  ctx.beginPath(); ctx.ellipse(-6, -4 * flap, 7, 5, -0.5 - flap * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, -4 * flap, 7, 5, 0.5 + flap * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e26d1f';
  ctx.beginPath(); ctx.ellipse(0, 2, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawOverlay(ctx, state, t) {
  if (state.phase === 'start') {
    ctx.fillStyle = 'rgba(30,20,8,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(255,251,240,0.97)';
    roundRect(ctx, 290, 110, 700, 500, 18); ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '🌻 HARVEST HOLLOW', 640, 168, 44, '#5a3d16', 'center', '800');
    text(ctx, 'A golden-hour garden at the edge of the pond', 640, 208, 17, '#8a6b3a', 'center', '600');
    const lines = [
      '🌱 Plant 6 crops in 12 beds — radishes in 2 days, pumpkins in 5.',
      '💧 Water with the can (10 pours, refill free at the pond). A wet bed',
      '   grows one step each night; dry beds wait, wet soil carries over.',
      '🐛 Aphids land each morning and block growth — shoo them, or the',
      '   crop wilts after two mornings. Shovel a wilted plant for compost.',
      '🐝 Bees visit sunflowers for +6c honey. The market pays DOUBLE',
      '   for one crop each day. Rain waters everything, free.',
      '🎯 Earn 450 coins from harvests before the 10-day season ends.',
    ];
    lines.forEach((l, i) => text(ctx, l, 640, 252 + i * 26, 15.5, '#3a2c14', 'center', '600'));
    const pulse = 0.75 + Math.sin(t / 280) * 0.25;
    ctx.fillStyle = 'rgba(255,140,26,' + pulse.toFixed(2) + ')';
    roundRect(ctx, 470, 470, 340, 56, 14); ctx.fill();
    text(ctx, '▶  START THE SEASON', 640, 499, 21, '#fff', 'center', '800');
    text(ctx, 'Mouse + keys 1-6 · C · S · K · E · R · M · H', 640, 556, 13, '#8a6b3a', 'center', '700');
  } else if (state.phase === 'summary') {
    const s = state.summary || { grew: 0, wilted: 0 };
    ctx.fillStyle = 'rgba(30,20,8,0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(255,251,240,0.97)';
    roundRect(ctx, 390, 170, 500, 340, 18); ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '🌙 Night ' + (state.day - 1) + ' falls…', 640, 216, 28, '#5a3d16', 'center', '800');
    text(ctx, s.grew + ' beds grew a step in the wet soil', 640, 272, 16, '#3a2c14', 'center', '600');
    text(ctx, s.wilted ? '🥀 ' + s.wilted + ' crop(s) wilted under the aphids' : 'No crops lost tonight', 640, 302, 16, s.wilted ? '#c0392b' : '#3f8f3a', 'center', '700');
    text(ctx, 'Weather tomorrow: ' + (state.weather === 'rainy' ? '🌧 Rain — free watering!' : state.weather === 'cloudy' ? '⛅ Cloudy' : '☀️ Sunny'), 640, 332, 16, '#3a2c14', 'center', '600');
    text(ctx, 'Market wants ' + CROP_BY_ID[state.demand].name + ' — double pay', 640, 362, 16, '#8a5a00', 'center', '700');
    text(ctx, 'Day ' + state.day + ' of ' + SEASON_DAYS + '  ·  Earned ' + state.earned + ' / ' + GOAL_COINS + 'c', 640, 396, 15, '#5a3d16', 'center', '800');
    ctx.fillStyle = '#ff8c1a';
    roundRect(ctx, 500, 424, 280, 48, 12); ctx.fill();
    text(ctx, '▶  START DAY ' + state.day, 640, 449, 18, '#fff', 'center', '800');
  } else if (state.phase === 'end') {
    ctx.fillStyle = 'rgba(30,20,8,0.75)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(255,251,240,0.97)';
    roundRect(ctx, 330, 120, 620, 480, 18); ctx.fill();
    ctx.strokeStyle = state.won ? '#3f8f3a' : '#d9a441'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, state.won ? '🏆 SEASON COMPLETE!' : '🌙 THE SEASON ENDS', 640, 176, 36, '#5a3d16', 'center', '800');
    text(ctx, state.won
      ? 'You earned ' + state.earned + 'c — the hollow overflows!'
      : 'You earned ' + state.earned + 'c of the ' + GOAL_COINS + 'c goal.', 640, 222, 18, state.won ? '#3f8f3a' : '#8a6b3a', 'center', '700');
    const rows = [
      ['Crops harvested', String(state.stats.harvested)],
      ['Seeds planted', String(state.stats.planted)],
      ['Beds watered', String(state.stats.watered)],
      ['Aphids shooed', String(state.stats.aphidsShooed)],
      ['Wilted plants cleared', String(state.stats.wilted)],
      ['Bee visits', String(state.stats.bees)],
      ['Rainy days', String(state.stats.rainDays)],
      ['Coins spent on seeds', state.spent + 'c'],
    ];
    rows.forEach((r, i) => {
      text(ctx, r[0], 420, 268 + i * 28, 15, '#3a2c14', 'left', '600');
      text(ctx, r[1], 860, 268 + i * 28, 15, '#3a2c14', 'right', '800');
    });
    ctx.fillStyle = '#ff8c1a';
    roundRect(ctx, 470, 520, 340, 52, 14); ctx.fill();
    text(ctx, '↻  PLAY AGAIN', 640, 547, 19, '#fff', 'center', '800');
  }
}

// Cursor follower: the tool in hand.
function drawCursorTool(ctx, state, mx, my) {
  if (state.tool === 'can') drawCan(ctx, mx + 16, my + 8, state.can / CAN_MAX);
  else if (state.tool === 'shovel') { text(ctx, '🪏', mx + 14, my + 6, 26, '#000', 'left', '400'); }
  else if (state.tool === 'compost') { text(ctx, '🍂', mx + 14, my + 6, 26, '#000', 'left', '400'); }
  else if (state.tool.startsWith('seed:')) {
    const crop = CROP_BY_ID[state.selectedSeed];
    drawCropMini(ctx, crop, mx + 18, my + 8, 1);
  }
}

function render(ctx, state, hover, t, mouse) {
  drawSky(ctx, state, t);
  drawHeader(ctx, state);
  drawCalendar(ctx, state);
  drawSeedPanel(ctx, state, hover);
  drawBeds(ctx, state, hover, t);
  drawRightPanel(ctx, state, hover);
  drawFooter(ctx, state);
  drawRain(ctx, state, t);
  drawAmbience(ctx, state, t);
  drawOverlay(ctx, state, t);
  if (state.phase === 'play' && mouse) drawCursorTool(ctx, state, mouse.x, mouse.y);
}

if (typeof module !== 'undefined') module.exports = { Layout, bedRect, render, drawCrop, VIEW_W, VIEW_H };
