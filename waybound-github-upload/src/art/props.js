// Animated world props drawn each frame in screen space (already camera-offset).
import { paint, shade, mix } from '../render/pixel.js';

// Energy field inside a blast-door arch (town Cinder Gate and dungeon descend gates).
export function drawGate(ctx, x, y, t, open = true, accent = '#6fd8ff') {
  paint.use(ctx);
  const col = open ? accent : '#4a5060';
  for (let i = 0; i < 26; i++) {
    const a = t * (1.2 + (i % 3) * 0.4) + i * 0.9;
    const r = 3 + ((i * 7) % 11);
    ctx.globalAlpha = open ? 0.75 : 0.25;
    paint.px(x + Math.cos(a) * r * 1.1, y - 14 + Math.sin(a) * r * 0.9, i % 4 === 0 ? '#ffffff' : col);
  }
  ctx.globalAlpha = 1;
  if (open) {
    paint.glow(x, y - 14, 30, accent, 0.55 + 0.1 * Math.sin(t * 3));
    paint.glow(x, y - 14, 12, '#ffffff', 0.25);
  }
}

export function drawGateArch(ctx, x, y, accent = '#6fd8ff', stone = '#5a5560') {
  paint.use(ctx);
  const d = shade(stone, -0.35), l = shade(stone, 0.25);
  for (const sx of [-22, 16]) {
    paint.rect(x + sx, y - 34, 6, 34, stone);
    paint.rect(x + sx, y - 34, 1, 34, l);
    paint.rect(x + sx + 5, y - 34, 1, 34, d);
    paint.rect(x + sx - 1, y - 3, 8, 3, d);
    paint.px(x + sx + 2, y - 26, accent);
    paint.px(x + sx + 2, y - 18, accent);
  }
  paint.rect(x - 24, y - 40, 48, 7, stone);
  paint.rect(x - 24, y - 40, 48, 1, l);
  paint.rect(x - 24, y - 34, 48, 1, d);
  paint.rect(x - 4, y - 39, 8, 5, d);
  paint.rect(x - 2, y - 38, 4, 3, accent);
  paint.ell(x, y, 16, 3, d);
  paint.ell(x, y - 1, 14, 2, mix(d, accent, 0.25));
}

export function drawChest(ctx, x, y, open, t, rich = false) {
  paint.use(ctx);
  paint.shadow(x, y, 8, 2.5);
  const body = rich ? '#7a6a3a' : '#4a4e58', top = rich ? '#b89a4a' : '#7a808c';
  paint.rect(x - 7, y - 8, 14, 8, body);
  paint.rect(x - 7, y - 8, 14, 1, shade(body, 0.25));
  paint.rect(x - 7, y - 1, 14, 1, shade(body, -0.4));
  paint.rect(x - 5, y - 6, 2, 4, shade(body, -0.25));
  paint.rect(x + 3, y - 6, 2, 4, shade(body, -0.25));
  if (open) {
    paint.rect(x - 7, y - 13, 14, 3, top);
    paint.rect(x - 6, y - 9, 12, 1, '#141418');
  } else {
    paint.rect(x - 7, y - 11, 14, 4, top);
    paint.rect(x - 7, y - 11, 14, 1, shade(top, 0.3));
    const blink = Math.sin(t * 4) > 0;
    paint.rect(x - 1, y - 8, 2, 2, blink ? '#ffb84a' : '#a86a2a');
    paint.glow(x, y - 7, 6, '#ffb84a', blink ? 0.5 : 0.2);
  }
}

export function drawShrine(ctx, x, y, used, t) {
  paint.use(ctx);
  const color = '#4fe0c0';
  paint.shadow(x, y, 7, 2);
  paint.rect(x - 5, y - 3, 10, 3, '#3a3e48');
  paint.rect(x - 4, y - 19, 8, 16, used ? '#1a2228' : '#1e3a3a');
  paint.rect(x - 5, y - 21, 10, 2, '#5a5e68');
  if (!used) {
    const lvl = 12 + Math.round(Math.sin(t * 2));
    paint.rect(x - 3, y - 3 - lvl, 6, lvl, color);
    paint.rect(x - 2, y - 3 - lvl, 1, lvl, shade(color, 0.5));
    for (let i = 0; i < 3; i++) paint.px(x - 1 + i, y - 5 - ((t * 10 + i * 4) % 12), '#e8fff8');
    paint.glow(x, y - 10, 18, color, 0.45);
  }
}

export function drawUrn(ctx, x, y, kind, t) {
  paint.use(ctx);
  const col = ['#ff8a4a', '#8fe0ff', '#c8a0ff'][kind] || '#ff8a4a';
  paint.shadow(x, y, 5, 1.5);
  paint.rect(x - 4, y - 10, 8, 10, '#4a4e58');
  paint.rect(x - 3, y - 9, 6, 7, shade(col, -0.3));
  paint.rect(x - 3, y - 7, 6, 2, col);
  paint.rect(x - 4, y - 11, 8, 1, '#7a808c');
  paint.glow(x, y - 6, 8, col, 0.3 + 0.1 * Math.sin(t * 3));
}

