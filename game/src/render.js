// Sprout & Season renderer: every pixel is drawn in code — soil beds, plants at
// four growth stages, the watering can, the seed pouch, harvest basket and the
// season calendar. Geometry helpers are exported so clicks hit what is drawn.
import {
  BOTTOM_BAR_Y, CROP_ORDER, CROPS, GARDEN, GRID_COLS, GRID_ROWS, HUD_HEIGHT,
  PANEL_WIDTH, SEASON_DAYS, STAR_CROP, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { isReady, saleValue, scoreOf, stageOf } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_END = 'end';

const BED_W = (GARDEN.width - (GRID_COLS - 1) * GARDEN.gap) / GRID_COLS;
const BED_H = (GARDEN.height - (GRID_ROWS - 1) * GARDEN.gap) / GRID_ROWS;

export function bedRect(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GARDEN.x + col * (BED_W + GARDEN.gap),
    y: GARDEN.y + row * (BED_H + GARDEN.gap),
    width: BED_W,
    height: BED_H,
  };
}

export function seedCardRect(index) {
  return { x: 8, y: 86 + index * 88, width: PANEL_WIDTH - 16, height: 80 };
}

export function buyButtonRect(index) {
  const card = seedCardRect(index);
  return { x: card.x + card.width - 62, y: card.y + 52, width: 54, height: 20 };
}

export function toolButtonRect(tool) {
  return tool === 'can'
    ? { x: 8, y: 610, width: PANEL_WIDTH - 16, height: 36 }
    : { x: 8, y: 568, width: PANEL_WIDTH - 16, height: 36 };
}

export function nextDayButtonRect() {
  return { x: 1120, y: 660, width: 144, height: 44 };
}

