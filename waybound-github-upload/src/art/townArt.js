// Pre-rendered static backdrop for Ruun's Rest: dirt-and-grass ground, cobbled plaza,
// river with bridge and pier, cliffs, fenced yard, painted houses, trees and town dressing.
import { makeCanvas, Painter, mix, shade } from '../render/pixel.js';
import { hash, noise } from '../core/math.js';
import { TOWN_GRID, TOWN_TARGETS, townBlocked, inYard, RIVER, BRIDGE } from '../data/town.js';

const P = new Painter();
export const TOWN_BOUNDS = { x: TOWN_GRID.ox, y: TOWN_GRID.oy, w: TOWN_GRID.w * TOWN_GRID.sx, h: TOWN_GRID.h * TOWN_GRID.sy };

export function riverBand(x) {
  const wob = Math.sin(x * 0.03) * 6 + Math.sin(x * 0.011 + 1) * 8;
  return [RIVER.y0 + wob, RIVER.y1 + wob];
}
export function inRiver(x, y) {
  const [a, b] = riverBand(x);
  return y > a && y < b && x > -271 && x < 275 && !(x > BRIDGE.x0 && x < BRIDGE.x1);
}
export const onPier = (x, y) => x > -62 && x < -38 && y > 96 && y < 150;

const toU = (c) => {
  const n = parseInt(c.slice(1), 16);
  return 0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
};

// Worn footpaths linking the plaza to every shop, the gate, the bridge and the yard.
const PATHS = [
  [10, -58, 53, -56, 10],
  [-58, -30, -138, -12, 9],
  [66, -22, 148, 12, 9],
  [-66, 50, -132, 68, 9],
  [70, 44, 114, 56, 7],
  [-30, 78, -50, 98, 8],
  [58, 98, 112, 112, 9],
  [112, 172, 60, 214, 8],
  [60, 214, -90, 262, 8],
  [112, 176, 166, 252, 8],
  [-88, 0, -226, 0, 8],
  [-88, 12, -286, 18, 8],
];
function pathDist(x, y) {
  let best = 1e9;
  for (const [x0, y0, x1, y1, hw] of PATHS) {
    const dx = x1 - x0, dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t)) - hw;
    if (d < best) best = d;
  }
  return best;
}
const onPlaza = (x, y, pad = 0) => Math.hypot(x / 1.35, y - 20) < 92 + pad;
function riverPad(x, y, pad) {
  if (x <= -271 || x >= 275) return false;
  if (x > BRIDGE.x0 && x < BRIDGE.x1) return false;
  const [a, b] = riverBand(x);
  return y > a - pad && y < b + pad;
}
function blockedPad(x, y, pad) {
  return townBlocked(x - pad, y - pad) || townBlocked(x + pad, y - pad) || townBlocked(x - pad, y + pad) || townBlocked(x + pad, y + pad);
}
const nearTarget = (x, y, pad) => TOWN_TARGETS.some((t) => Math.hypot(t.x - x, t.y - y) < pad);
function free(x, y, pad = 0) {
  if (x < -268 + pad || x > 270 - pad || y < -116 + pad || y > 298 - pad) return false;
  if (inYard(x, y)) return false;
  if (riverPad(x, y, 6 + pad)) return false;
  if (onPlaza(x, y, 6 + pad)) return false;
  if (pathDist(x, y) < 6 + pad) return false;
  if (blockedPad(x, y, pad)) return false;
  if (nearTarget(x, y, 22 + pad)) return false;
  if (Math.hypot(x + 54, y - 12) < 24 + pad) return false;
  if (Math.hypot(x + 16, y - 211) < 18 + pad) return false;
  return true;
}

// Footprints of the five buildings, shared by the painter and the decor scatter.
const HOUSES = [
  { kind: 'forge', cx: -157, by: -47, w: 136, h: 72 },
  { kind: 'clinic', cx: 178, by: -15, w: 134, h: 95 },
  { kind: 'stall', cx: -186, by: 63, w: 74, h: 34 },
  { kind: 'cantina', cx: -152, by: 251, w: 126, h: 34 },
  { kind: 'workshop', cx: 192, by: 241, w: 124, h: 52 },
];

export function buildTownBackdrop() {
  TOWN_WINDOWS.length = 0;
  const { x: ox, y: oy, w, h } = TOWN_BOUNDS;
  const g = makeCanvas(w, h);
  P.use(g);
  const img = g.createImageData(w, h);
  const d = new Uint32Array(img.data.buffer);
  const dirt = ['#54402e', '#5f4a34', '#6a523a', '#755c40', '#806648'].map(toU);
  const grass = ['#32502a', '#3e6030', '#4a7036', '#58803e'].map(toU);
  const plaza = ['#46413c', '#534d46', '#605950', '#6e665c'].map(toU);
  const water = ['#183648', '#1f4256', '#274f64', '#346478'].map(toU);
  const cliff = ['#33282b', '#3f3235', '#4b3c3f'].map(toU);
  const yard = ['#52432f', '#5d4c38', '#685640'].map(toU);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const x = px + ox, y = py + oy;
      const n = noise(x / 22, y / 22, 2) * 0.55 + noise(x / 6, y / 6, 5) * 0.45;
      const grain = hash(x, y, 11);
      let c;
      if (x < -271 || x > 274 || y < -119 || y > 301) {
        c = inYard(x, y) ? yard[Math.min(2, Math.floor(n * 3))] : cliff[Math.min(2, Math.floor((n + grain * 0.25) * 3))];
      } else if (inRiver(x, y)) {
        const [a, b] = riverBand(x);
        c = water[Math.min(y - a, b - y) < 3 ? 3 : Math.min(2, Math.floor(n * 3))];
      } else if (onPlaza(x, y)) {
        const fx = (x + 1000) % 11, fy = (y + 1000 + (Math.floor((x + 1000) / 11) % 2) * 5) % 9;
        c = fx === 0 || fy === 0 ? plaza[0] : plaza[1 + Math.min(2, Math.floor((n * 0.45 + grain * 0.55) * 3))];
      } else {
        const pd = pathDist(x, y);
        const gp = noise(x / 30, y / 26, 21);
        if (pd < 2) c = dirt[Math.min(4, 1 + Math.floor((n * 0.4 + grain * 0.6) * 4))];
        else if (pd < 9 && gp < 0.6) c = dirt[Math.min(4, Math.floor((n * 0.5 + grain * 0.5) * 5))];
        else if (gp > 0.52) c = grass[Math.min(3, Math.floor((n * 0.45 + grain * 0.55) * 4))];
        else c = dirt[Math.min(4, Math.floor((n * 0.55 + grain * 0.45) * 5))];
      }
      d[py * w + px] = c;
    }
  g.putImageData(img, 0, 0);
  const L = (x) => x - ox, T = (y) => y - oy;
  // scattered pebbles, grass blades and twigs give the soil its pixel grain
  for (let i = 0; i < 2600; i++) {
    const x = -268 + hash(i, 1, 55) * 540, y = -116 + hash(i, 2, 55) * 414;
    if (inRiver(x, y) || onPlaza(x, y, 1)) continue;
    const kind = i % 4;
    const col = kind === 0 ? '#8a7658' : kind === 1 ? '#3e5c30' : kind === 2 ? '#2a2018' : '#5e8a40';
    P.px(L(x), T(y), col);
    if (kind === 1) { P.px(L(x) + 1, T(y) - 1, '#5a8a44'); P.px(L(x) - 1, T(y) - 1, '#4a7a3c'); }
  }
  paintPaths(L, T);
  paintRiver(L, T);
  paintCliffs(L, T);
  paintWilds(L, T);
  paintYard(L, T);

  // Decor list sorted by base y so southern items overlap northern ones.
  const items = [];
  for (const hs of HOUSES) items.push([hs.by, () => (hs.kind === 'stall' ? stall(L, T, hs) : house(L, T, hs))]);
  scatterDecor(items, L, T);
  items.sort((a, b) => a[0] - b[0]);
  for (const [, draw] of items) draw();
  paintYardFence(L, T);
  return g.canvas;
}

