// Kebun Mentari — all drawing on one canvas. The playfield is a fixed
// 1280x720 logical area, scaled to the window. Nothing here loads a file.

import {
  CAN, CROPS, CROP_ORDER, DAYS_PER_SEASON, FIELD, FONT, FESTIVAL_DAY,
  PALETTE, SEASONS, TOTAL_DAYS, WEATHER,
} from './config.js';
import { growthStage, isFestival, seasonOf, sellPrice } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Fixed layout, shared by the renderer and the click handling. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 52 },
  calendar: { x: 8, y: 56, w: 1264, h: 40 },
  left: { x: 8, y: 104, w: 188, h: 608 },
  garden: { x: 204, y: 104, w: 864, h: 540 },
  right: { x: 1084, y: 104, w: 188, h: 608 },
  bottom: { x: 204, y: 652, w: 864, h: 60 },
  bed: { w: 420, h: 258, gapX: 24, gapY: 24 },
  plot: { w: 184, h: 100, gapX: 12, gapY: 12, pad: 18 },
};

export function bedOrigin(bed) {
  const col = bed % 2;
  const row = Math.floor(bed / 2);
  return {
    x: LAYOUT.garden.x + col * (LAYOUT.bed.w + LAYOUT.bed.gapX),
    y: LAYOUT.garden.y + row * (LAYOUT.bed.h + LAYOUT.bed.gapY),
  };
}

export function plotRect(bed, slot) {
  const o = bedOrigin(bed);
  const col = slot % 2;
  const row = Math.floor(slot / 2);
  return {
    x: o.x + LAYOUT.plot.pad + col * (LAYOUT.plot.w + LAYOUT.plot.gapX),
    y: o.y + LAYOUT.plot.pad + row * (LAYOUT.plot.h + LAYOUT.plot.gapY),
    w: LAYOUT.plot.w,
    h: LAYOUT.plot.h,
  };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Geometry of every clickable control, in logical coordinates. */
export function controls(state) {
  const c = {};
  const left = LAYOUT.left;
  c.seeds = CROP_ORDER.map((id, i) => ({ id, x: left.x + 6, y: left.y + 34 + i * 62, w: left.w - 12, h: 56 }));
  c.tools = [
    { id: 'plant', label: '🌱 Tanam', x: left.x + 6, y: left.y + 414, w: (left.w - 18) / 2, h: 34 },
    { id: 'water', label: '🚿 Siram', x: left.x + 12 + (left.w - 18) / 2, y: left.y + 414, w: (left.w - 18) / 2, h: 34 },
    { id: 'harvest', label: '🧺 Panen', x: left.x + 6, y: left.y + 454, w: (left.w - 18) / 2, h: 34 },
    { id: 'hoe', label: '⛏️ Cangkul', x: left.x + 12 + (left.w - 18) / 2, y: left.y + 454, w: (left.w - 18) / 2, h: 34 },
  ];
  const right = LAYOUT.right;
  c.sell = { x: right.x + 6, y: right.y + 300, w: right.w - 12, h: 40 };
  c.endDay = { x: right.x + 6, y: right.y + 348, w: right.w - 12, h: 44 };
  c.well = { x: right.x + 6, y: right.y + 400, w: right.w - 12, h: 40 };
  c.mute = { x: right.x + 6, y: right.y + 448, w: right.w - 12, h: 30 };
  c.start = { x: 490, y: 500, w: 300, h: 56 };
  c.restart = { x: 490, y: 520, w: 300, h: 56 };
  return c;
}

/** What lives under a click: a plot, a seed row, a tool, or a button. */
export function hitTest(state, x, y) {
  const c = controls(state);
  if (state.screen === SCREEN_TITLE && inside(c.start, x, y)) return { kind: 'start' };
  if (state.screen === SCREEN_OVER && inside(c.restart, x, y)) return { kind: 'restart' };
  if (state.screen !== SCREEN_PLAY) return null;
  for (let bed = 0; bed < 4; bed += 1) {
    for (let slot = 0; slot < 4; slot += 1) {
      if (inside(plotRect(bed, slot), x, y)) return { kind: 'plot', index: bed * 4 + slot };
    }
  }
  for (const row of c.seeds) if (inside(row, x, y)) return { kind: 'seed', id: row.id };
  for (const tool of c.tools) if (inside(tool, x, y)) return { kind: 'tool', id: tool.id };
  if (inside(c.sell, x, y)) return { kind: 'sell' };
  if (inside(c.endDay, x, y)) return { kind: 'endday' };
  if (inside(c.well, x, y)) return { kind: 'well' };
  if (inside(c.mute, x, y)) return { kind: 'mute' };
  return null;
}

// ---- small drawing helpers ----

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 10, y + 22);
  }
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sparkle(ctx, x, y, t) {
  const s = 3 + Math.sin(t * 4 + x) * 1.5;
  ctx.strokeStyle = '#fff6b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x + s, y);
  ctx.moveTo(x, y - s);
  ctx.lineTo(x, y + s);
  ctx.stroke();
}