function inside(point, rect) {
  return point && point.x >= rect.x && point.x <= rect.x + rect.width
    && point.y >= rect.y && point.y <= rect.y + rect.height;
}
export function hitTest(point) {
  if (!point) return null;
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i += 1) {
    if (inside(point, bedRect(i))) return { kind: 'bed', index: i };
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(point, buyButtonRect(i))) return { kind: 'buy', index: i };
    if (inside(point, seedCardRect(i))) return { kind: 'seed', index: i };
  }
  if (inside(point, toolButtonRect('hand'))) return { kind: 'tool', tool: 'hand' };
  if (inside(point, toolButtonRect('can'))) return { kind: 'tool', tool: 'can' };
  if (inside(point, nextDayButtonRect())) return { kind: 'nextDay' };
  return null;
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

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One plant, drawn for its crop and growth stage, rooted at (x, y) on the soil. */
export function drawPlant(ctx, cropId, stage, x, y, size, pop) {
  const s = size * (1 + 0.25 * pop);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (cropId === 'carrot') {
    const leafLen = stage === 1 ? 10 : stage === 2 ? 16 : 22;
    const count = stage === 1 ? 2 : stage === 2 ? 4 : 5;
    for (let i = 0; i < count; i += 1) {
      leaf(ctx, 0, -2, leafLen, -0.9 + (i * 1.8) / Math.max(1, count - 1), stage >= 3 ? '#2f8f3a' : '#57b25e');
    }
    if (stage >= 3) {
      ctx.fillStyle = '#e8712a';
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(3, 8); ctx.lineTo(-3, 8);
      ctx.closePath(); ctx.fill();
    }
    if (stage === 4) {
      ctx.fillStyle = '#f08a3c';
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(4, 12); ctx.lineTo(-4, 12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c85a17';
      ctx.fillRect(-5, 3, 10, 2);
    }
  } else if (cropId === 'tomato') {
    ctx.strokeStyle = '#2f8f3a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, stage >= 3 ? -26 : -16); ctx.stroke();
    leaf(ctx, 0, -8, 12, -0.8, '#3da244');
    leaf(ctx, 0, -12, 12, 0.8, '#3da244');
    if (stage >= 2) { leaf(ctx, -6, -16, 13, -1.2, '#2f8f3a'); leaf(ctx, 6, -16, 13, 1.2, '#2f8f3a'); }
    if (stage >= 3) {
      ctx.fillStyle = '#7cb342';
      ellipse(ctx, -8, -18, 5, 5); ellipse(ctx, 7, -22, 5, 5); ellipse(ctx, 0, -12, 5, 5);
    }
    if (stage === 4) {
      ctx.fillStyle = '#d93b2b';
      ellipse(ctx, -8, -18, 6.5, 6.5); ellipse(ctx, 7, -22, 6.5, 6.5); ellipse(ctx, 0, -12, 6.5, 6.5);
      ctx.fillStyle = '#ff8a7a';
      ellipse(ctx, -10, -20, 2, 2); ellipse(ctx, 5, -24, 2, 2);
    }
  } else if (cropId === 'pumpkin') {
    if (stage === 1) { leaf(ctx, 0, -4, 10, -0.7, '#57b25e'); leaf(ctx, 0, -4, 10, 0.7, '#57b25e'); }
    else {
      ctx.strokeStyle = '#2f8f3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14, -8, -20, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -10, 20, -6); ctx.stroke();
      leaf(ctx, -12, -8, 14, -1.1, '#3da244');
      leaf(ctx, 12, -10, 14, 1.1, '#2f8f3a');
      leaf(ctx, 0, -14, 15, 0, '#57b25e');
    }
    if (stage === 3) { ctx.fillStyle = '#6d9e3f'; ellipse(ctx, 0, -4, 8, 7); }
    if (stage === 4) {
      ctx.fillStyle = '#f08c1e';
      ellipse(ctx, 0, -6, 17, 14);
      ctx.strokeStyle = '#c96a10'; ctx.lineWidth = 2;
      for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.ellipse(dx, -6, 4, 13, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
      ctx.fillStyle = '#2f8f3a'; ctx.fillRect(-2, -22, 4, 7);
    }
  } else if (cropId === 'sunflower') {
    const height = stage === 1 ? 10 : stage === 2 ? 22 : stage === 3 ? 32 : 38;
    ctx.strokeStyle = '#3da244'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -height); ctx.stroke();
    leaf(ctx, 0, -height * 0.45, 13, -0.9, '#2f8f3a');
    leaf(ctx, 0, -height * 0.6, 13, 0.9, '#2f8f3a');
    if (stage === 1) { leaf(ctx, 0, -8, 9, -0.6, '#57b25e'); leaf(ctx, 0, -8, 9, 0.6, '#57b25e'); }
    if (stage === 3) { ctx.fillStyle = '#7cb342'; ellipse(ctx, 0, -height - 3, 7, 8); }
    if (stage === 4) {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = '#f7c531';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 13, -height - 6 + Math.sin(a) * 13, 5, 8, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4423'; ellipse(ctx, 0, -height - 6, 11, 11);
      ctx.fillStyle = '#8a5a2e';
      ellipse(ctx, -4, -height - 9, 2, 2); ellipse(ctx, 4, -height - 4, 2, 2); ellipse(ctx, 3, -height - 10, 1.6, 1.6);
    }
  }
  ctx.restore();
}

function drawWeed(ctx, x, y) {
  ctx.strokeStyle = '#1e6b2a';
  ctx.lineWidth = 2.5;
  for (const [dx, h, lean] of [[-10, 16, -0.4], [-4, 22, -0.15], [2, 20, 0.1], [9, 15, 0.45]]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y); ctx.quadraticCurveTo(x + dx + lean * 10, y - h * 0.6, x + dx + lean * 16, y - h); ctx.stroke();
  }
  ctx.fillStyle = '#b06fc0';
  ellipse(ctx, x + 2, y - 20, 3.5, 3.5);
}