function paintPaths(L, T) {
  for (let i = 0; i < 900; i++) {
    const x = -268 + hash(i, 1, 61) * 540, y = -116 + hash(i, 2, 61) * 414;
    const pd = pathDist(x, y);
    if (pd > 2 || pd < -9) continue;
    if (onPlaza(x, y, 2)) continue;
    P.px(L(x), T(y), i % 3 === 0 ? '#9a8262' : i % 3 === 1 ? '#4a3a2a' : '#6e5a40');
    if (i % 5 === 0) P.px(L(x) + 1, T(y) + 1, '#a89070');
  }
}

function paintRiver(L, T) {
  for (let x = -271; x < 275; x++) {
    const [a, b] = riverBand(x);
    if (x > BRIDGE.x0 && x < BRIDGE.x1) continue;
    P.px(L(x), T(a) - 2, '#5a7a52');
    P.px(L(x), T(a) - 1, '#3a2e26');
    P.px(L(x), T(a), '#2a4a58');
    P.px(L(x), T(b) - 1, '#4a7a88');
    P.px(L(x), T(b), '#2e2620');
    P.px(L(x), T(b) + 1, '#8a7a5a');
  }
  // ripple highlights
  for (let i = 0; i < 420; i++) {
    const x = -268 + hash(i, 1, 71) * 540;
    const [a, b] = riverBand(x);
    const y = a + 4 + hash(i, 2, 71) * Math.max(1, b - a - 8);
    if (x > BRIDGE.x0 - 2 && x < BRIDGE.x1 + 2) continue;
    const len = 2 + Math.floor(hash(i, 3, 71) * 4);
    P.hline(L(x), L(x + len), T(y), i % 4 === 0 ? '#7fb0c4' : i % 4 === 1 ? '#4e86a0' : '#3a7088');
  }
  // reeds and stones along the banks
  for (let i = 0; i < 64; i++) {
    const x = -260 + hash(i, 1, 73) * 530;
    if (x > BRIDGE.x0 - 8 && x < BRIDGE.x1 + 8) continue;
    const [a, b] = riverBand(x);
    const y = i % 2 === 0 ? a - 2 : b + 2;
    if (i % 3 === 0) {
      P.rect(L(x), T(y) - 5, 1, 5, '#3e6a34'); P.rect(L(x) + 2, T(y) - 4, 1, 4, '#568a44'); P.px(L(x) + 1, T(y) - 6, '#c8a05a');
    } else {
      P.ell(L(x), T(y), 2, 1, '#7a7670'); P.px(L(x) - 1, T(y) - 1, '#a8a49c');
    }
  }
  // bridge deck, rails and posts
  const [ba] = riverBand(BRIDGE.x0), [, bb] = riverBand(BRIDGE.x1);
  for (let y = ba - 5; y < bb + 5; y += 4) {
    P.rect(L(BRIDGE.x0 + 1), T(y), BRIDGE.x1 - BRIDGE.x0 - 2, 3, '#8a6a46');
    P.rect(L(BRIDGE.x0 + 1), T(y), BRIDGE.x1 - BRIDGE.x0 - 2, 1, '#b08a5c');
    P.rect(L(BRIDGE.x0 + 1), T(y) + 3, BRIDGE.x1 - BRIDGE.x0 - 2, 1, '#3e2c1e');
    for (let x = BRIDGE.x0 + 6; x < BRIDGE.x1 - 4; x += 12) P.px(L(x), T(y) + 1, '#5a4228');
  }
  for (const x of [BRIDGE.x0, BRIDGE.x1 - 2]) {
    P.rect(L(x), T(ba - 7), 3, bb - ba + 14, '#6a4a2a');
    P.rect(L(x), T(ba - 7), 1, bb - ba + 14, '#a07a4a');
    P.rect(L(x), T(ba - 7), 3, 3, '#c89a58');
    for (let y = ba - 5; y < bb + 8; y += 12) P.rect(L(x), T(y), 3, 3, '#8a6238');
  }
  // pier planks and posts
  for (let y = 100; y < 150; y += 4) {
    P.rect(L(-62), T(y), 24, 3, '#94724a');
    P.rect(L(-62), T(y), 24, 1, '#b89060');
    P.rect(L(-62), T(y) + 3, 24, 1, '#46311f');
  }
  for (const x of [-63, -40]) {
    P.rect(L(x), T(100), 2, 52, '#5a3e26');
    P.rect(L(x), T(100), 1, 52, '#8a6238');
  }
  for (let y = 104; y < 152; y += 12) { P.rect(L(-64), T(y), 3, 3, '#7a5a36'); P.rect(L(-41), T(y), 3, 3, '#7a5a36'); }
  P.rect(L(-62), T(96), 24, 4, '#7a5a3a'); P.rect(L(-62), T(96), 24, 1, '#b08a5c');
}

function paintCliffs(L, T) {
  for (let x = -271; x < 275; x++) {
    const hgt = 14 + Math.round(noise(x / 9, 0, 8) * 9);
    for (let k = 0; k < hgt; k++) {
      const c = k < 2 ? '#6e5a50' : k < 5 ? '#5a4840' : mix('#4a3a36', '#2a2026', k / hgt);
      P.px(L(x), T(-119 - k), c);
    }
    P.px(L(x), T(-119), '#7a6658');
    P.px(L(x), T(-119 - hgt - 1), '#3e5e30');
    P.px(L(x), T(-119 - hgt - 2), '#4a6e38');
  }
  for (let i = 0; i < 700; i++) {
    const x = i % 2 ? -271 - hash(i, 1, 83) * 240 : 274 + hash(i, 1, 83) * 30;
    const y = -119 + hash(i, 2, 83) * 420;
    P.px(L(x), T(y), i % 3 === 0 ? '#5a4844' : i % 3 === 1 ? '#3a2e32' : '#4a3a3a');
  }
}