// ---- plants, one per crop, at growth stages 0-4 ----

function drawPlant(ctx, cropId, stage, cx, baseY, scale, t) {
  const crop = CROPS[cropId];
  const s = scale;
  if (stage === 0) {
    ctx.fillStyle = '#5d3d22';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4 * s, 12 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx - 4 * s, baseY - 6 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.arc(cx + 4 * s, baseY - 6 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 12 * s);
    ctx.stroke();
    leaf(ctx, cx - 4 * s, baseY - 10 * s, 12 * s, -0.7, crop.leaf);
    leaf(ctx, cx + 4 * s, baseY - 10 * s, 12 * s, 0.7, crop.leaf);
    return;
  }
  // Stages 2-4: a leafy bush, then fruit, then full fruit with sparkle.
  const bush = stage === 2 ? 1 : stage === 3 ? 1.35 : 1.6;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - 18 * s * bush);
  ctx.stroke();
  for (const [dx, dy, ang] of [[-12, -8, -0.9], [12, -8, 0.9], [-8, -18, -0.5], [8, -18, 0.5], [0, -24, 0]]) {
    leaf(ctx, cx + dx * s * bush, baseY + dy * s * bush, 16 * s * bush, ang, crop.leaf);
  }
  if (cropId === 'matahari' && stage >= 3) {
    // Tall sunflower head.
    ctx.strokeStyle = '#4a7d2e';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 52 * s);
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 16 * s, baseY - 52 * s + Math.sin(a) * 16 * s, 9 * s, 5 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(cx, baseY - 52 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'labu' && stage >= 3) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 10 * s, (stage === 4 ? 26 : 16) * s, (stage === 4 ? 20 : 13) * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 2 * s;
    for (const off of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + off * s, baseY - 10 * s, 4 * s, (stage === 4 ? 18 : 11) * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (cropId === 'wortel' && stage >= 3) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, baseY - 6 * s);
    ctx.lineTo(cx + 8 * s, baseY - 6 * s);
    ctx.lineTo(cx, baseY + (stage === 4 ? 14 : 6) * s);
    ctx.closePath();
    ctx.fill();
  } else if (stage >= 3) {
    const n = stage === 4 ? 4 : 2;
    const spots = [[-12, -16], [10, -20], [-4, -28], [14, -8]];
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < n; i += 1) {
      const [dx, dy] = spots[i];
      ctx.beginPath();
      if (cropId === 'cabai') ctx.ellipse(cx + dx * s, baseY + dy * s, 4 * s, 9 * s, 0.4, 0, Math.PI * 2);
      else ctx.arc(cx + dx * s, baseY + dy * s, (cropId === 'stroberi' ? 6 : 7) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    sparkle(ctx, cx - 18 * s, baseY - 34 * s, t);
    sparkle(ctx, cx + 18 * s, baseY - 22 * s, t + 1.3);
  }
}