function drawPest(ctx, x, y, time) {
  const bob = Math.sin(time * 4) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#4a2c1a';
  ellipse(ctx, 0, 0, 9, 7);
  ctx.fillStyle = '#7a4a22';
  ellipse(ctx, 0, -1, 5, 4);
  ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    for (const dy of [-3, 0, 3]) {
      ctx.beginPath(); ctx.moveTo(side * 7, dy); ctx.lineTo(side * 13, dy + 3); ctx.stroke();
    }
  }
  ctx.fillStyle = '#fff';
  ellipse(ctx, -3, -6, 1.6, 1.6); ellipse(ctx, 3, -6, 1.6, 1.6);
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Spout with drips
  ctx.strokeStyle = '#2f6fb2'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-30, 6); ctx.stroke();
  ctx.fillStyle = '#7ec8f7';
  for (const [dx, dy, r] of [[-32, 12, 2.5], [-27, 18, 2], [-36, 18, 2]]) {
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
  }
  // Body
  ctx.fillStyle = '#3f8fd2';
  roundRect(ctx, -16, -16, 32, 26, 6); ctx.fill();
  ctx.fillStyle = '#2f6fb2';
  ctx.fillRect(-16, 4, 32, 6);
  // Handle
  ctx.strokeStyle = '#2f6fb2'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(18, -4, 10, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, 0, -8, 4, 3);
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f7c531';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9930a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c9930a';
  ctx.font = `bold ${Math.round(r * 1.1)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 1);
}

function drawBed(ctx, state, index, time) {
  const rect = bedRect(index);
  const bed = state.beds[index];
  const ready = isReady(bed);
  const cx = rect.x + rect.width / 2;
  const soilY = rect.y + rect.height - 26;

  // Ready crops glow so the player can spot them at a glance.
  if (ready) {
    const pulse = 0.5 + 0.3 * Math.sin(time * 4);
    ctx.save();
    ctx.strokeStyle = `rgba(247, 197, 49, ${pulse})`;
    ctx.lineWidth = 4;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.width + 4, rect.height + 4, 12);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = bed.watered ? '#5d3a1e' : '#7a4a26';
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
  ctx.fill();
  ctx.fillStyle = bed.watered ? '#4a2c14' : '#6b3f20';
  roundRect(ctx, rect.x + 6, rect.y + 6, rect.width - 12, rect.height - 12, 9);
  ctx.fill();
  // Furrows
  ctx.strokeStyle = bed.watered ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const fy = rect.y + (rect.height / 4) * i;
    ctx.beginPath(); ctx.moveTo(rect.x + 12, fy); ctx.lineTo(rect.x + rect.width - 12, fy); ctx.stroke();
  }
  if (bed.watered) {
    ctx.fillStyle = '#7ec8f7';
    ellipse(ctx, rect.x + 24, rect.y + rect.height - 12, 4, 3);
    ellipse(ctx, rect.x + rect.width - 26, rect.y + 16, 4, 3);
  }
  if (bed.crop !== null) {
    const stage = stageOf(bed.crop, bed.progress);
    drawPlant(ctx, bed.crop, stage, cx, soilY, 1.15, bed.pop);
    if (bed.pest) drawPest(ctx, cx + 34, soilY - 26, time);
    if (ready) {
      ctx.fillStyle = '#ffe27a';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('READY!', cx, rect.y + 18);
    }
  } else if (bed.weed) {
    drawWeed(ctx, cx, soilY);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', cx, soilY - 6);
  }
}

function drawCalendar(ctx, state) {
  const label = `${state.season.toUpperCase()}  ·  DAY ${Math.min(state.day, state.daysInSeason)} / ${state.daysInSeason}`;
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, 1264, 20);
  const cellW = 18, cellH = 12, gap = 1.6;
  const startX = 1264 - (14 * cellW + 13 * gap);
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 14; col += 1) {
      const day = row * 14 + col + 1;
      const x = startX + col * (cellW + gap);
      const y = 27 + row * (cellH + 3);
      if (day < state.day) ctx.fillStyle = '#57b25e';
      else if (day === state.day) ctx.fillStyle = '#f7c531';
      else ctx.fillStyle = 'rgba(255,255,255,0.25)';
      roundRect(ctx, x, y, cellW, cellH, 3);
      ctx.fill();
      if (day === state.day) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
        roundRect(ctx, x, y, cellW, cellH, 3); ctx.stroke();
      }
    }
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#1e4d24';
  ctx.fillRect(0, 0, VIEW_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#2f8f3a';
  ctx.fillRect(0, HUD_HEIGHT - 4, VIEW_WIDTH, 4);
  // Title sprout
  ctx.save();
  ctx.translate(24, 30);
  leaf(ctx, 0, 0, 16, -0.7, '#7ed491');
  leaf(ctx, 0, 0, 16, 0.7, '#57b25e');
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Sprout & Season', 44, 30);
  // Coins and score
  drawCoin(ctx, 300, 30, 13);
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(String(state.coins), 328, 31);
  ctx.fillStyle = '#cfe8d2';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Score ${scoreOf(state)}`, 380, 31);
  ctx.fillStyle = '#cfe8d2';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Harvests ${state.harvests}`, 500, 31);
  drawCalendar(ctx, state);
}

function drawSeedPouch(ctx, state) {
  ctx.fillStyle = '#f4ead2';
  roundRect(ctx, 0, HUD_HEIGHT, PANEL_WIDTH, VIEW_HEIGHT - HUD_HEIGHT, 0);
  ctx.fill();
  ctx.fillStyle = '#3a5a2e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('SEED POUCH', 12, 80);
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const card = seedCardRect(i);
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#fff8d6' : '#fff';
    roundRect(ctx, card.x, card.y, card.width, card.height, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f7c531' : '#d8cba6';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, card.x, card.y, card.width, card.height, 10);
    ctx.stroke();
    // Mini plant icon (mature stage)
    drawPlant(ctx, id, 3, card.x + 30, card.y + 54, 0.85, 0);
    ctx.fillStyle = '#2c3a24';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(crop.name, card.x + 58, card.y + 22);
    ctx.fillStyle = '#5a6b4a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`grows ${crop.days}d · sells ${saleValue(id)}c`, card.x + 58, card.y + 40);
    // Seed count badge, top right where it cannot touch the name.
    ctx.fillStyle = state.seeds[id] > 0 ? '#2f8f3a' : '#c0392b';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`× ${state.seeds[id]}`, card.x + card.width - 10, card.y + 24);
    ctx.textAlign = 'left';
    // Buy button
    const buy = buyButtonRect(i);
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#2f8f3a' : '#9aa592';
    roundRect(ctx, buy.x, buy.y, buy.width, buy.height, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+ Buy ${crop.seedPrice}c`, buy.x + buy.width / 2, buy.y + 14);
    ctx.textAlign = 'left';
    // Key hint (plus the Spring Star note, which lives here so it never
    // collides with the buy button).
    ctx.fillStyle = '#8a9a7a';
    ctx.font = '11px system-ui, sans-serif';
    const keyText = `key ${crop.key}`;
    ctx.fillText(keyText, card.x + 8, card.y + card.height - 8);
    if (id === STAR_CROP) {
      const keyWidth = ctx.measureText(keyText).width;
      ctx.fillStyle = '#d9930a';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(' · ★ Star 2×', card.x + 8 + keyWidth, card.y + card.height - 8);
    }
  }

  // Harvest basket
  const basketY = 86 + 4 * 88 + 8;
  ctx.fillStyle = '#3a5a2e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('HARVEST BASKET', 12, basketY);
  ctx.font = '14px system-ui, sans-serif';
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const y = basketY + 22 + i * 20;
    ctx.fillStyle = CROPS[id].colour;
    ellipse(ctx, 20, y - 5, 6, 6);
    ctx.fillStyle = '#2c3a24';
    ctx.fillText(`${CROPS[id].name}: ${state.harvested[id]}`, 32, y);
  }

  // Tools
  const toolsY = basketY + 22 + 4 * 20 + 14;
  ctx.fillStyle = '#3a5a2e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('TOOLS', 12, toolsY);
  const hand = toolButtonRect('hand');
  const can = toolButtonRect('can');
  for (const [rect, tool, label, hint] of [
    [hand, 'hand', 'Hand', 'plant · harvest'],
    [can, 'can', 'Watering Can', 'water (W)'],
  ]) {
    const selected = state.tool === tool;
    ctx.fillStyle = selected ? '#2f8f3a' : '#e8dfc2';
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#1e6b2a' : '#c9bb96';
    ctx.lineWidth = 2;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
    ctx.stroke();
    if (tool === 'can') drawWateringCan(ctx, rect.x + 22, rect.y + 18, 0.45);
    else {
      ctx.fillStyle = selected ? '#fff' : '#7a6a4a';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✋', rect.x + 22, rect.y + 24);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = selected ? '#fff' : '#3a5a2e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(label, rect.x + 44, rect.y + 15);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = selected ? '#d8f0d8' : '#7a8a6a';
    ctx.fillText(hint, rect.x + 44, rect.y + 29);
  }
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#1e4d24';
  ctx.fillRect(0, BOTTOM_BAR_Y, VIEW_WIDTH, VIEW_HEIGHT - BOTTOM_BAR_Y);
  ctx.fillStyle = '#fff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(state.message, 224, BOTTOM_BAR_Y + 22);
  // Day progress
  const barX = 224, barY = BOTTOM_BAR_Y + 44, barW = 700, barH = 10;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, barY, barW, barH, 5); ctx.fill();
  ctx.fillStyle = '#f7c531';
  roundRect(ctx, barX, barY, barW * Math.min(1, state.dayTime / state.dayLength), barH, 5); ctx.fill();
  ctx.fillStyle = '#cfe8d2';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('daylight', barX + barW + 10, barY + 5);
  // Next day button
  const btn = nextDayButtonRect();
  ctx.fillStyle = '#f7c531';
  roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 10); ctx.fill();
  ctx.fillStyle = '#3a2c00';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Next Day ▶', btn.x + btn.width / 2, btn.y + 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe8d2';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('P pause · M sound', 940, BOTTOM_BAR_Y + 22);
}