// Dense woods and scrub filling everything outside the playable town rectangle.
function paintWilds(L, T) {
  for (let y = -176; y < 328; y += 2) {
    for (let x = -520; x < 304; x += 2) {
      const out = x < -271 || x > 274 || y > 301 || y < -146;
      if (!out || inYard(x, y)) continue;
      const n = noise(x / 10, y / 10, 41);
      P.rect(L(x), T(y), 2, 2, mix('#182a1c', '#283e26', n));
    }
  }
  const cols = [
    ['#16301f', '#22482c', '#2e5c36', '#3e7442'],
    ['#2a1c14', '#4a2c1a', '#6a3e22', '#8a5228'],
    ['#3a3014', '#5a4a1e', '#7a6628', '#9a8436'],
    ['#12281f', '#1c3c2c', '#285438', '#366e46'],
  ];
  let k = 0;
  for (let i = 0; i < 460; i++) {
    const x = -516 + hash(i, 1, 171) * 816, y = -172 + hash(i, 2, 171) * 496;
    const out = x < -274 || x > 277 || y > 304 || y < -148;
    if (!out || inYard(x, y)) continue;
    const r = 7 + hash(i, 3, 171) * 7;
    const pal = cols[k++ % cols.length];
    const cx = L(x), cy = T(y);
    P.ell(cx, cy, r, r * 0.82, pal[0]);
    P.ell(cx - r * 0.14, cy - r * 0.18, r * 0.78, r * 0.62, pal[1]);
    P.ell(cx - r * 0.3, cy - r * 0.32, r * 0.46, r * 0.36, pal[2]);
    P.ell(cx - r * 0.4, cy - r * 0.42, r * 0.22, r * 0.18, pal[3]);
  }
}

function paintYard(L, T) {
  P.ring(L(-380), T(18), 34, 20, '#7a6248');
  P.ring(L(-380), T(18), 30, 17, '#6a5440');
  for (let i = 0; i < 90; i++) {
    const x = -486 + hash(i, 1, 91) * 212, y = -46 + hash(i, 2, 91) * 128;
    if (!inYard(x, y)) continue;
    P.px(L(x), T(y), i % 3 ? '#8a7450' : '#a89060');
    if (i % 4 === 0) P.px(L(x) + 1, T(y), '#c8b078');
  }
  // weapon rack
  P.rect(L(-462), T(-20), 30, 3, '#5a3e26'); P.rect(L(-462), T(-20), 30, 1, '#8a6238');
  for (const x of [-460, -434]) P.rect(L(x), T(-20), 2, 20, '#4a3220');
  for (let i = 0; i < 5; i++) { P.rect(L(-456 + i * 5), T(-34), 1, 15, '#b9bec8'); P.rect(L(-456 + i * 5), T(-20), 2, 3, '#5a4632'); }
}

function paintYardFence(L, T) {
  for (let x = -490; x < -270; x += 6) {
    const top = x < -312 ? -48 : -8, bot = x < -312 ? 83 : 49;
    P.rect(L(x), T(top) - 6, 2, 6, '#5a3e26');
    P.rect(L(x), T(bot), 2, 6, '#5a3e26');
    P.px(L(x), T(top) - 7, '#8a6238');
  }
  for (let x = -490; x < -312; x += 6) { P.rect(L(x), T(-44), 6, 2, '#6a4a2c'); P.rect(L(x), T(80), 6, 2, '#6a4a2c'); }
  for (let x = -312; x < -270; x += 6) { P.rect(L(x), T(-4), 6, 2, '#6a4a2c'); P.rect(L(x), T(46), 6, 2, '#6a4a2c'); }
}

const PALETTES = {
  forge: { roof: '#8a3a24', roofHi: '#c25c34', roofLo: '#4e1c12', wall: '#a08464', timber: '#3e2c22', stone: '#5e5650' },
  clinic: { roof: '#2e6e60', roofHi: '#4c9a86', roofLo: '#173e36', wall: '#cdbfa0', timber: '#4a3a2a', stone: '#6c655c' },
  cantina: { roof: '#8a5a24', roofHi: '#c08838', roofLo: '#4e2e12', wall: '#a8865c', timber: '#3e2c1e', stone: '#5e5650' },
  workshop: { roof: '#46586a', roofHi: '#6e88a0', roofLo: '#243240', wall: '#948a7a', timber: '#3a3028', stone: '#5a5650' },
};

// Lit windows, collected while the backdrop is painted, so the town can glow them at dusk.
export const TOWN_WINDOWS = [];