export function drawCampfire(ctx, x, y, t) {
  paint.use(ctx);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    paint.rect(x + Math.cos(a) * 9 - 1, y + Math.sin(a) * 4 - 1, 3, 2, i % 2 ? '#6a625a' : '#7a7068');
  }
  paint.rect(x - 5, y - 1, 10, 2, '#4a2e1c');
  paint.line(x - 5, y + 1, x + 5, y - 2, '#5a3a22', 2);
  for (let i = 0; i < 7; i++) {
    const ph = (t * 1.8 + i * 0.37) % 1;
    const fx = x + Math.sin(i * 2.1 + t * 5) * (3 - ph * 2);
    ctx.globalAlpha = 1 - ph * 0.8;
    paint.rect(fx - 1, y - 2 - ph * 11, 2 + (ph < 0.4 ? 1 : 0), 2, ph < 0.3 ? '#fff2a0' : ph < 0.6 ? '#ffa040' : '#d8481e');
  }
  ctx.globalAlpha = 1;
}

export function drawVaporator(ctx, x, y, t) {
  paint.use(ctx);
  paint.shadow(x, y, 10, 3);
  paint.rect(x - 8, y - 4, 16, 4, '#8a8478');
  paint.rect(x - 3, y - 30, 6, 26, '#b8b2a4');
  paint.rect(x - 3, y - 30, 1, 26, '#d8d2c4');
  paint.rect(x + 2, y - 30, 1, 26, '#8a8478');
  for (const yy of [-24, -16, -9]) paint.rect(x - 6, y + yy, 12, 2, '#9a9488');
  paint.rect(x - 1, y - 36, 2, 6, '#7a7468');
  paint.px(x, y - 37, Math.sin(t * 3) > 0 ? '#ff5a4a' : '#6a2a2a');
}

export function drawBeacon(ctx, x, y, t) {
  paint.use(ctx);
  paint.shadow(x, y, 8, 2);
  paint.rect(x - 4, y - 22, 8, 22, '#4a4e58');
  paint.rect(x - 4, y - 22, 1, 22, '#7a808c');
  paint.rect(x - 2, y - 18, 4, 10, '#1a2a3a');
  for (let i = 0; i < 4; i++) paint.px(x - 1 + Math.round(Math.cos(t * 2 + i)), y - 16 + i * 2, '#7fc8ff');
  paint.rect(x - 2, y - 26, 4, 4, '#8fd3ff');
  paint.glow(x, y - 24, 16, '#7fc8ff', 0.45 + 0.15 * Math.sin(t * 2));
}

export function drawStash(ctx, x, y) {
  paint.use(ctx);
  paint.shadow(x, y, 12, 3);
  const crate = (cx, cy, w, h, c) => {
    paint.rect(cx, cy, w, h, c);
    paint.rect(cx, cy, w, 1, shade(c, 0.25));
    paint.rect(cx, cy + h - 1, w, 1, shade(c, -0.35));
    paint.line(cx, cy, cx + w - 1, cy + h - 1, shade(c, -0.2));
  };
  crate(x - 11, y - 9, 10, 9, '#7a5a3a');
  crate(x, y - 10, 11, 10, '#6a6e78');
  crate(x - 6, y - 18, 10, 8, '#8a6a42');
  paint.rect(x + 3, y - 7, 4, 2, '#e9bd70');
}

export function drawDummy(ctx, x, y, lean = 0) {
  paint.use(ctx);
  paint.shadow(x, y, 7, 2);
  paint.rect(x - 1, y - 8, 2, 8, '#5a4a3a');
  const lx = Math.round(lean * 3);
  paint.rect(x - 5 + lx, y - 20, 10, 12, '#9a8a6a');
  paint.rect(x - 5 + lx, y - 20, 10, 1, '#c8b88a');
  paint.rect(x - 3 + lx, y - 26, 6, 6, '#b8a880');
  paint.px(x - 2 + lx, y - 24, '#ff4a3a');
  paint.px(x + 1 + lx, y - 24, '#ff4a3a');
}

export function drawPickup(ctx, x, y, kind, t, color) {
  paint.use(ctx);
  const bob = Math.round(Math.sin(t * 4 + x));
  if (kind === 'gold') {
    paint.shadow(x, y, 3, 1);
    paint.rect(x - 2, y - 4 + bob, 4, 3, '#ffd76a');
    paint.rect(x - 2, y - 4 + bob, 4, 1, '#fff0b0');
  } else if (kind === 'potion') {
    paint.shadow(x, y, 3, 1);
    paint.rect(x - 2, y - 7 + bob, 4, 6, '#4fe0c0');
    paint.rect(x - 1, y - 8 + bob, 2, 1, '#c8ccd4');
    paint.glow(x, y - 4, 6, '#4fe0c0', 0.3);
  } else if (kind === 'shard') {
    paint.shadow(x, y, 3, 1);
    paint.rect(x - 1, y - 7 + bob, 3, 5, '#c8d0dc');
    paint.px(x, y - 7 + bob, '#ffffff');
  } else if (kind === 'reagent') {
    paint.shadow(x, y, 3, 1);
    paint.rect(x - 2, y - 5 + bob, 4, 4, color || '#d2475a');
    paint.px(x, y - 6 + bob, '#4a7a3a');
  } else if (kind === 'item') {
    paint.shadow(x, y, 5, 1.5);
    paint.glow(x, y - 4, 10, color, 0.5);
    if (color !== '#ded5c5') {
      ctx.globalAlpha = 0.35;
      paint.rect(x - 1, y - 30, 2, 26, color);
      ctx.globalAlpha = 1;
    }
    paint.rect(x - 3, y - 6 + bob, 6, 4, shade(color, -0.4));
    paint.rect(x - 3, y - 6 + bob, 6, 1, color);
  }
}