function drawGardenBackdrop(ctx, state, time) {
  // Grass
  const grad = ctx.createLinearGradient(0, HUD_HEIGHT, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#8fce6e');
  grad.addColorStop(1, '#5da244');
  ctx.fillStyle = grad;
  ctx.fillRect(PANEL_WIDTH, HUD_HEIGHT, VIEW_WIDTH - PANEL_WIDTH, VIEW_HEIGHT - HUD_HEIGHT);
  // Fence along the top of the garden
  ctx.fillStyle = '#a9804f';
  ctx.fillRect(GARDEN.x - 8, GARDEN.y - 16, GARDEN.width + 16, 8);
  for (let x = GARDEN.x; x < GARDEN.x + GARDEN.width; x += 52) {
    ctx.fillRect(x, GARDEN.y - 22, 8, 22);
  }
  // Sun
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1210, 108, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, 300, 96, 26, 10);
  ellipse(ctx, 330, 92, 20, 9);
  ellipse(ctx, 900, 92, 24, 9);
  // Grass tufts
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i += 1) {
    const gx = GARDEN.x + ((i * 173) % GARDEN.width);
    const gy = GARDEN.y + GARDEN.height - ((i * 97) % 40);
    ctx.fillRect(gx, gy, 3, 8);
  }
  for (let i = 0; i < state.beds.length; i += 1) drawBed(ctx, state, i, time);
}