// Painted house: fieldstone plinth, textured plaster with timber posts and braces, shuttered
// glowing windows, an arched plank door with a lantern, a hipped shingle roof and trade dressing.
function house(L, T, hs) {
  const c = PALETTES[hs.kind] || PALETTES.forge;
  const cx = L(hs.cx), by = T(hs.by), w = hs.w, h = hs.h;
  const x = Math.round(cx - w / 2), top = Math.round(by - h);
  const roofH = Math.round(h * 0.44), wallTop = top + roofH;
  const wallH = by - 6 - wallTop;
  const g = P.ctx;
  const seed = hs.cx * 7 + hs.by;
  g.globalAlpha = 0.45; P.ell(cx, by + 2, w * 0.6, 8, '#140e16'); g.globalAlpha = 1;

  // plaster with grain, darker towards the ground, a few bare-brick patches
  for (let yy = wallTop; yy < by - 6; yy++)
    for (let xx = x; xx < x + w; xx++) {
      const n = hash(xx, yy, seed) * 0.6 + noise(xx / 7, yy / 5, seed) * 0.4;
      const k = (yy - wallTop) / wallH;
      P.px(xx, yy, shade(c.wall, (n - 0.5) * 0.16 - k * 0.12));
    }
  for (let i = 0; i < 2; i++) {
    const px0 = x + 10 + Math.floor(hash(i, seed, 3) * (w - 30)), py0 = wallTop + 10 + Math.floor(hash(i, seed, 4) * Math.max(1, wallH - 22));
    for (let r = 0; r < 3; r++)
      for (let b = 0; b < 3 - (r & 1); b++) {
        const bx = px0 + b * 5 + (r & 1 ? 2 : 0), byy = py0 + r * 3;
        P.rect(bx, byy, 4, 2, '#8a4a34'); P.px(bx, byy, '#a8604a');
      }
  }
  // timber posts, rail and diagonal braces
  const posts = [x, x + Math.round(w * 0.33), x + Math.round(w * 0.67), x + w - 5];
  const rail = wallTop + Math.round(wallH * 0.5);
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i] + 5, b = posts[i + 1];
    P.line(a, rail, a + Math.min(10, (b - a) >> 2), wallTop + 5, c.timber, 2);
    P.line(b - 1, rail, b - 1 - Math.min(10, (b - a) >> 2), wallTop + 5, c.timber, 2);
  }
  P.rect(x, rail, w, 3, c.timber); P.rect(x, rail, w, 1, shade(c.timber, 0.25));
  for (const px of posts) {
    P.rect(px, wallTop, 5, wallH, c.timber);
    P.rect(px, wallTop, 1, wallH, shade(c.timber, 0.28));
    P.rect(px + 4, wallTop, 1, wallH, shade(c.timber, -0.3));
    for (let yy = wallTop + 8; yy < by - 8; yy += 11) P.px(px + 2, yy, shade(c.timber, -0.45)); // pegs
  }
  P.rect(x, wallTop, w, 5, c.timber);
  P.rect(x, wallTop, w, 1, shade(c.timber, 0.3));
  // eave shadow
  for (let i = 0; i < 7; i++) { g.globalAlpha = 0.5 * (1 - i / 7); P.rect(x, wallTop + 5 + i, w, 1, '#0e0a12'); }
  g.globalAlpha = 1;
  P.rect(x + w - 3, wallTop, 3, wallH, '#0e0a12'); g.globalAlpha = 1;

  // fieldstone plinth
  let sx = x - 3, row = 0;
  for (let yy = by - 9; yy < by; yy += 4, row++) {
    sx = x - 3 - (row & 1 ? 4 : 0);
    while (sx < x + w + 3) {
      const sw = 6 + Math.floor(hash(sx, yy, seed) * 6);
      const a = Math.max(sx, x - 3), b = Math.min(sx + sw - 1, x + w + 2);
      if (b > a) {
        const col = shade(c.stone, (hash(sx, yy, 9) - 0.5) * 0.3);
        P.rect(a, yy, b - a, 3, col);
        P.hline(a, b - 1, yy, shade(col, 0.3));
        P.px(b - 1, yy + 2, shade(col, -0.3));
        if (hash(sx, yy, 12) > 0.8) P.px(a + 1, yy + 2, '#4e7a3e'); // moss
      }
      sx += sw;
    }
  }
  P.hline(x - 3, x + w + 2, by - 10, shade(c.stone, -0.45));
  P.hline(x - 3, x + w + 2, by, '#120c10');

  // shuttered windows with a flower box
  const winAt = (wx, wy, ww = 14, wh = 12, box = true) => {
    P.rect(wx - 2, wy - 3, ww + 4, wh + 5, c.timber);
    P.rect(wx - 3, wy - 4, ww + 6, 2, shade(c.timber, 0.15));
    P.rect(wx, wy, ww, wh, '#ffb85a');
    P.rect(wx, wy, ww, 3, '#ffe2a0');
    P.rect(wx, wy + wh - 3, ww, 3, '#d8843a');
    P.rect(wx + 2, wy + 3, 3, wh - 4, '#c86a2a'); // curtain
    P.rect(wx + ww - 5, wy + 3, 3, wh - 4, '#c86a2a');
    P.rect(wx + (ww >> 1) - 1, wy, 2, wh, c.timber);
    P.rect(wx, wy + (wh >> 1) - 1, ww, 2, c.timber);
    P.px(wx + 2, wy + 1, '#ffffff');
    for (const s of [-1, 1]) {
      const shx = s < 0 ? wx - 8 : wx + ww + 2;
      P.rect(shx, wy - 2, 6, wh + 3, shade(c.roof, -0.15));
      P.rect(shx, wy - 2, 6, 1, shade(c.roof, 0.2));
      for (let yy = wy + 1; yy < wy + wh; yy += 3) P.hline(shx + 1, shx + 4, yy, shade(c.roof, -0.4));
    }
    if (box) {
      P.rect(wx - 2, wy + wh + 2, ww + 4, 4, '#5a3e26');
      P.rect(wx - 2, wy + wh + 2, ww + 4, 1, '#8a6440');
      for (let k = 0; k < ww; k += 3) {
        P.px(wx + k, wy + wh + 1, '#3e7a40'); P.px(wx + k + 1, wy + wh, '#5a9a4a');
        P.px(wx + k + 1, wy + wh - 1 + (k % 2), ['#e86a6a', '#f6d860', '#f0e0f0', '#c8a0f0'][(k / 3) & 3]);
      }
    } else P.rect(wx - 3, wy + wh + 2, ww + 6, 2, shade(c.timber, 0.12));
    TOWN_WINDOWS.push([wx + ww / 2 + TOWN_BOUNDS.x, wy + wh / 2 + TOWN_BOUNDS.y]);
  };
  const wy0 = wallTop + 13;
  if (wallH > 24) {
    for (const fx of [0.2, 0.8]) if (!(hs.kind === 'forge' && fx > 0.5)) winAt(Math.round(x + w * fx - 7), wy0, 14, 12);
    if (wallH > 38 && hs.kind !== 'forge') winAt(Math.round(cx - 5), wy0 - 1, 10, 9, false);
  }

  // arched plank door, iron straps, steps and a lantern
  const dw = 16, dh = Math.min(26, wallH - 6);
  const dx = Math.round(cx - dw / 2), dy = by - 6 - dh;
  P.rect(dx - 3, dy, dw + 6, dh, shade(c.stone, -0.1));
  P.ell(cx, dy + 1, dw / 2 + 3, 6, shade(c.stone, -0.1));
  P.ell(cx, dy + 1, dw / 2 + 3, 6, shade(c.stone, 0.15));
  P.ell(cx, dy + 2, dw / 2 + 1, 5, shade(c.stone, -0.1));
  P.rect(dx, dy + 2, dw, dh - 2, '#3a281c');
  P.ell(cx, dy + 2, dw / 2, 4, '#3a281c');
  for (let px = dx + 1; px < dx + dw; px += 4) { P.vline(px, dy + 1, by - 7, '#5a3e28'); P.vline(px + 1, dy + 1, by - 7, '#4a3222'); P.vline(px + 3, dy + 1, by - 7, '#24180f'); }
  for (const yy of [dy + 6, by - 12]) { P.rect(dx, yy, dw - 3, 2, '#2a2a30'); P.px(dx + 2, yy, '#6a6a76'); P.px(dx + 7, yy, '#6a6a76'); }
  P.ring(dx + dw - 4, dy + Math.floor(dh * 0.55), 1.5, 1.5, '#e8b860');
  P.rect(dx - 5, by - 4, dw + 10, 4, c.stone); P.rect(dx - 5, by - 4, dw + 10, 1, shade(c.stone, 0.35));
  P.rect(dx - 8, by - 1, dw + 16, 2, shade(c.stone, -0.1)); P.rect(dx - 8, by - 1, dw + 16, 1, shade(c.stone, 0.25));
  if (dh > 14) {
    const lx = dx + dw + 6, ly = dy + 2;
    P.rect(lx - 3, ly - 2, 5, 1, '#2a2a30');
    P.rect(lx - 2, ly, 4, 6, '#2a2a30');
    P.rect(lx - 1, ly + 1, 2, 4, '#ffd070');
    P.px(lx - 1, ly + 1, '#fff4c0');
    TOWN_WINDOWS.push([lx + TOWN_BOUNDS.x, ly + 3 + TOWN_BOUNDS.y]);
  }
  roofAndExtras(hs.kind, cx, by, x, w, top, roofH, wallTop, wallH, c, seed);
}