function drawSnail(ctx, x, y, s, t) {
  const bob = Math.sin(t * 2 + x) * 2;
  ctx.fillStyle = '#8a6f4d';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 14 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath();
  ctx.arc(x - 2 * s, y - 6 * s + bob, 8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d3d22';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x - 2 * s, y - 6 * s + bob, 4 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath();
  ctx.arc(x + 10 * s, y - 6 * s + bob, 1.8 * s, 0, Math.PI * 2);
  ctx.fill();
}

// ---- the watering can the gardener holds ----

export function drawWateringCan(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Spout.
  ctx.strokeStyle = '#4a7d2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-30, -18);
  ctx.stroke();
  ctx.fillStyle = '#7ec850';
  ctx.beginPath();
  ctx.arc(-31, -19, 4, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#4a7d2e';
  roundRect(ctx, -16, -16, 34, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#6fae4e';
  roundRect(ctx, -12, -12, 26, 10, 4);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3a6b28';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(20, -3, 10, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

function drawDrops(ctx, x, y, t) {
  ctx.strokeStyle = 'rgba(63, 167, 214, 0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const dx = -34 + i * 5;
    const dy = -14 + ((t * 60 + i * 17) % 26);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 2, y + dy + 7);
    ctx.stroke();
  }
}

// ---- screens ----

function drawTopBar(ctx, state) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = '#2e5d23';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = '#fff8e7';
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Kebun Mentari', 14, 34);
  const season = seasonOf(state.day);
  ctx.font = `16px ${FONT}`;
  ctx.textAlign = 'center';
  const weather = WEATHER[state.weather];
  ctx.fillText(
    `Hari ${state.day} / ${TOTAL_DAYS}  •  Musim ${season.name}  •  ${weather.icon} ${weather.name}${isFestival(state.day) ? '  •  🎉 Festival Panen — harga ganda!' : ''}`,
    640, 32,
  );
  ctx.textAlign = 'right';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(`🪙 ${state.coins} koin`, 1266, 33);
}

function drawCalendar(ctx, state) {
  const cal = LAYOUT.calendar;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, cal.x, cal.y, cal.w, cal.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Kalender Musim', cal.x + 10, cal.y + 25);
  const cellW = 34;
  const startX = cal.x + 128;
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    const season = seasonOf(day);
    const x = startX + (day - 1) * (cellW + 2);
    const y = cal.y + 6;
    ctx.fillStyle = season.light;
    roundRect(ctx, x, y, cellW, 28, 5);
    ctx.fill();
    if (day === state.day) {
      ctx.strokeStyle = '#d64541';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = season.color;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = day === state.day ? '#d64541' : PALETTE.text;
    ctx.font = `bold ${day === state.day ? 14 : 12}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(day), x + cellW / 2, y + 19);
    if (day === FESTIVAL_DAY) {
      ctx.fillStyle = '#f2b705';
      ctx.font = '11px sans-serif';
      ctx.fillText('★', x + cellW - 7, y + 10);
    }
  }
}

function drawSeedShop(ctx, state, t) {
  const left = LAYOUT.left;
  panel(ctx, left.x, left.y, left.w, left.h, '🌱 Toko Benih');
  const c = controls(state);
  for (const row of c.seeds) {
    const crop = CROPS[row.id];
    const owned = state.seeds[row.id];
    const selected = state.tool === 'plant' && state.selectedSeed === row.id;
    ctx.fillStyle = selected ? '#e3f2d5' : '#fffdf6';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4caf50' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    drawPlant(ctx, row.id, 3, row.x + 26, row.y + 48, 0.55, t);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(crop.short ?? crop.name, row.x + 48, row.y + 20);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`${crop.days} hari • jual ${crop.sell}`, row.x + 48, row.y + 37);
    ctx.fillStyle = owned > 0 ? PALETTE.text : PALETTE.danger;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`x${owned}`, row.x + row.w - 8, row.y + 20);
    ctx.fillStyle = '#b8860b';
    ctx.fillText(`${crop.seed}🪙`, row.x + row.w - 8, row.y + 40);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Alat (klik / tombol):', left.x + 10, left.y + 408);
  for (const tool of c.tools) {
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#4caf50' : '#e8ddc4';
    roundRect(ctx, tool.x, tool.y, tool.w, tool.h, 7);
    ctx.fill();
    ctx.fillStyle = active ? '#fff' : PALETTE.text;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(tool.label, tool.x + tool.w / 2, tool.y + 22);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('1-6 benih • C siram • V panen', left.x + 10, left.y + 508);
  ctx.fillText('B cangkul • R isi kendi', left.x + 10, left.y + 526);
  ctx.fillText('Spasi akhiri hari • M suara', left.x + 10, left.y + 544);
  ctx.fillText('Klik siput untuk mengusirnya', left.x + 10, left.y + 562);
  const season = seasonOf(state.day);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`Musim ${season.name}:`, left.x + 10, left.y + 576);
  ctx.fillText(season.hint, left.x + 10, left.y + 592);
}

function drawGarden(ctx, state, t, mouse) {
  const g = LAYOUT.garden;
  // Sky and grass.
  ctx.fillStyle = state.weather === 'rain' ? PALETTE.skyRain : PALETTE.sky;
  roundRect(ctx, g.x, g.y, g.w, g.h, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(g.x, g.y + g.h - 46, g.w, 46);
  // Sun or clouds.
  if (state.weather === 'sunny') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(g.x + 60, g.y + 40, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.5)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + t * 0.1;
      ctx.beginPath();
      ctx.moveTo(g.x + 60 + Math.cos(a) * 30, g.y + 40 + Math.sin(a) * 30);
      ctx.lineTo(g.x + 60 + Math.cos(a) * 38, g.y + 40 + Math.sin(a) * 38);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[120, 36, 1], [300, 28, 0.8]]) {
      ctx.beginPath();
      ctx.arc(g.x + cx, g.y + cy, 18 * s, 0, Math.PI * 2);
      ctx.arc(g.x + cx + 20 * s, g.y + cy + 4, 14 * s, 0, Math.PI * 2);
      ctx.arc(g.x + cx - 20 * s, g.y + cy + 5, 13 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120, 160, 200, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const rx = g.x + ((i * 67 + t * 90) % g.w);
      const ry = g.y + ((i * 53 + t * 240) % g.h);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
  }
  // Beds and plots.
  for (let bed = 0; bed < 4; bed += 1) {
    const o = bedOrigin(bed);
    ctx.fillStyle = PALETTE.bedWood;
    roundRect(ctx, o.x, o.y, LAYOUT.bed.w, LAYOUT.bed.h, 10);
    ctx.fill();
    ctx.fillStyle = '#8a5a30';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Bedengan ${bed + 1}`, o.x + 10, o.y + 12);
    for (let slot = 0; slot < 4; slot += 1) {
      const plot = state.plots[bed * 4 + slot];
      const r = plotRect(bed, slot);
      ctx.fillStyle = plot.moisture > 50 ? PALETTE.soilWet : plot.moisture > 15 ? PALETTE.soil : PALETTE.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Moisture bar.
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(r.x + 8, r.y + r.h - 12, r.w - 16, 5);
      ctx.fillStyle = PALETTE.water;
      ctx.fillRect(r.x + 8, r.y + r.h - 12, (r.w - 16) * (plot.moisture / 100), 5);
      if (plot.crop) {
        const stage = growthStage(plot);
        drawPlant(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 16, 1, t);
        if (stage === 4) {
          ctx.fillStyle = '#fff8e7';
          ctx.font = `bold 11px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('SIAP PANEN', r.x + r.w / 2, r.y + 14);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = `12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('kosong — klik untuk menanam', r.x + r.w / 2, r.y + r.h / 2);
      }
      if (plot.pest) drawSnail(ctx, r.x + r.w - 26, r.y + 22, 1, t);
    }
  }
}

function drawRightPanel(ctx, state) {
  const right = LAYOUT.right;
  panel(ctx, right.x, right.y, right.w, right.h, '🧺 Keranjang Panen');
  let y = right.y + 34;
  let total = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    total += n;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(CROPS[id].name, right.x + 10, y + 14);
    ctx.textAlign = 'right';
    ctx.fillText(`x${n} • ${sellPrice(id, state.day)}`, right.x + right.w - 10, y + 14);
    y += 22;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Total di keranjang: ${total}`, right.x + 10, y + 8);
  const c = controls(state);
  // Water tank.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('🚿 Kendi Air', right.x + 10, right.y + 196);
  ctx.fillStyle = '#dceef7';
  roundRect(ctx, right.x + 10, right.y + 204, right.w - 20, 16, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  roundRect(ctx, right.x + 10, right.y + 204, (right.w - 20) * (state.water / CAN.capacity), 16, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${state.water} / ${CAN.capacity}`, right.x + right.w / 2, right.y + 216);
  // Stats.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`Ditanam: ${state.stats.planted} • Disiram: ${state.stats.watered}`, right.x + 10, right.y + 244);
  ctx.fillText(`Dipanen: ${state.stats.harvested} • Dijual: ${state.soldTotal}`, right.x + 10, right.y + 262);
  ctx.fillText(`Total koin diraih: ${state.earned}`, right.x + 10, right.y + 280);
  // Buttons.
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, c.sell.x, c.sell.y, c.sell.w, c.sell.h, 8);
  ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('💰 Jual Panen', c.sell.x + c.sell.w / 2, c.sell.y + 26);
  ctx.fillStyle = PALETTE.button;
  roundRect(ctx, c.endDay.x, c.endDay.y, c.endDay.w, c.endDay.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('🌙 Akhiri Hari (Spasi)', c.endDay.x + c.endDay.w / 2, c.endDay.y + 28);
  ctx.fillStyle = '#5b8fd6';
  roundRect(ctx, c.well.x, c.well.y, c.well.w, c.well.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('⛲ Isi Kendi (R)', c.well.x + c.well.w / 2, c.well.y + 26);
  ctx.fillStyle = '#e8ddc4';
  roundRect(ctx, c.mute.x, c.mute.y, c.mute.w, c.mute.h, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(state.muted ? '🔇 Suara: mati (M)' : '🔊 Suara: hidup (M)', c.mute.x + c.mute.w / 2, c.mute.y + 20);
}

function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottom;
  ctx.fillStyle = 'rgba(46, 93, 35, 0.92)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'left';
  const toolName = state.tool === 'plant' ? `Tanam: ${CROPS[state.selectedSeed].name}` : { water: 'Siram (kendi di tangan)', harvest: 'Panen', hoe: 'Cangkul' }[state.tool];
  ctx.fillText(`Alat: ${toolName}`, b.x + 14, b.y + 24);
  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(state.message || 'Klik bedengan untuk memakai alat. Tanam, siram, panen, jual — sebelum musim berakhir!', b.x + 14, b.y + 46);
}

function drawTitle(ctx, state, t) {
  // A lush garden behind the title card.
  drawGarden(ctx, state, t, null);
  ctx.fillStyle = 'rgba(20, 40, 16, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 110, 600, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#2e5d23';
  ctx.font = `bold 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Kebun Mentari', 640, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `19px ${FONT}`;
  ctx.fillText('Tanam, siram, dan panen selama 28 hari —', 640, 240);
  ctx.fillText('empat musim, enam tanaman, satu kebunmu.', 640, 268);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Setiap tanaman punya waktunya sendiri. Siram tanahnya,', 640, 310);
  ctx.fillText('usir siputnya, dan jual panenmu di Festival Panen (hari 14).', 640, 334);
  ctx.fillText('Musim favorit membuat tanaman tumbuh 2x lebih cepat!', 640, 358);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Mouse: klik bedengan & toko  •  1-6 benih • C siram • V panen • Spasi akhiri hari', 640, 410);
  const c = controls(state);
  const pulse = 1 + Math.sin(t * 3) * 0.03;
  ctx.save();
  ctx.translate(c.start.x + c.start.w / 2, c.start.y + c.start.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.button;
  roundRect(ctx, -c.start.w / 2, -c.start.h / 2, c.start.w, c.start.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('🌱 Mulai Berkebun', 0, 8);
  ctx.restore();
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText(`Skor terbaikmu: ${state.best} koin`, 640, 580);
  }
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = '#2e5d23';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const g = { letter: 'S', text: '' };
  const grade = state.grade ?? g;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 90, 600, 430, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#2e5d23';
  ctx.font = `bold 44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Musim Selesai!', 640, 170);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 90px ${FONT}`;
  ctx.fillText(grade.letter, 640, 280);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(grade.text, 640, 320);
  ctx.font = `18px ${FONT}`;
  ctx.fillText(`Koin akhir: ${state.coins}  •  Koin diraih: ${state.earned}`, 640, 368);
  ctx.fillText(`Panen: ${state.harvestedTotal} tanaman  •  Terjual: ${state.soldTotal}`, 640, 398);
  ctx.fillText(`Ditanam: ${state.stats.planted}  •  Disiram: ${state.stats.watered}  •  Siput diusir: ${state.stats.pests}`, 640, 428);
  const c = controls(state);
  ctx.fillStyle = PALETTE.button;
  roundRect(ctx, c.restart.x, c.restart.y, c.restart.w, c.restart.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('🔄 Berkebun Lagi', c.restart.x + c.restart.w / 2, c.restart.y + 35);
}

function drawCursor(ctx, state, mouse, t) {
  if (!mouse || state.screen !== SCREEN_PLAY) return;
  if (state.tool === 'water') {
    drawWateringCan(ctx, mouse.x, mouse.y, 1.1);
    drawDrops(ctx, mouse.x, mouse.y, t);
  } else if (state.tool === 'harvest') {
    ctx.fillStyle = '#8a5a30';
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🧺', mouse.x - 12, mouse.y + 10);
  } else if (state.tool === 'hoe') {
    ctx.fillStyle = '#8a5a30';
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('⛏️', mouse.x - 12, mouse.y + 10);
  } else {
    ctx.fillStyle = '#3f9e4d';
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🌱', mouse.x - 12, mouse.y + 10);
  }
}

/** Draw the whole game. `mouse` is the cursor in logical coordinates, or null. */
export function render(ctx, state, t, mouse) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state, t);
    return;
  }
  if (state.screen === SCREEN_OVER) {
    drawGameOver(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawSeedShop(ctx, state, t);
  drawGarden(ctx, state, t, mouse);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawCursor(ctx, state, mouse, t);
}