function drawCursorCan(ctx, state) {
  if (state.tool !== 'can' || !state.cursor.inside) return;
  const { x, y } = state.cursor;
  if (x < GARDEN.x - 20 || x > GARDEN.x + GARDEN.width + 20 || y < GARDEN.y - 20 || y > GARDEN.y + GARDEN.height + 20) return;
  drawWateringCan(ctx, x, y - 10, 0.9);
  ctx.fillStyle = '#7ec8f7';
  for (const [dx, dy] of [[-28, 16], [-22, 24], [-34, 24]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const panelW = 640, panelH = 380;
  const px = (VIEW_WIDTH - panelW) / 2, py = (VIEW_HEIGHT - panelH) / 2;
  ctx.fillStyle = '#fbf6e3';
  roundRect(ctx, px, py, panelW, panelH, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  roundRect(ctx, px, py, panelW, panelH, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2c4a2e';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(title, VIEW_WIDTH / 2, py + 78);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#4a5a40';
  let y = py + 122;
  for (const line of lines) {
    ctx.fillText(line, VIEW_WIDTH / 2, y);
    y += 30;
  }
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state, best) {
  drawOverlay(ctx, 'Sprout & Season', [
    'A tiny garden, one spring, 28 days.',
    'Plant seeds, water them, pull weeds, shoo pests,',
    'and harvest before the season ends.',
    '',
    '1–4 pick a seed · click a bed to plant · W watering can',
    'Space ends the day · P pause · B buy a seed',
    '',
    'Press Enter or click to start',
  ], '#2f8f3a');
  if (best > 0) {
    ctx.fillStyle = '#8a6d1a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Best score: ${best}`, VIEW_WIDTH / 2, (VIEW_HEIGHT - 380) / 2 + 380 - 24);
    ctx.textAlign = 'left';
  }
}

function drawEnd(ctx, state, best) {
  const lines = [
    `The spring season is over — Day 28 is done.`,
    ``,
    `Harvests: ${state.harvests}   ·   Coins earned: ${state.earned}`,
    `Weeds pulled: ${state.weedsPulled}   ·   Pests shooed: ${state.pestsShooed}`,
    ``,
    `FINAL SCORE: ${scoreOf(state)}${scoreOf(state) >= best ? '  — a new best!' : `   (best ${best})`}`,
    ``,
    'Press Enter or click to play another season',
  ];
  drawOverlay(ctx, 'Season Complete!', lines, '#f7c531');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Paused', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 10);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P or click to keep gardening', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 30);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  return {
    draw(state, screen, best, time) {
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      drawGardenBackdrop(ctx, state, time);
      drawSeedPouch(ctx, state);
      drawHud(ctx, state);
      drawBottomBar(ctx, state);
      if (screen === SCREEN_PLAY) drawCursorCan(ctx, state);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
      else if (screen === SCREEN_END) drawEnd(ctx, state, best);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    },
  };
}