// Hanging trade sign on an iron bracket.
function tradeSign(sx, sy, kind) {
  P.rect(sx, sy, 16, 2, '#2a2a30'); P.px(sx + 15, sy - 1, '#2a2a30');
  P.line(sx, sy + 6, sx + 8, sy + 1, '#2a2a30');
  P.vline(sx + 5, sy + 2, sy + 4, '#6a6a76'); P.vline(sx + 13, sy + 2, sy + 4, '#6a6a76');
  const bx = sx + 3, byy = sy + 5;
  P.rect(bx, byy, 13, 11, '#3a281c'); P.rect(bx + 1, byy + 1, 11, 9, '#c8a060'); P.rect(bx + 1, byy + 1, 11, 1, '#e8c888');
  const mx = bx + 6, my = byy + 5;
  if (kind === 'forge') { P.rect(mx - 4, my - 2, 8, 2, '#3a3e48'); P.rect(mx - 1, my, 3, 2, '#3a3e48'); P.rect(mx - 3, my + 2, 7, 1, '#3a3e48'); P.px(mx + 4, my - 2, '#3a3e48'); }
  else if (kind === 'clinic') { P.ell(mx, my + 1, 3, 3, '#4a9a5a'); P.rect(mx - 1, my - 4, 2, 3, '#4a9a5a'); P.px(mx - 1, my, '#bfffc6'); }
  else if (kind === 'cantina') { P.rect(mx - 3, my - 3, 5, 6, '#8a5a24'); P.rect(mx - 3, my - 3, 5, 1, '#fff8e8'); P.rect(mx + 2, my - 2, 1, 3, '#8a5a24'); }
  else { P.ring(mx, my, 3, 3, '#46586a'); P.ring(mx, my, 2, 2, '#46586a'); P.px(mx, my, '#46586a'); }
}

function roofAndExtras(kind, cx, by, x, w, top, roofH, wallTop, wallH, c, seed) {
  const g = P.ctx;
  const halfW = Math.round(w / 2 + 8);
  const ridgeY = top - Math.round(roofH * 0.3);
  const eaveY = wallTop + 2;
  // hipped roof: a long ridge, sloping plane rows of staggered shingles, lit from the left
  const span = eaveY - ridgeY;
  for (let yy = ridgeY; yy <= eaveY; yy++) {
    const k = (yy - ridgeY) / span;
    const hw = Math.round(halfW * (0.5 + 0.5 * k));
    const rowI = Math.floor((yy - ridgeY) / 4), ry = (yy - ridgeY) % 4;
    const off = rowI & 1 ? 3 : 0;
    for (let xx = cx - hw; xx <= cx + hw; xx++) {
      const ti = Math.floor((xx - cx + 400 + off) / 6), tx = (xx - cx + 400 + off) % 6;
      let col = shade(c.roof, (hash(ti, rowI, seed) - 0.5) * 0.18);
      const side = (xx - cx) / hw;
      if (side < -0.35) col = mix(col, c.roofHi, 0.35);
      else if (side > 0.45) col = mix(col, c.roofLo, 0.45);
      if (ry === 0) col = shade(col, 0.18);
      else if (ry === 3) col = shade(col, -0.35);
      if (tx === 0 && ry > 0) col = shade(col, -0.28);
      if (noise(xx / 9, yy / 6, seed) > 0.72 && hash(xx, yy, 5) > 0.45) col = mix(col, '#5a7a3a', 0.6); // moss
      P.px(xx, yy, col);
    }
    // hip edges
    P.px(cx - hw, yy, shade(c.roofLo, -0.3)); P.px(cx + hw, yy, shade(c.roofLo, -0.4));
  }
  const rw = Math.round(halfW * 0.5);
  P.rect(cx - rw - 1, ridgeY - 3, rw * 2 + 3, 4, c.roofHi);
  for (let xx = cx - rw; xx < cx + rw + 1; xx += 4) P.rect(xx, ridgeY - 3, 3, 1, shade(c.roofHi, 0.3)), P.px(xx + 3, ridgeY - 2, shade(c.roofHi, -0.3));
  P.rect(cx - rw - 1, ridgeY, rw * 2 + 3, 1, shade(c.roof, -0.45));
  P.rect(cx - rw - 3, ridgeY - 4, 3, 5, c.roofHi), P.rect(cx + rw + 1, ridgeY - 4, 3, 5, c.roofLo); // finials
  P.rect(cx - halfW - 1, eaveY + 1, halfW * 2 + 2, 3, shade(c.timber, 0.08));
  P.rect(cx - halfW - 1, eaveY + 1, halfW * 2 + 2, 1, shade(c.timber, 0.35));
  P.rect(cx - halfW - 1, eaveY + 3, halfW * 2 + 2, 1, shade(c.timber, -0.45));
  for (let xx = cx - halfW + 4; xx < cx + halfW; xx += 10) P.rect(xx, eaveY + 4, 2, 2, shade(c.timber, -0.2)); // rafter ends
  // dormer on the tall roofs
  if (span > 34) {
    const dx = Math.round(cx - w * 0.22), dyy = ridgeY + Math.round(span * 0.45);
    P.rect(dx - 8, dyy - 2, 16, 14, c.wall); P.rect(dx - 8, dyy - 2, 2, 14, shade(c.wall, 0.15));
    P.rect(dx - 4, dyy + 2, 8, 8, '#ffb85a'); P.rect(dx - 4, dyy + 2, 8, 2, '#ffe2a0'); P.rect(dx - 1, dyy + 2, 2, 8, c.timber);
    for (let i = 0; i < 7; i++) P.hline(dx - 10 + i, dx + 10 - i, dyy - 3 - i, i === 0 ? c.roofLo : i % 2 ? c.roof : c.roofHi);
    TOWN_WINDOWS.push([dx + TOWN_BOUNDS.x, dyy + 6 + TOWN_BOUNDS.y]);
  }
  // chimney with smoke for the hot trades
  if (kind === 'forge' || kind === 'clinic' || kind === 'cantina') {
    const chx = Math.round(cx + w * 0.24), chTop = ridgeY - 16;
    for (let yy = chTop; yy < chTop + 26; yy += 3)
      for (let xx = chx + ((yy >> 1) & 1 ? 0 : -2); xx < chx + 10; xx += 5) {
        const a = Math.max(xx, chx);
        P.rect(a, yy, Math.min(4, chx + 10 - a), 2, shade(c.stone, (hash(xx, yy, 7) - 0.5) * 0.3));
        P.px(a, yy, shade(c.stone, 0.3));
      }
    P.rect(chx + 8, chTop, 2, 26, shade(c.stone, -0.35));
    P.rect(chx - 2, chTop - 3, 14, 4, shade(c.stone, 0.14));
    P.rect(chx - 2, chTop - 3, 14, 1, shade(c.stone, 0.42));
    P.rect(chx, chTop - 2, 10, 1, '#1a1014');
    if (kind === 'forge') { P.rect(chx + 1, chTop - 2, 8, 1, '#ff7a2a'); for (let i = 0; i < 5; i++) { g.globalAlpha = 0.5 - i * 0.08; P.ell(chx + 6 + i * 3, chTop - 9 - i * 7, 5 + i, 4 + i, '#c8c0b8'); } }
    g.globalAlpha = 1;
  }
  const signX = kind === 'clinic' || kind === 'workshop' ? x + w - 2 : x - 14;
  if (wallH > 20) tradeSign(signX, wallTop + 8, kind);

  if (kind === 'forge') {
    // open hearth with a stone hood
    const fx0 = Math.round(x + w * 0.73), fy0 = by - 6 - 24;
    P.rect(fx0 - 5, fy0 - 6, 28, 6, c.stone); P.rect(fx0 - 5, fy0 - 6, 28, 1, shade(c.stone, 0.35)); P.rect(fx0 - 5, fy0 - 1, 28, 1, shade(c.stone, -0.4));
    P.rect(fx0 - 3, fy0, 24, 24, shade(c.stone, -0.1));
    P.rect(fx0, fy0, 18, 24, '#1e0e08');
    P.ell(fx0 + 9, fy0 + 17, 8, 5, '#c84a1a');
    P.ell(fx0 + 9, fy0 + 18, 6, 3, '#ff8a3a');
    P.ell(fx0 + 9, fy0 + 19, 3, 2, '#ffd870');
    for (let i = 0; i < 6; i++) P.px(fx0 + 3 + i * 2.5, fy0 + 20 + (i % 2), i % 2 ? '#2a1410' : '#5a2a14');
    P.px(fx0 + 5, fy0 + 9, '#ff7a2a'); P.px(fx0 + 12, fy0 + 7, '#ffb84a'); P.px(fx0 + 8, fy0 + 4, '#ff9a3a');
    TOWN_WINDOWS.push([fx0 + 9 + TOWN_BOUNDS.x, fy0 + 16 + TOWN_BOUNDS.y]);
    // anvil on a stump, quench barrel, firewood, leaning blades
    const ax = Math.round(cx - w * 0.3), ay = by + 2;
    g.globalAlpha = 0.4; P.ell(ax, ay + 1, 10, 3, '#140e16'); g.globalAlpha = 1;
    P.rect(ax - 4, ay - 6, 8, 6, '#6a4a2c'); P.rect(ax - 4, ay - 6, 8, 1, '#a07a4a'); P.ell(ax, ay - 6, 4, 1, '#b08a58');
    P.rect(ax - 7, ay - 12, 14, 4, '#4a4e58'); P.rect(ax - 7, ay - 12, 14, 1, '#a0a6b4'); P.rect(ax + 7, ay - 11, 3, 2, '#4a4e58'); P.rect(ax - 2, ay - 8, 4, 2, '#3a3e48');
    const qx = ax + 20;
    P.rect(qx - 6, ay - 10, 12, 10, '#6a4428'); P.rect(qx - 6, ay - 10, 12, 1, '#2a3a4a'); P.rect(qx - 5, ay - 10, 10, 1, '#4a7a9a');
    P.rect(qx - 6, ay - 7, 12, 1, '#3a3438'); P.rect(qx - 6, ay - 3, 12, 1, '#3a3438'); P.rect(qx - 6, ay - 10, 2, 10, '#8a5e38');
    const wx = x + 8, wyy = by - 2;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { const lx = wx + k * 5 + r * 2.5, ly = wyy - 4 - r * 4; P.ell(lx, ly, 2, 2, '#7a5634'); P.px(lx, ly, '#c8a070'); P.px(lx - 1, ly - 1, '#9a7048'); }
    for (const [ox, len] of [[0, 18], [4, 16], [8, 19]]) { const bx = x + w * 0.5 + 16 + ox; P.line(bx, by - 2, bx + 3, by - 2 - len, '#c8ccd8'); P.px(bx + 1, by - 6, '#6a4a2c'); P.rect(bx - 1, by - 8, 4, 1, '#b08a3a'); }
  }
  if (kind === 'clinic') {
    const sx = cx, sy = wallTop + 18;
    P.ell(sx, sy, 12, 12, '#2a3a34'); P.ell(sx, sy, 11, 11, '#c8a050'); P.ell(sx, sy, 9, 9, '#f0ece0');
    P.rect(sx - 2, sy - 6, 4, 12, '#c83a3a'); P.rect(sx - 6, sy - 2, 12, 4, '#c83a3a');
    P.rect(sx - 2, sy - 6, 4, 2, '#e86a5a');
    // herb drying rack and a bench
    const rx = x - 18, ry = by - 2;
    P.rect(rx, ry - 22, 2, 22, '#5a3e26'); P.rect(rx + 14, ry - 22, 2, 22, '#5a3e26'); P.rect(rx - 1, ry - 22, 18, 2, '#7a5634');
    for (let k = 0; k < 4; k++) { const hx = rx + 2 + k * 3.5; P.vline(hx, ry - 20, ry - 14 - (k % 2) * 2, k % 2 ? '#5a9a4a' : '#8aaa4a'); P.px(hx, ry - 13 - (k % 2) * 2, '#c8e070'); }
    const bx = x + w - 30;
    P.rect(bx, by - 6, 22, 2, '#8a6440'); P.rect(bx, by - 6, 22, 1, '#b08a5a'); P.rect(bx + 2, by - 4, 2, 4, '#5a3e26'); P.rect(bx + 18, by - 4, 2, 4, '#5a3e26');
  }
  if (kind === 'cantina') {
    for (const bx of [Math.round(cx + w * 0.32), Math.round(cx + w * 0.32) + 13]) {
      P.ell(bx, by - 1, 6, 2, '#1a141c');
      P.rect(bx - 5, by - 14, 10, 13, '#6a4a2c'); P.rect(bx - 5, by - 14, 2, 13, '#96703f'); P.rect(bx + 3, by - 14, 2, 13, '#402c18');
      P.rect(bx - 5, by - 11, 10, 1, '#3a3a44'); P.rect(bx - 5, by - 6, 10, 1, '#3a3a44');
      P.rect(bx - 5, by - 14, 10, 1, '#a87e4a');
    }
    // outdoor table with mugs and a string of lanterns under the eave
    const tx = Math.round(cx - w * 0.32);
    P.rect(tx - 10, by - 8, 20, 3, '#7a5634'); P.rect(tx - 10, by - 8, 20, 1, '#a07a4a'); P.rect(tx - 8, by - 5, 2, 5, '#4a3220'); P.rect(tx + 6, by - 5, 2, 5, '#4a3220');
    for (const mx of [tx - 6, tx + 2]) { P.rect(mx, by - 12, 3, 4, '#c8a050'); P.px(mx, by - 12, '#fff8e8'); }
    for (let k = 0; k < 7; k++) {
      const lx = x + 8 + k * ((w - 16) / 6), ly = wallTop + 7 + Math.round(Math.sin((k / 6) * Math.PI * 6) * 1.5 + 2);
      P.px(lx, ly - 1, '#2a2020'); P.rect(lx - 1, ly, 3, 3, k % 2 ? '#ffb050' : '#ff7a4a'); P.px(lx, ly, '#fff0c0');
    }
  }
  if (kind === 'workshop') {
    const ax = Math.round(cx - w * 0.28), ay = ridgeY + 8;
    P.rect(ax, ay - 22, 2, 22, '#5a6470');
    for (let i = 0; i < 9; i++) P.ell(ax - 6 + Math.round(i * 0.9), ay - 26 + Math.round(i * 0.5), 7 - i * 0.4, 2, i < 4 ? '#9ab0c4' : '#6e8498');
    P.px(ax + 1, ay - 30, '#8fd3ff');
    // cart wheel leaning on the wall, gear crate, coil of rope
    const wx = x + 14, wyy = by - 12;
    P.ring(wx, wyy, 9, 9, '#5a3e26'); P.ring(wx, wyy, 8, 8, '#7a5634');
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; P.line(wx, wyy, wx + Math.cos(a) * 8, wyy + Math.sin(a) * 8, '#6a4a2c'); }
    P.rect(wx - 1, wyy - 1, 3, 3, '#3a3e48');
    const cx2 = x + w - 26;
    P.rect(cx2, by - 12, 14, 12, '#7a5a3a'); P.rect(cx2, by - 12, 14, 1, '#a07a4a'); P.line(cx2, by - 12, cx2 + 13, by - 1, '#5a3e26');
    P.ring(cx2 + 7, by - 15, 3, 3, '#8a909c'); P.px(cx2 + 7, by - 15, '#8a909c'); P.ring(cx2 + 11, by - 14, 2, 2, '#c8a050');
  }
}

// Market stall with a striped awning, shelves of goods and a plank counter.
function stall(L, T, hs) {
  const g = P.ctx;
  const cx = L(hs.cx), by = T(hs.by), w = hs.w, h = hs.h;
  const x = Math.round(cx - w / 2), top = Math.round(by - h);
  g.globalAlpha = 0.4; P.ell(cx, by + 1, w * 0.56, 5, '#140e16'); g.globalAlpha = 1;
  P.rect(x + 4, top + 8, w - 8, by - top - 14, '#4a3626');
  P.rect(x + 4, top + 8, w - 8, 1, '#7a5a3c');
  for (let yy = top + 18; yy < by - 10; yy += 10) {
    P.hline(x + 6, x + w - 7, yy, '#3a2a1c');
    for (let xx = x + 10; xx < x + w - 8; xx += 9) {
      P.rect(xx, yy - 6, 5, 6, ['#b84a3a', '#c8a03a', '#4a8a5a', '#8a6ab8'][((xx + yy) >> 4) & 3]);
      P.px(xx, yy - 6, '#f0e0b0');
    }
  }
  P.rect(x + 2, by - 14, w - 4, 12, '#7a5a38'); P.rect(x + 2, by - 14, w - 4, 2, '#b08a58'); P.rect(x + 2, by - 4, w - 4, 2, '#3a281a');
  for (let xx = x + 10; xx < x + w - 8; xx += 14) P.vline(xx, by - 12, by - 5, '#5a4026');
  for (let i = 0; i < 8; i++) { const gx = x + 10 + i * 7; P.rect(gx, by - 20, 5, 6, ['#c84a3a', '#e0b03a', '#5a9a4a', '#d87a4a'][i & 3]); P.px(gx, by - 20, '#fff0c0'); }
  for (const px of [x + 2, x + w - 5]) { P.rect(px, top, 3, h - 8, '#5a3e26'); P.rect(px, top, 1, h - 8, '#8a6238'); }
  const ay = top + 2;
  for (let yy = 0; yy < 14; yy++) {
    const yy0 = ay + yy, inset = Math.round(yy * 0.5);
    for (let xx = x - 4 + inset; xx < x + w + 4 - inset; xx++) {
      const stripe = Math.floor((xx - (x - 4) + yy * 0.5) / 7) % 2;
      P.px(xx, yy0, stripe ? '#c8523a' : '#e8c47a');
    }
    P.px(x - 4 + inset, yy0, '#3a1a12'); P.px(x + w + 3 - inset, yy0, '#3a1a12');
  }
  for (let xx = x - 2; xx < x + w + 2; xx += 7) {
    P.rect(xx, ay + 14, 5, 3, Math.floor((xx - x + 2) / 7) % 2 ? '#c8523a' : '#e8c47a');
    P.px(xx + 2, ay + 17, '#3a1a12');
  }
}

// Broadleaf tree: trunk, layered canopy blobs with highlight and shade, speckles.
function tree(L, T, x, y, r, pal, seed) {
  const cx = L(x), cy = T(y), g = P.ctx;
  g.globalAlpha = 0.35; P.ell(cx, cy, r * 0.9, r * 0.34, '#120c14'); g.globalAlpha = 1;
  P.rect(cx - 3, cy - r * 0.9, 6, r * 0.9, '#4a3220');
  P.rect(cx - 3, cy - r * 0.9, 2, r * 0.9, '#6e4c30');
  P.rect(cx + 2, cy - r * 0.9, 1, r * 0.9, '#2e1e12');
  const blobs = [[0, -r * 1.35, r * 0.95], [-r * 0.6, -r * 1.05, r * 0.72], [r * 0.62, -r * 1.0, r * 0.7], [0, -r * 0.8, r * 0.8]];
  for (const [bx, by, br] of blobs) {
    P.ell(cx + bx, cy + by, br, br * 0.86, pal[0]);
    P.ell(cx + bx - br * 0.12, cy + by - br * 0.16, br * 0.8, br * 0.68, pal[1]);
    P.ell(cx + bx - br * 0.28, cy + by - br * 0.3, br * 0.5, br * 0.42, pal[2]);
    P.ell(cx + bx - br * 0.38, cy + by - br * 0.4, br * 0.24, br * 0.2, pal[3]);
    P.arc(cx + bx, cy + by, br * 0.9, br * 0.78, 0.3, 1.4, pal[0]);
  }
  for (let i = 0; i < 14; i++) {
    const a = hash(i, seed, 101) * Math.PI * 2, rr = hash(i, seed, 102) * r * 0.9;
    P.px(cx + Math.cos(a) * rr, cy - r * 1.1 + Math.sin(a) * rr * 0.7, i % 2 ? pal[2] : pal[3]);
  }
}

function pine(L, T, x, y, r, pal) {
  const cx = L(x), cy = T(y), g = P.ctx;
  g.globalAlpha = 0.35; P.ell(cx, cy, r * 0.7, r * 0.26, '#120c14'); g.globalAlpha = 1;
  P.rect(cx - 2, cy - r * 0.7, 4, r * 0.7, '#4a3220');
  P.rect(cx - 2, cy - r * 0.7, 1, r * 0.7, '#6e4c30');
  for (let tier = 0; tier < 3; tier++) {
    const ty = cy - r * (0.5 + tier * 0.55), tw = r * (1.0 - tier * 0.24), th = Math.round(r * 0.85);
    for (let i = 0; i < th; i++) {
      const w = Math.max(1, Math.round(tw * (1 - i / th)));
      P.hline(cx - w, cx + w, ty - i, i % 5 === 0 ? pal[2] : i < th * 0.4 ? pal[1] : pal[0]);
      P.hline(cx - w, cx - Math.round(w * 0.4), ty - i, mix(pal[1], pal[3], 0.25));
    }
  }
}

function bush(L, T, x, y, r, pal, seed) {
  const cx = L(x), cy = T(y), g = P.ctx;
  g.globalAlpha = 0.3; P.ell(cx, cy + 1, r * 1.1, r * 0.35, '#120c14'); g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) {
    const bx = cx + (hash(i, seed, 111) - 0.5) * r * 1.3, by = cy - r * 0.45 + (hash(i, seed, 112) - 0.5) * r * 0.4, br = r * (0.55 + hash(i, seed, 113) * 0.3);
    P.ell(bx, by, br, br * 0.8, pal[0]);
    P.ell(bx - br * 0.15, by - br * 0.2, br * 0.72, br * 0.55, pal[1]);
    P.ell(bx - br * 0.3, by - br * 0.32, br * 0.38, br * 0.28, pal[2]);
  }
  for (let i = 0; i < 4; i++) P.px(cx + (hash(i, seed, 114) - 0.5) * r * 1.6, cy - r * 0.5 + (hash(i, seed, 115) - 0.5) * r * 0.5, i % 2 ? '#e86a6a' : '#f6d860');
}

function rock(L, T, x, y, r) {
  const cx = L(x), cy = T(y), g = P.ctx;
  g.globalAlpha = 0.3; P.ell(cx, cy + 1, r * 1.2, r * 0.4, '#120c14'); g.globalAlpha = 1;
  P.ell(cx, cy - r * 0.3, r, r * 0.75, '#5e5a5e');
  P.ell(cx - r * 0.2, cy - r * 0.5, r * 0.7, r * 0.5, '#8a868a');
  P.ell(cx - r * 0.3, cy - r * 0.6, r * 0.35, r * 0.24, '#b0acb0');
  P.arc(cx, cy - r * 0.3, r * 0.95, r * 0.7, 0.2, 1.5, '#3e3a40');
}

function flowers(L, T, x, y, col, seed) {
  const cx = L(x), cy = T(y);
  for (let i = 0; i < 3; i++) {
    const fx = cx + Math.round((hash(i, seed, 121) - 0.5) * 10), fy = cy + Math.round((hash(i, seed, 122) - 0.5) * 6);
    P.px(fx, fy - 1, '#3e7a40'); P.px(fx, fy, col); P.px(fx + 1, fy, col); P.px(fx, fy - 2, i % 2 ? '#fff0c0' : col);
  }
}

// Scatter trees, bushes, rocks and flowers over every free patch of ground.
function scatterDecor(items, L, T) {
  const aut = [['#7a2a1a', '#a83a20', '#d8582a', '#f08a3a'], ['#8a4a18', '#b8641e', '#e08a2a', '#f6b04a'], ['#8a6a1e', '#b89028', '#e0b838', '#f6d860']];
  const green = ['#1e4a2a', '#2e6a36', '#448a44', '#66aa54'];
  const pineP = ['#143424', '#1e4c32', '#2a6640', '#3c8252'];
  let placed = 0;
  for (let i = 0; i < 260 && placed < 26; i++) {
    const x = -262 + hash(i, 1, 131) * 528, y = -110 + hash(i, 2, 131) * 404;
    if (!free(x, y, 10)) continue;
    if (items.some((it) => it[2] && Math.hypot(it[2][0] - x, it[2][1] - y) < 34)) continue;
    const r = 13 + Math.floor(hash(i, 3, 131) * 7);
    const isPine = hash(i, 4, 131) > 0.55;
    const pal = hash(i, 5, 131) > 0.35 ? aut[i % 3] : green;
    items.push([y, isPine ? () => pine(L, T, x, y, r + 4, pineP) : () => tree(L, T, x, y, r, pal, i), [x, y]]);
    placed++;
  }
  for (let i = 0; i < 160; i++) {
    const x = -262 + hash(i, 1, 141) * 528, y = -110 + hash(i, 2, 141) * 404;
    if (!free(x, y, 4)) continue;
    const r = 6 + hash(i, 3, 141) * 4;
    const pal = hash(i, 4, 141) > 0.6 ? aut[i % 3] : green;
    items.push([y, () => bush(L, T, x, y, r, pal, i)]);
  }
  for (let i = 0; i < 60; i++) {
    const x = -262 + hash(i, 1, 151) * 528, y = -110 + hash(i, 2, 151) * 404;
    if (!free(x, y, 4)) continue;
    const r = 3 + hash(i, 3, 151) * 4;
    items.push([y, () => rock(L, T, x, y, r)]);
  }
  const fcols = ['#f0e0c0', '#f6d860', '#e86a6a', '#c8a0f0', '#8fd3ff'];
  for (let i = 0; i < 260; i++) {
    const x = -262 + hash(i, 1, 161) * 528, y = -110 + hash(i, 2, 161) * 404;
    if (!free(x, y, 2)) continue;
    if (noise(x / 26, y / 26, 31) < 0.55) continue;
    const col = fcols[i % fcols.length];
    items.push([y, () => flowers(L, T, x, y, col, i)]);
  }
}
