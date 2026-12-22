// Lobby vista: the chosen hero on a rune-lit dais before a gothic castle city under a pale moon,
// with a stone arch frame, banner, braziers, drifting ash and a live skill preview.
import { Painter, mix, makeCanvas } from '../render/pixel.js';
import { HERO_DRAW, drawTrooper, drawNPC } from '../art/figures.js';
import { drawGate, drawGateArch } from '../art/props.js';
import { hash, noise } from '../core/math.js';
import { ENEMIES } from '../data/enemies.js';
import { HEROES } from '../data/heroes.js';
import { Effects } from '../render/fx.js';

const P = new Painter();
const SKILL_COLOR = ['#ffa53e', '#ffa04a', '#8fd3ff'];
const HERO_X = 224, HERO_Y = 302;
const BRAZIERS = [78, 370];

export class GateScene {
  constructor(canvas) {
    this.g = canvas.getContext('2d');
    this.g.imageSmoothingEnabled = false;
    this.bg = buildBackdrop();
    this.fx = new Effects();
    this.buf = makeCanvas(48, 48);
    this.previewing = -1;
    this.previewT = 9;
    this.fired = false;
    this.last = 0;
  }

  preview(k) {
    this.previewing = k;
    this.previewT = 0;
    this.fired = false;
    this.fx.clear();
  }

  draw(t, hue) {
    const g = this.g;
    const dt = Math.min(0.05, Math.max(0, t - (this.last || t)));
    this.last = t;
    this.previewT += dt;
    g.drawImage(this.bg, 0, 0);
    P.use(g);
    // moon halo + blue gate light inside the castle
    P.glow(242, 58, 86, '#9fc8f0', 0.22 + 0.03 * Math.sin(t * 1.3));
    P.glow(350, 190, 46, '#6fd8ff', 0.32 + 0.06 * Math.sin(t * 2.4));
    drawGate(g, 350, 202, t, true, '#6fd8ff');
    // drifting cloud wisps: thin bands that stay clear of the moon, like high cirrus
    for (const [x0, y, w, sp, c, a] of [[60, 13, 170, 3, '#33486a', 0.5], [380, 11, 190, 2, '#3a5074', 0.45], [-120, 104, 180, 3.5, '#2c3e5c', 0.5], [260, 112, 200, 2.4, '#34496a', 0.42], [540, 100, 150, 4, '#2a3b58', 0.45]]) {
      const x = ((x0 + t * sp + 130) % 900) - 130;
      g.globalAlpha = a;
      P.ell(x, y, w * 0.5, 3, c);
      P.ell(x - w * 0.2, y + 1, w * 0.32, 2, c);
      P.ell(x + w * 0.24, y - 1, w * 0.26, 2, c);
      g.globalAlpha = a * 0.6;
      P.ell(x - w * 0.08, y - 2, w * 0.28, 1.5, '#6f8ab0');
    }
    // a faint veil sliding across the moon's lower rim
    {
      const vx = ((t * 6) % 900) - 130;
      g.globalAlpha = 0.16;
      P.ell(vx, 86, 120, 4, '#33486a');
      P.ell(vx + 40, 83, 70, 3, '#3e567a');
      g.globalAlpha = 0.1;
      P.ell(vx, 85, 110, 1.5, '#9fb8dc');
    }
    g.globalAlpha = 1;
    // brazier fire, glow and ground light pools
    for (const x of BRAZIERS) {
      P.glow(x, 296, 78, '#ff8a3a', 0.22);
      drawFlame(g, x, 300 - 64, t, x);
      P.glow(x, 300 - 80, 66, '#ff842a', 0.5 + 0.06 * Math.sin(t * 9 + x));
    }
    drawLife(g, t);
    drawLife2(g, t);
    drawSmithy(g, t);
    drawDaisRunes(g, t);
    // rune ring pulse on the dais
    P.glow(HERO_X, HERO_Y, 78, '#ff9a3a', 0.1 + 0.04 * Math.sin(t * 2));
    // drifting ash
    for (let i = 0; i < 40; i++) {
      const ph = (t * (0.03 + hash(i, 1) * 0.05) + hash(i, 2)) % 1;
      g.globalAlpha = 0.6 * Math.sin(ph * Math.PI);
      P.px((hash(i, 3) * 640 + Math.sin(t * 0.5 + i) * 10 + 640) % 640, 360 - ph * 360, i % 3 ? '#ffb070' : '#ffd8b0');
    }
    // sparks and embers drifting up from the braziers
    for (let i = 0; i < 28; i++) {
      const src = BRAZIERS[i % 2];
      const ph = (t * (0.35 + hash(i, 21) * 0.3) + hash(i, 22)) % 1;
      const ex = src + Math.sin(t * 1.7 + i * 2.1) * (6 + ph * 14) + (hash(i, 23) - 0.5) * 10;
      const ey = 300 - 68 - ph * 74;
      g.globalAlpha = (1 - ph) * 0.9;
      P.px(ex, ey, i % 3 ? '#ffb45a' : '#ffe0a0');
      if (i % 4 === 0) P.glow(ex, ey, 4, '#ff9a3a', 0.35 * (1 - ph));
    }
    // autumn leaves tumbling down across the terrace
    for (let i = 0; i < 12; i++) {
      const ph = (t * (0.06 + hash(i, 31) * 0.04) + hash(i, 32)) % 1;
      const lx = hash(i, 33) * 420 + Math.sin(t * 1.3 + i * 1.7) * 14;
      const ly = 112 + ph * 208;
      g.globalAlpha = 0.85 * Math.min(1, (1 - ph) * 3);
      P.px(lx, ly, i % 2 ? '#d8883a' : '#b8642a');
      P.px(lx + 1, ly + (Math.sin(t * 5 + i) > 0 ? 0 : 1), '#8a4a22');
    }
    g.globalAlpha = 1;
    // skill preview target
    const k = this.previewing, pt = this.previewT;
    const tx = 298, ty = 304;
    if (k >= 0 && pt < 2.4) {
      P.shadow(tx, ty, 8, 2.5, 0.5);
      const hit = this.fired && pt < 0.9 ? 1 : 0;
      const look = ENEMIES.trooper.look;
      const big = this.trooperBuf ??= makeCanvas(40, 44);
      big.clearRect(0, 0, 40, 44);
      drawTrooper(big, 20, 41, { t, face: -1, walk: -1 }, look, { flash: !!hit });
      g.drawImage(big.canvas, tx - 60, ty - 123, 120, 132);
    }
    const pose = { t, face: 1, walk: -1, swing: 0, cast: 0, hit: 0, aim: 0 };
    if (k >= 0 && pt < 1.6) {
      if (k === 0 || (hue === 0 && k === 1)) pose.swing = Math.max(0, 1 - ((pt * 2.2) % 1));
      else pose.cast = 1;
      if (!this.fired && pt > 0.3) {
        this.fired = true;
        const col = SKILL_COLOR[hue];
        this.fx.burst(tx, ty - 30, col, 34, 96, 0.7, { glow: true, size: 2 });
        if (k === 2) for (let i = 0; i < 30; i++) this.fx.spark(tx + (Math.random() - 0.5) * 34, ty - Math.random() * 96, 0, 44, col, 0.6, { glow: true, size: 2 });
        if (hue === 1 && k === 1) for (let i = 0; i < 40; i++) this.fx.spark(262, 258, 84 + Math.random() * 80, (Math.random() - 0.5) * 50, i % 2 ? '#ffb84a' : '#ff6a1e', 0.5, { glow: true, size: 2 });
      }
    }
    // hero on the dais (4x keeps the sprite crisp without giant blocks)
    const scale = 4;
    const b = this.buf;
    b.clearRect(0, 0, 48, 48);
    HERO_DRAW[hue](b, 24, 44, pose, {});
    P.use(g).shadow(HERO_X, HERO_Y, 7 * scale, 2 * scale, 0.5);
    P.glow(HERO_X, HERO_Y - 14 * scale, 70, HEROES[hue].theme, 0.14 + 0.03 * Math.sin(t * 2));
    // rim lighting: a cold moon rim on the top-left edges, a warm fire rim on the bottom-right
    const rim = (this.rimBuf ??= makeCanvas(48, 48));
    const hx0 = HERO_X - 24 * scale, hy0 = HERO_Y - 44 * scale;
    rim.clearRect(0, 0, 48, 48);
    HERO_DRAW[hue](rim, 24, 44, pose, {}, ['#b4cffc', 1]);
    g.globalAlpha = 0.78 + 0.08 * Math.sin(t * 2.4);
    g.drawImage(rim.canvas, hx0 + 2, hy0 + 2, 48 * scale, 48 * scale);
    rim.clearRect(0, 0, 48, 48);
    HERO_DRAW[hue](rim, 24, 44, pose, {}, ['#ff9c58', 1]);
    g.globalAlpha = 0.55 + 0.1 * Math.sin(t * 9);
    g.drawImage(rim.canvas, hx0 - 2, hy0 - 2, 48 * scale, 48 * scale);
    g.globalAlpha = 1;
    g.drawImage(b.canvas, hx0, hy0, 48 * scale, 48 * scale);
    drawCandles(g, t);
    this.fx.update(dt);
    this.fx.drawAir(g, { left: 0, top: 0 });
  }
}

// ---------- living details: bats over the moon, castle windows, low mist, fireflies ------------
function drawLife(g, t) {
  P.use(g);
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.035 + i * 0.21) % 1;
    const x = -20 + ph * 520, y = 40 + Math.sin(ph * 9 + i) * 10 + i * 7;
    const flap = Math.sin(t * 14 + i * 2) > 0;
    P.px(x, y, '#0c0a14');
    if (flap) P.px(x - 1, y - 1, '#0c0a14'), P.px(x + 1, y - 1, '#0c0a14'), P.px(x - 2, y - 2, '#0c0a14'), P.px(x + 2, y - 2, '#0c0a14');
    else P.px(x - 1, y, '#0c0a14'), P.px(x + 1, y, '#0c0a14'), P.px(x - 2, y + 1, '#0c0a14'), P.px(x + 2, y + 1, '#0c0a14');
  }
  for (const [x, y, s] of WINDOWS) {
    const on = Math.sin(t * (0.7 + s) + s * 10) > -0.6;
    if (on) P.glow(x, y, 4, '#ffb050', 0.35 + 0.15 * Math.sin(t * 5 + s * 7));
  }
  g.globalAlpha = 0.16;
  for (let i = 0; i < 6; i++) {
    const x = ((i * 130 + t * (4 + i)) % 820) - 120;
    P.ell(x, 222 + (i % 3) * 6, 70, 4, '#8a94b8');
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 14; i++) {
    const x = 20 + hash(i, 7, 3) * 380 + Math.sin(t * 0.7 + i) * 12;
    const y = 180 + hash(i, 8, 3) * 120 + Math.cos(t * 0.9 + i * 1.7) * 8;
    const a = 0.5 + 0.5 * Math.sin(t * 2.3 + i * 2.1);
    if (a < 0.2) continue;
    P.px(x, y, '#fff2a8');
    P.glow(x, y, 4, '#ffd36a', a * 0.5);
  }
}

const WINDOWS = [[342, 172, 0.1], [357, 172, 0.4], [342, 182, 0.7], [357, 182, 0.9], [349, 190, 0.3], [318, 193, 0.55], [374, 193, 0.2]];

// Candles at the dais edge.
const CANDLES = [[118, 318], [140, 330], [318, 330], [340, 318], [104, 304], [352, 304]];
function drawCandles(g, t) {
  P.use(g);
  for (const [x, y] of CANDLES) {
    P.rect(x - 1, y - 6, 3, 6, '#e8dcc0');
    P.rect(x - 1, y - 6, 1, 6, '#fff6e0');
    P.rect(x + 1, y - 6, 1, 6, '#b8a888');
    P.rect(x - 2, y, 5, 1, '#3a2a20');
    const f = Math.sin(t * 11 + x) > 0.2 ? 0 : 1;
    P.px(x, y - 8 - f, '#ffd870');
    P.px(x, y - 7, '#fff0b0');
    P.px(x + (f ? 1 : 0), y - 9 - f, '#ff9a3a');
    P.glow(x, y - 8, 9, '#ffae4a', 0.45 + 0.1 * Math.sin(t * 13 + x));
  }
}

// ---------- static clutter: crates, barrels, sacks, a weapon rack, a second banner -----------
function crate(x, base, w, h) {
  P.rect(x, base - h, w, h, '#5a3e26');
  P.rect(x, base - h, w, 1, '#8a6440');
  P.rect(x, base - h, 1, h, '#7a5634');
  P.rect(x + w - 1, base - h, 1, h, '#3a2616');
  P.rect(x, base - 1, w, 1, '#2a1a10');
  P.line(x + 1, base - h + 1, x + w - 2, base - 2, '#3e2a18');
  P.rect(x + 1, base - Math.round(h / 2), w - 2, 1, '#7a5634');
}
function barrel(x, base) {
  P.rect(x - 5, base - 13, 10, 13, '#6a4428');
  P.rect(x - 6, base - 10, 12, 7, '#6a4428');
  P.rect(x - 4, base - 13, 2, 13, '#8a5e38');
  P.rect(x + 3, base - 12, 2, 11, '#4a2e1a');
  for (const y of [base - 11, base - 4]) P.rect(x - 6, y, 12, 1, '#3a3438'), P.rect(x - 5, y - 1, 9, 1, '#7a7478');
  P.ell(x, base - 13, 5, 1, '#4a2e1a');
}
function sack(x, base) {
  P.ell(x, base - 4, 6, 4, '#8a7458');
  P.ell(x - 1, base - 5, 4, 3, '#a8906e');
  P.rect(x - 1, base - 10, 3, 3, '#8a7458');
  P.rect(x - 2, base - 8, 5, 1, '#5a4836');
}
function paintClutter(g) {
  P.use(g);
  // left: crate stack, sacks and a weapon rack against the balustrade
  for (const [x, y, l] of [[126, 212, 22], [134, 212, 24], [142, 212, 21]]) {
    P.line(x, y, x + 2, y - l, '#4a3626');
    P.px(x + 2, y - l - 1, '#c8ccd8'), P.px(x + 2, y - l - 2, '#e8ecf8'), P.px(x + 1, y - l, '#9aa0b0');
  }
  P.rect(120, 204, 30, 2, '#5a4030'); P.rect(122, 212, 2, 4, '#3a2a1c'); P.rect(146, 212, 2, 4, '#3a2a1c');
  P.ell(150, 200, 7, 8, '#6a2a22'); P.ell(150, 200, 5, 6, '#9a3a2a'); P.ell(150, 200, 2, 2, '#e8b860');
  crate(100, 238, 20, 16);
  crate(104, 222, 14, 12);
  crate(121, 238, 14, 11);
  barrel(146, 240);
  sack(162, 242);
  sack(170, 244);
  // right: barrels and a lantern post
  barrel(388, 238);
  barrel(400, 244);
  crate(372, 248, 14, 11);
  P.rect(414, 162, 2, 54, '#2a2234');
  P.rect(410, 160, 10, 2, '#4a4056');
  P.rect(411, 162, 8, 8, '#2a2234');
  P.rect(412, 163, 6, 6, '#ffcf7a');
  P.rect(414, 163, 2, 6, '#fff0c0');
  // second banner, hanging from the arch side of the castle wall
  for (let x = 382; x <= 404; x++) {
    const k = (x - 382) / 22;
    const cut = Math.abs(k - 0.5) * 2 * 8;
    const y1 = 128 - Math.round(8 - cut);
    for (let y = 92; y <= y1; y++) P.px(x, y, y === y1 ? '#4a0e10' : k < 0.12 ? '#d8462a' : k > 0.86 ? '#641214' : mix('#b82a20', '#8a1c1a', k));
    P.px(x, 92, '#e8b860');
  }
  P.rect(378, 90, 30, 2, '#6a4a2a'); P.rect(378, 90, 30, 1, '#b08a58');
  P.ell(393, 106, 4, 4, '#e8b860'); P.ell(393, 106, 2, 2, '#ffe8a0');
}

// Foreground rubble, a toppled column drum and grass in the cracks.
function paintRubble(g) {
  P.use(g);
  const stone = (x, y, r) => {
    P.ell(x, y + 1, r + 1, r * 0.5, '#0e0b14');
    P.ell(x, y - r * 0.3, r, r * 0.7, '#3e3848');
    P.ell(x - r * 0.25, y - r * 0.5, r * 0.6, r * 0.4, '#5a5266');
    P.px(x - r * 0.4, y - r * 0.7, '#7a708a');
  };
  // toppled column drum
  P.ell(44, 350, 26, 6, '#0e0b14');
  P.rect(24, 326, 40, 22, '#3e3848');
  P.rect(24, 326, 40, 3, '#5a5266');
  for (let x = 28; x < 64; x += 6) P.rect(x, 329, 1, 18, '#2a2434');
  P.ell(64, 337, 5, 11, '#4a4256');
  P.ell(64, 337, 3, 8, '#5e566c');
  for (const [x, y, r] of [[86, 346, 4], [98, 352, 3], [12, 314, 5], [180, 352, 3], [262, 356, 4], [380, 340, 5], [395, 350, 3], [76, 330, 3]]) stone(x, y, r);
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i, 1, 77) * 420), y = 300 + Math.floor(hash(i, 2, 77) * 60);
    if (Math.hypot((x - HERO_X) / 128, (y - 314) / 34) < 1) continue;
    P.px(x, y, '#3e6042'); P.px(x + 1, y - 1, '#56804a'); P.px(x - 1, y - 1, '#2e4a34'); P.px(x, y - 2, '#6a9a58');
  }
}

function buildBackdrop() {
  const g = makeCanvas(640, 360);
  P.use(g);
  paintSky(g);
  paintMountains(g);
  paintVale(g);
  paintCastle(g);
  paintPines(g);
  paintTerrace(g);
  paintInlay(g);
  paintClutter(g);
  paintDais(g);
  paintForeground(g);
  paintGargoyle(g);
  paintRubble(g);
  paintFoliage(g);
  paintVignette(g);
  return g.canvas;
}
// --- enrichment layers -----------------------------------------------------------------------

// Distant vale between the mountains and the terrace: a hill shelf, a moonlit lake, a small
// village with lit windows and a windmill (its tower here, its blades are animated).
const MILL = [168, 182]; // blade hub
const VILLAGE_WINDOWS = [[196, 199], [204, 199], [214, 202], [222, 202], [228, 198], [238, 200], [246, 203]];
function paintVale(g) {
  P.use(g);
  for (let x = 44; x < 300; x++) {
    const h = 9 + Math.sin((x - 44) / 46) * 3 + noise(x / 13, 3, 5) * 4;
    const top = Math.round(214 - h);
    for (let y = top; y < 214; y++) P.px(x, y, y === top ? '#22314e' : mix('#18243e', '#101a2e', (y - top) / h));
  }
  // lake
  for (let x = 150; x < 276; x++)
    for (let y = 201; y < 214; y++) {
      const k = (y - 201) / 13, dx = Math.abs(x - 242);
      let c = mix('#24405e', '#152a42', k);
      if (dx < 30 && hash(x, y, 9) > 0.68) c = dx < 8 ? '#f0ecd4' : dx < 16 ? '#b0c4e0' : '#6e8eb4';
      P.px(x, y, c);
    }
  P.hline(150, 275, 201, '#33476a');
  // village houses on the far shore
  for (const [hx, base, hw, hh, roofC] of [[192, 201, 10, 8, '#3a2a3e'], [206, 201, 12, 10, '#2c2a44'], [222, 201, 9, 7, '#3e2c34'], [234, 201, 12, 9, '#2a3048'], [248, 201, 8, 7, '#38304a']]) {
    P.rect(hx, base - hh, hw, hh, '#161d32');
    P.rect(hx, base - hh, hw, 1, '#2e3a58');
    for (let i = 0; i < hw; i++) P.vline(hx + i, base - hh - 1 - (hh * 0.5 * (1 - Math.abs(i - hw / 2 + 0.5) / (hw / 2 + 1))), base - hh - 1, i === 0 ? '#3e3450' : roofC);
  }
  for (const [wx, wy] of VILLAGE_WINDOWS) { P.px(wx, wy, '#ffcf7a'); P.px(wx + 1, wy, '#ff9a3a'); }
  // windmill tower
  const [mx, my] = MILL;
  for (let y = my; y < 207; y++) {
    const k = (y - my) / (207 - my), hw = Math.round(3 + k * 4);
    P.hline(mx - hw, mx + hw, y, '#202c48');
    P.vline(mx - hw, y, y, '#34466a');
    P.px(mx + hw, y, '#121a2c');
  }
  for (let i = 0; i < 5; i++) P.hline(mx - 5 + Math.max(0, i - 2), mx + 5 - Math.max(0, i - 2), my - i, i === 0 ? '#4a5c84' : '#283656');
  P.rect(mx - 1, 202, 3, 5, '#2a1a1a'); P.px(mx, 204, '#ffcf7a');
}

// A carved rune ring set into the flagstones around the dais, puddles, leaves and a sleeping cat.
function paintInlay(g) {
  P.use(g);
  g.globalAlpha = 0.5;
  P.ring(HERO_X, 316, 150, 40, '#7a5a30');
  P.ring(HERO_X, 316, 146, 38, '#5a4228');
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x0 = HERO_X + Math.cos(a) * 146, y0 = 316 + Math.sin(a) * 38;
    const x1 = HERO_X + Math.cos(a) * 140, y1 = 316 + Math.sin(a) * 36;
    P.line(x0, y0, x1, y1, i % 3 === 0 ? '#c89448' : '#6a4e2c');
  }
  g.globalAlpha = 1;
  // puddles catching the night sky
  for (const [px, py, rx, ry] of [[118, 346, 12, 3], [306, 338, 9, 2.5], [62, 322, 8, 2], [332, 352, 14, 3]]) {
    P.ell(px, py, rx + 1, ry + 1, '#1a1a2a');
    P.ell(px, py, rx, ry, '#243a56');
    P.hline(px - rx + 3, px + rx - 4, py - 1, '#6f8fb8');
    P.px(px - 2, py, '#d8e4f4'); P.px(px + 1, py, '#a8c0dc');
  }
  // fallen leaves
  for (let i = 0; i < 46; i++) {
    const x = 46 + Math.floor(hash(i, 1, 91) * 350), y = 262 + Math.floor(hash(i, 2, 91) * 92);
    if (Math.hypot((x - HERO_X) / 112, (y - 312) / 30) < 1) continue;
    P.px(x, y, ['#b8642a', '#d8883a', '#8a4a22', '#e0a040'][i & 3]);
    if (i & 1) P.px(x + 1, y, '#7a3e1e');
  }
  // sleeping cat curled beside the left brazier
  const cx = 52, cy = 330;
  P.shadow(cx + 2, cy + 4, 11, 3, 0.4);
  P.ell(cx + 2, cy, 10, 5, '#c8742e');
  P.ell(cx + 1, cy - 1, 8, 3.5, '#e0903e');
  P.ell(cx - 4, cy + 1, 5, 4, '#d8843a');
  P.ell(cx - 7, cy, 4, 3.5, '#e8a04c');
  P.px(cx - 9, cy - 3, '#c8742e'); P.px(cx - 8, cy - 4, '#c8742e'); P.px(cx - 6, cy - 4, '#c8742e'); P.px(cx - 5, cy - 3, '#c8742e');
  P.px(cx - 10, cy - 2, '#f0b090'); P.px(cx - 8, cy - 3, '#f0b090');
  P.rect(cx - 9, cy, 2, 1, '#5a3418'); P.px(cx - 8, cy + 1, '#ffd0c0');
  for (const [dx, dy] of [[-1, -2], [2, -3], [5, -2], [7, 0], [4, 2], [-2, 2], [1, 1]]) P.px(cx + dx, cy + dy, '#a85a20');
}

// Gargoyle crouched on the pier above the arch, with a stone ledge.
function paintGargoyle(g) {
  P.use(g);
  P.rect(0, 134, 44, 4, '#2e2838'); P.rect(0, 134, 44, 1, '#5a5268'); P.rect(0, 137, 44, 1, '#120f1a');
  const bx = 22, by = 134;
  P.ell(bx, by - 8, 11, 8, '#2a2434');
  P.ell(bx - 2, by - 9, 8, 6, '#3a3248');
  P.ell(bx + 1, by - 16, 6, 6, '#342c42');
  P.ell(bx + 1, by - 18, 4, 3, '#443a56');
  P.px(bx - 3, by - 22, '#3a3248'); P.px(bx - 4, by - 25, '#2a2434'); P.px(bx + 4, by - 22, '#3a3248'); P.px(bx + 5, by - 25, '#2a2434'); // horns
  P.rect(bx + 4, by - 15, 4, 2, '#2a2434'); P.px(bx + 7, by - 13, '#2a2434');
  P.px(bx + 3, by - 17, '#ffb050'); P.px(bx + 5, by - 17, '#ffb050');
  // folded wing
  P.ell(bx - 7, by - 12, 5, 7, '#241e30');
  for (let i = 0; i < 4; i++) P.line(bx - 9 + i, by - 17, bx - 4 + i * 1.5, by - 6, '#1a1626');
  P.px(bx - 10, by - 18, '#4a4060'); P.px(bx - 6, by - 20, '#4a4060');
  // claws gripping the ledge + warm rim light from the brazier side
  P.rect(bx - 6, by - 3, 3, 3, '#2a2434'); P.rect(bx + 2, by - 3, 3, 3, '#2a2434'); P.rect(bx + 6, by - 2, 2, 2, '#2a2434');
  P.px(bx + 8, by - 9, '#6a5a70'); P.px(bx + 7, by - 12, '#6a5a70'); P.px(bx + 6, by - 18, '#8a7898');
}

// Dynamic: sky twinkle and shooting star, windmill blades, lake glints, raven, lantern, cat tail.
function drawLife2(g, t) {
  P.use(g);
  // hearth smoke climbing from the village chimneys
  for (const [sx0, sy0] of [[199, 191], [229, 192], [251, 195]]) {
    for (let k = 0; k < 6; k++) {
      const ph = (t * 0.22 + k / 6 + sx0 * 0.01) % 1;
      g.globalAlpha = 0.22 * (1 - ph);
      P.px(sx0 + Math.sin(t * 1.2 + k * 1.5 + sx0) * 2 + ph * 5, sy0 - ph * 22, '#8ea2c4');
    }
  }
  g.globalAlpha = 1;
  // white birds wheeling past the moon
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.05 + i * 0.25) % 1;
    const bx = 150 + ph * 250, by = 70 - Math.sin(ph * Math.PI) * 24 + i * 7 + Math.sin(t * 1.4 + i) * 3;
    const up = Math.sin(t * 7 + i * 1.3) > 0;
    P.px(bx, by, '#d8dcec');
    P.px(bx - 1, by - (up ? 1 : 0), '#d8dcec'); P.px(bx - 2, by - (up ? 2 : 0), '#aab4d0');
    P.px(bx + 1, by - (up ? 1 : 0), '#d8dcec'); P.px(bx + 2, by - (up ? 2 : 0), '#aab4d0');
  }
  // moon rays
  for (let i = 0; i < 5; i++) {
    const a = 2.05 + i * 0.17 + Math.sin(t * 0.3 + i) * 0.03;
    const len = 150 + i * 12;
    g.globalAlpha = 0.035 + 0.02 * Math.sin(t * 0.8 + i * 1.7);
    P.line(242, 58, 242 + Math.cos(a) * len, 58 + Math.sin(a) * len * 0.72, '#a8c8ec', 4);
  }
  g.globalAlpha = 1;
  // twinkling stars
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(hash(i, 11, 5) * 400), y = Math.floor(hash(i, 12, 5) * 110);
    if (Math.hypot(x - 242, y - 58) < 40) continue;
    g.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * (0.9 + hash(i, 13, 5)) + i));
    P.px(x, y, i % 4 === 0 ? '#ffffff' : '#c8d4f0');
    if (i % 7 === 0) { P.px(x - 1, y, '#7a88b0'); P.px(x + 1, y, '#7a88b0'); P.px(x, y - 1, '#7a88b0'); P.px(x, y + 1, '#7a88b0'); }
  }
  g.globalAlpha = 1;
  // shooting star every ~7 s
  const ph = (t % 7) / 0.75;
  if (ph < 1) {
    const sx = 350 - ph * 90, sy = 14 + ph * 52;
    for (let i = 0; i < 12; i++) {
      g.globalAlpha = (1 - i / 12) * Math.sin(ph * Math.PI);
      P.px(sx + i * 1.6, sy - i * 0.9, i < 3 ? '#ffffff' : i < 7 ? '#bfe0ff' : '#6a8ab8');
    }
    g.globalAlpha = 1;
    P.glow(sx, sy, 8, '#cfe6ff', 0.6 * Math.sin(ph * Math.PI));
  }
  // windmill sails
  const [mx, my] = MILL;
  for (let i = 0; i < 4; i++) {
    const a = t * 0.55 + (i * Math.PI) / 2;
    const cx = Math.cos(a), cy = Math.sin(a);
    P.line(mx, my, mx + cx * 15, my + cy * 15, '#3a4a6c', 1);
    P.line(mx + cx * 7, my + cy * 7, mx + cx * 15, my + cy * 15, '#8a9cbe', 3);
    P.line(mx + cx * 7 + cy * 2, my + cy * 7 - cx * 2, mx + cx * 15 + cy * 2, my + cy * 15 - cx * 2, '#5a6c90', 1);
  }
  P.px(mx, my, '#e0c070');
  // village windows flicker and reflect in the lake
  for (const [wx, wy] of VILLAGE_WINDOWS) {
    const a = 0.6 + 0.4 * Math.sin(t * 3 + wx);
    P.glow(wx, wy, 4, '#ffb050', a * 0.55);
    for (let k = 1; k < 5; k++) {
      g.globalAlpha = a * (0.5 - k * 0.09);
      P.px(wx + Math.round(Math.sin(t * 4 + k + wx) * 1.2), wy + 2 + k, '#ffcf7a');
    }
    g.globalAlpha = 1;
  }
  // lake glints
  for (let i = 0; i < 14; i++) {
    const x = 156 + ((i * 37 + t * 6) % 114), y = 203 + ((i * 13) % 10);
    if (Math.sin(t * 2.4 + i * 1.3) > 0.55) P.px(x, y, '#9ab8dc');
  }
  // raven on the balustrade post
  const rx = 138 + (Math.sin(t * 0.5) > 0.96 ? 1 : 0), ry = 192;
  const bob = Math.sin(t * 1.3) > 0.7 ? 1 : 0;
  P.ell(rx, ry - 3, 4, 3, '#0c0a14');
  P.ell(rx + 3, ry - 6 + bob, 2.5, 2.5, '#0c0a14');
  P.px(rx + 6, ry - 6 + bob, '#c89448'); P.px(rx + 6, ry - 5 + bob, '#8a6232');
  P.px(rx + 4, ry - 7 + bob, '#ffe27a');
  P.line(rx - 4, ry - 2, rx - 8, ry + 1, '#0c0a14', 2);
  P.px(rx - 1, ry - 4, '#2a2438'); P.px(rx + 1, ry - 5, '#2a2438');
  if (Math.sin(t * 0.5) > 0.94) { P.px(rx - 2, ry - 8, '#0c0a14'); P.px(rx - 4, ry - 10, '#0c0a14'); P.px(rx, ry - 7, '#0c0a14'); }
  // hanging lantern swaying from the top edge
  const sw = Math.sin(t * 0.9) * 2.5;
  P.line(356, 0, 356 + sw, 56, '#1a1622');
  for (let k = 0; k < 6; k++) P.px(356 + (sw * k) / 6, k * 9.5, '#4a4258');
  const lx = Math.round(356 + sw), ly = 56;
  P.rect(lx - 2, ly, 5, 2, '#2a2434');
  P.rect(lx - 4, ly + 2, 9, 11, '#2a2434');
  P.rect(lx - 2, ly + 3, 5, 9, '#ffcf7a');
  P.rect(lx - 1, ly + 4, 2, 7, '#fff4c8');
  P.rect(lx - 3, ly + 13, 7, 2, '#2a2434');
  P.px(lx, ly + 15, '#4a4258');
  P.glow(lx, ly + 7, 20, '#ffb050', 0.5 + 0.08 * Math.sin(t * 7));
  // cat's tail flicks
  const tail = Math.sin(t * 1.6) * 2;
  P.px(62, 331, '#c8742e'); P.px(63, 330, '#d8843a'); P.px(64, 329 + Math.round(tail * 0.4), '#e0903e'); P.px(65, 327 + Math.round(tail), '#e8a04c'); P.px(66, 325 + Math.round(tail * 1.2), '#f0b060');

  // low mist rolling in front of the pines, glowing where the moon catches it
  for (let i = 0; i < 5; i++) {
    const x = ((i * 150 + t * (5 + i * 0.7)) % 820) - 120;
    g.globalAlpha = 0.13 + 0.03 * Math.sin(t * 0.7 + i);
    P.ell(x, 210 + (i % 2) * 3, 74, 5, '#8ea6cc');
    P.ell(x + 28, 207 + (i % 2) * 3, 40, 3, '#b6c8e6');
  }
  // thin wisps curling across the terrace flagstones
  for (let i = 0; i < 4; i++) {
    const x = ((i * 190 + t * 9) % 860) - 130;
    g.globalAlpha = 0.07;
    P.ell(x, 262 + i * 14, 66, 4, '#b0b8d8');
  }
  g.globalAlpha = 1;
}

// The outpost armorer at his workbench on the left terrace: 2x the overworld sprite so the
// hammer, breastplate and sparks read from across the plaza.
function drawSmithy(g, t) {
  P.use(g);
  P.glow(148, 274, 40, '#ff9a4a', 0.12 + 0.05 * Math.sin(t * 6.6));
  g.save();
  g.scale(2, 2);
  drawNPC(g, 58, 145, { t: t + 3, face: 1, walk: -1 }, 'armorer');
  g.restore();
  P.use(g);
}

// Rune ticks inlaid in the dais breathing with firelight.
function drawDaisRunes(g, t) {
  P.use(g);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + Math.sin(t * 0.4) * 0.06;
    const k = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + i * 0.9));
    const rx = Math.cos(a), ry = Math.sin(a);
    g.globalAlpha = 0.35 + 0.5 * k;
    P.px(HERO_X + rx * 71 - 1, 302 + ry * 16, i % 2 ? '#ffd27a' : '#ff9a3a');
    P.px(HERO_X + rx * 71, 302 + ry * 16, '#ffe6a8');
    if (i % 4 === 0) P.glow(HERO_X + rx * 71, 302 + ry * 16, 6, '#ff9a3a', 0.4 * k);
  }
  g.globalAlpha = 1;
}


// --- backdrop layers -------------------------------------------------------------------------

function paintSky(g) {
  const W = 640;
  const sky = ['#05070f', '#0a1022', '#111d38', '#1b2d4e', '#294262', '#3c5672', '#5a6e80', '#7d7f84'];
  for (let y = 0; y < 214; y++) {
    const f = Math.min(0.999, y / 214) * (sky.length - 1);
    const i = Math.floor(f);
    P.hline(0, W - 1, y, mix(sky[i], sky[i + 1], f - i));
  }
  for (let y = 176; y < 214; y++) {
    g.globalAlpha = 0.3 * (1 - Math.abs(y - 196) / 22);
    P.hline(0, W - 1, y, '#c8845a');
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 170; i++) {
    const x = Math.floor(hash(i, 1, 21) * W), y = Math.floor(hash(i, 2, 21) * 150);
    const b = hash(i, 3, 21);
    P.px(x, y, b > 0.86 ? '#ffffff' : b > 0.5 ? '#cfd8f0' : '#7a88b0');
    if (b > 0.93) { P.px(x + 1, y, '#aab8e0'); P.px(x, y + 1, '#aab8e0'); }
  }
  // cloud banks sit behind the moon so its disc stays whole; a soft wisp veils its foot
  const cloud = (cx, cy, w, seed, col, hi, alpha = 0.5) => {
    for (let i = 0; i < 16; i++) {
      const x = cx + (hash(i, seed, 1) - 0.5) * w;
      const arch = Math.sin(((x - cx) / w + 0.5) * Math.PI);
      const y = cy + (hash(i, seed, 2) - 0.5) * 10 - arch * 7;
      const rx = 14 + hash(i, seed, 3) * 24, ry = 4 + hash(i, seed, 4) * 5;
      g.globalAlpha = alpha;
      P.ell(x, y, rx, ry, col);
      g.globalAlpha = alpha * 0.6;
      P.ell(x, y - 2, rx * 0.8, ry * 0.55, hi);
    }
    g.globalAlpha = 1;
  };
  cloud(78, 42, 190, 31, '#1a2740', '#3c5878');
  cloud(458, 26, 230, 47, '#16223a', '#2e4868');
  cloud(70, 96, 190, 53, '#20304a', '#4a6888');
  cloud(470, 70, 200, 61, '#1c2a44', '#3a5878');
  cloud(250, 104, 220, 67, '#22334e', '#4e6c8c');
  // thin cloud wisps drifting below the moon
  cloud(210, 86, 120, 71, '#2a3d5c', '#4e6c8c', 0.36);
  cloud(286, 96, 110, 73, '#253654', '#44607e', 0.32);
  // moon with halo and craters
  const mx = 242, my = 58, mr = 34;
  for (let r = mr + 22; r > mr; r -= 2) { g.globalAlpha = 0.055; P.ell(mx, my, r, r, '#8fb8e0'); }
  g.globalAlpha = 1;
  P.ell(mx, my, mr, mr, '#c8c4a8');
  P.ell(mx, my, mr - 1, mr - 1, '#e8e4cc');
  P.ell(mx - 3, my - 3, mr - 6, mr - 6, '#f8f4de');
  P.ell(mx - 9, my - 10, 9, 7, '#fffbe8');
  for (const [cx, cy, cr] of [[-12, -4, 6], [8, 6, 8], [-3, 14, 5], [15, -12, 4], [-19, 10, 3], [2, -16, 4]]) {
    P.ell(mx + cx, my + cy, cr, cr, '#d4d0b6');
    P.ell(mx + cx - 1, my + cy - 1, cr - 1, cr - 1, '#e2dec4');
    P.ell(mx + cx + 1, my + cy + 1, cr - 2, cr - 2, '#c8c4aa');
  }
}

function paintMountains(g) {
  const W = 640;
  const range = (baseY, peaks, col, light, dark, snowLine) => {
    for (let x = 0; x < W; x++) {
      let h = 0, side = 1;
      for (const [px, ph, pw] of peaks) {
        const d = Math.abs(x - px);
        if (d < pw) {
          const v = ph * Math.pow(1 - d / pw, 1.2) + noise(x / 9, 0, 4) * 5;
          if (v > h) { h = v; side = x < px ? -1 : 1; }
        }
      }
      h = Math.round(h);
      if (h < 2) continue;
      const y0 = baseY - h;
      const snow = snowLine && h > snowLine ? Math.round((h - snowLine) * 0.55) + 2 : 0;
      for (let y = y0; y < baseY; y++) {
        const k = (y - y0) / h;
        let c = side < 0 ? mix(light, col, k) : mix(col, dark, k);
        if (snow && y < y0 + snow) c = side < 0 ? '#f0f4f8' : '#b8c8dc';
        P.px(x, y, c);
      }
    }
  };
  range(202, [[36, 92, 96], [118, 74, 84], [196, 52, 70], [470, 84, 96], [566, 104, 104], [628, 72, 70]], '#4a5f80', '#8aa2c4', '#33455f', 62);
  range(208, [[0, 56, 76], [86, 42, 62], [430, 54, 76], [520, 66, 84], [610, 48, 66]], '#2c3c58', '#465e82', '#1e2a40', 0);
  for (let y = 186; y < 212; y++) {
    g.globalAlpha = 0.16 * Math.sin(((y - 186) / 26) * Math.PI);
    P.hline(0, W - 1, y, '#8aa0b8');
  }
  g.globalAlpha = 1;
}

function paintCastle(g) {
  const cx = 350, base = 204;
  // rock outcrop
  for (let x = cx - 74; x <= cx + 74; x++) {
    const h = Math.round(8 + 16 * Math.cos(((x - cx) / 74) * Math.PI * 0.5) + noise(x / 7, 1, 13) * 5);
    for (let y = base - h; y < base + 4; y++) P.px(x, y, y < base - h + 2 ? '#2a3550' : mix('#1a2238', '#0f1526', (y - (base - h)) / (h + 4)));
  }
  const wall = (x0, x1, top, body, hi, lo) => {
    P.rect(x0, top, x1 - x0, base - top, body);
    P.rect(x0, top, 1, base - top, hi);
    P.rect(x1 - 1, top, 1, base - top, lo);
    P.rect(x0, top, x1 - x0, 1, hi);
  };
  const roof = (x0, x1, top, h, c, hi, lo) => {
    const mid = Math.round((x0 + x1) / 2), half = Math.ceil((x1 - x0) / 2);
    for (let i = 0; i < h; i++) {
      const w = Math.max(1, Math.round(half * (1 - i / h)));
      P.hline(mid - w, mid - 1, top - i, hi);
      P.hline(mid, mid + w, top - i, c);
      P.px(mid + w, top - i, lo);
    }
    P.vline(mid, top - h - 4, top - h, '#8a94b0');
    P.px(mid, top - h - 5, '#c8d0e8');
  };
  const win = (x, y, w = 2, h = 3) => {
    P.rect(x, y, w, h, '#ffb45a');
    P.rect(x, y, w, 1, '#ffe2a8');
    P.px(x + Math.floor(w / 2), y + 1, '#8a4a1e');
  };
  // viaduct carrying the road from the castle to the western hills, lit by small torches
  {
    const y0 = 188, y1 = 206;
    for (const px of [226, 246, 266, 286]) {
      P.rect(px, y0 + 2, 4, y1 - y0 - 2, '#1c2742');
      P.rect(px, y0 + 2, 1, y1 - y0 - 2, '#36486a');
    }
    P.rect(222, y0, 76, 3, '#243150');
    P.rect(222, y0, 76, 1, '#40547a');
    for (let x = 222; x < 298; x += 4) P.rect(x, y0 - 3, 2, 3, '#2a3856');
    for (const ax of [235, 255, 275]) P.arc(ax, y1, 8, 13, Math.PI, 0, '#141d34', 2);
    for (const tx of [246, 266, 286]) { P.px(tx + 1, y0 - 3, '#ffb45a'); P.px(tx + 1, y0 - 4, '#ffe2a8'); }
  }
  // town roofs crowding behind the curtain wall
  const gable = (x0, x1, top, h, c, hi) => {
    const mid = Math.round((x0 + x1) / 2);
    for (let i = 0; i < h; i++) {
      const w = Math.round(((x1 - x0) / 2) * (1 - i / h));
      P.hline(mid - w, mid - 1, top - i, hi);
      P.hline(mid, mid + w, top - i, c);
    }
  };
  for (const [hx, hw, hh, rc] of [[cx - 55, 12, 13, '#26304e'], [cx - 41, 10, 17, '#2a3454'], [cx + 27, 13, 15, '#243050'], [cx + 39, 11, 18, '#2c3758'], [cx + 12, 10, 13, '#222c48']]) {
    wall(hx, hx + hw, base - 16 - hh, '#1c2540', '#33425f', '#12182a');
    gable(hx - 1, hx + hw + 1, base - 16 - hh, 7, rc, '#3c5074');
    win(hx + 3, base - 16 - hh + 5, 2, 3);
  }
  // curtain wall with crenellations
  wall(cx - 58, cx + 58, base - 16, '#1f2740', '#36445f', '#141a2c');
  for (let x = cx - 58; x < cx + 58; x += 6) P.rect(x, base - 19, 3, 3, '#243050');
  for (let x = cx - 46; x < cx + 48; x += 14) win(x, base - 11, 2, 3);
  // flanking towers
  for (const [tx, th, rw, rh] of [[cx - 60, 54, 16, 24], [cx + 52, 62, 18, 28], [cx - 36, 46, 12, 20], [cx + 28, 50, 12, 22]]) {
    wall(tx, tx + rw, base - th, '#232c46', '#40506e', '#151b2e');
    roof(tx - 2, tx + rw + 2, base - th, rh, '#1a2238', '#3a4c6c', '#101626');
    for (let k = 0; k < 4; k++) win(tx + Math.floor(rw / 2) - 1, base - th + 6 + k * 9, 2, 4);
  }
  // central keep and its tall spire
  wall(cx - 14, cx + 14, base - 90, '#202a44', '#3c4c6a', '#141a2c');
  P.rect(cx - 14, base - 90, 1, 90, '#4a5c7e');
  for (let k = 0; k < 3; k++) win(cx - 10 + k * 8, base - 86, 2, 4);
  roof(cx - 18, cx + 18, base - 90, 36, '#1c253e', '#3e5070', '#111828');
  // side pinnacles hugging the keep
  for (const sx of [cx - 19, cx + 13]) {
    wall(sx, sx + 6, base - 76, '#1e2740', '#34435e', '#121828');
    roof(sx - 1, sx + 7, base - 76, 18, '#182036', '#34486a', '#0e1422');
  }
  // a slender stair turret climbing past the main roof
  wall(cx + 2, cx + 8, base - 106, '#24304c', '#40506e', '#151b2e');
  roof(cx + 1, cx + 9, base - 106, 16, '#1a2238', '#3a4c6c', '#101626');
  win(cx + 4, base - 98, 2, 4); win(cx + 4, base - 88, 2, 4);
  // rose window
  const ry = base - 70;
  P.ell(cx, ry, 9, 9, '#2a1a16');
  P.ell(cx, ry, 8, 8, '#ff8a3a');
  P.ell(cx, ry, 5, 5, '#ffd98a');
  P.ell(cx, ry, 2, 2, '#fff4c8');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    P.line(cx + Math.cos(a) * 2, ry + Math.sin(a) * 2, cx + Math.cos(a) * 8, ry + Math.sin(a) * 8, '#5a2a14');
  }
  for (const [wx, wy] of [[-9, -46], [5, -46], [-9, -34], [5, -34], [-9, -22], [5, -22], [-2, -13]]) win(cx + wx, base + wy, 2, 4);
  // buttresses
  for (const [x0, x1] of [[cx - 30, cx - 14], [cx + 14, cx + 30]]) {
    P.line(x0, base - 40, x1, base - 54, '#1a2238', 2);
    P.line(x0, base - 40, x1, base - 54, '#2c3a56');
    P.line(x0, base - 30, x1, base - 40, '#182034', 2);
  }
  // pennant on the spire
  const py0 = base - 90 - 36 - 4;
  P.rect(cx, py0 - 2, 1, 8, '#8a94b0');
  P.rect(cx + 1, py0 - 1, 6, 3, '#a8241e');
  P.px(cx + 1, py0 - 1, '#d8462a');
  P.px(cx + 5, py0, '#e8543a');
  // the glowing Cinder Gate at the castle's heart
  drawGateArch(g, cx, base, '#6fd8ff', '#4e5c78');
}

function paintPines(g) {
  const pine = (x, base, h, col, hi) => {
    for (let i = 0; i < h; i++) {
      let w = Math.round((i / h) * h * 0.36);
      if (i % 4 === 3) w = Math.max(1, w - 1);
      P.hline(x - w, x + w, base - h + i, i % 4 === 0 ? hi : col);
    }
    P.vline(x, base, base + 2, '#10172a');
  };
  for (let i = 0; i < 96; i++) {
    const x = Math.floor(hash(i, 1, 31) * 640);
    if (x > 268 && x < 436) continue;
    const h = 10 + Math.floor(hash(i, 2, 31) * 14);
    const base = 209 + Math.floor(hash(i, 3, 31) * 4);
    const far = hash(i, 4, 31) > 0.5;
    pine(x, base, h, far ? '#16203a' : '#1a2840', far ? '#22304c' : '#2c4058');
  }
  for (const [x, h] of [[60, 34], [86, 28], [140, 30], [430, 30], [466, 36], [500, 26]]) pine(x, 214, h, '#142036', '#263a52');
}

function paintTerrace(g) {
  const W = 640;
  for (let y = 214; y < 360; y++) {
    const k = (y - 214) / 146;
    P.hline(0, W - 1, y, mix('#3a3442', '#2a2532', k));
  }
  // balustrade along the terrace edge
  P.rect(42, 206, W - 42, 4, '#3c3646');
  P.rect(42, 206, W - 42, 1, '#6a6076');
  P.rect(42, 209, W - 42, 1, '#191521');
  for (let x = 46; x < W; x += 18) {
    if (x > 270 && x < 428) continue; // open view to the castle gate
    P.rect(x, 196, 5, 12, '#332d3e');
    P.rect(x, 196, 5, 1, '#5a5268');
    P.rect(x, 196, 1, 12, '#4a4356');
    P.rect(x + 4, 196, 1, 12, '#1e1a28');
    P.rect(x - 2, 192, 9, 4, '#2e2838');
    P.rect(x - 2, 192, 9, 1, '#5a5268');
  }
  // stone sentinels standing on the balustrade posts, framing the view of the castle
  const sentinel = (x, y) => {
    P.rect(x - 3, y - 1, 7, 1, '#181420');
    P.ell(x, y - 6, 3, 4, '#2a2434'); P.ell(x - 1, y - 7, 2, 3, '#3c3550');
    P.ell(x, y - 11, 2, 2, '#3a3248');
    P.rect(x - 1, y - 13, 3, 1, '#443a56'); P.px(x, y - 14, '#514468');
    P.vline(x + 4, y - 13, y - 1, '#3a3248'); P.px(x + 4, y - 15, '#77688f'); P.line(x + 3, y - 13, x + 5, y - 15, '#4a4060');
    P.px(x + 1, y - 11, '#ffb45a');
  };
  for (const sx of [226, 262]) sentinel(sx, 192);
  // flagstones in perspective
  let y = 216, row = 0;
  while (y < 360) {
    const rh = 6 + row * 1.25;
    const sw = 24 + row * 2.4;
    const off = (row % 2) * sw * 0.5;
    for (let x = -sw; x < W + sw; x += sw) {
      const x0 = Math.round(x + off), x1 = Math.round(x + off + sw);
      const a = Math.max(0, x0), b = Math.min(W - 1, x1 - 1);
      if (a > b) continue;
      const tone = hash(Math.round(x), row, 17);
      const top = mix('#3e3746', '#50485a', tone), body = mix('#342e3d', '#423b4c', tone);
      const yy = Math.round(y), yb = Math.min(360, Math.round(y + rh));
      P.hline(a, b, yy, top);
      for (let py = yy + 1; py < yb; py++) P.hline(a, b, py, py === yb - 1 ? '#1c1826' : body);
      P.vline(x0, yy, yb - 1, '#1c1826');
      if (hash(row, Math.round(x), 19) > 0.7) {
        const mx = a + 2 + Math.floor(hash(row, x0, 23) * Math.max(1, b - a - 4));
        P.px(mx, yy, '#3e6042'); P.px(mx + 1, yy, '#2e4a34'); P.px(mx + 2, yy + 1, '#56804a');
      }
      if (hash(row, x0, 29) > 0.84) {
        const cy = yy + Math.floor(rh * 0.5);
        P.line(a + 3, cy, a + Math.min(b - a - 3, 10), cy + 1, '#241f2e');
      }
    }
    y += rh; row++;
  }
  // warm pools of firelight on the flagstones below each brazier, and a cooler moon wash on the dais
  for (const bx of BRAZIERS) {
    for (let r = 96; r > 12; r -= 8) {
      g.globalAlpha = 0.04;
      P.ell(bx, 300, r, r * 0.36, '#ff8a3a');
    }
  }
  for (let r = 150; r > 20; r -= 10) {
    g.globalAlpha = 0.018;
    P.ell(HERO_X, 308, r, r * 0.32, '#8fb4e8');
  }
  g.globalAlpha = 1;
}

function paintDais(g) {
  const cx = HERO_X;
  const step = (cy, rx, ry, h, top, side, rim) => {
    P.ell(cx, cy + h, rx, ry, '#16121e');
    P.rect(cx - rx, cy, rx * 2, h, side);
    P.ell(cx, cy, rx, ry, top);
    P.arc(cx, cy, rx, ry, 0.15, Math.PI - 0.15, rim);
    for (let x = cx - rx + 14; x < cx + rx - 8; x += 22) {
      const dy = Math.round(ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2)));
      P.vline(x, cy + dy + 1, cy + h - 1, '#120f1a');
    }
  };
  step(326, 128, 30, 10, '#3e3648', '#231d2e', '#5e5470');
  step(314, 112, 26, 9, '#483f52', '#2a2336', '#6c607e');
  step(302, 94, 22, 8, '#3c3448', '#221c2e', '#8a6a4c');
  // rune rings and ticks on the top face
  P.ring(cx, 302, 84, 19, '#c88a3c');
  P.ring(cx, 302, 80, 18, '#8a6232');
  P.ring(cx, 302, 62, 14, '#a87a40');
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    P.line(cx + ca * 64, 302 + sa * 14.5, cx + ca * 78, 302 + sa * 17.5, i % 2 ? '#e8b860' : '#8a6232');
  }
  // central diamond emblem
  for (let d = -8; d <= 8; d++) {
    const w = 8 - Math.abs(d);
    P.rect(cx - Math.round(w * 2.2), 302 + d, Math.round(w * 4.4) + 1, 1, Math.abs(d) < 2 ? '#d8a050' : '#a87a40');
  }
  P.ring(cx, 302, 48, 11, '#b8843c');
  for (const x of BRAZIERS) brazier(g, x, 300);
}

function brazier(g, x, base) {
  P.ell(x, base, 22, 5, '#0e0b12');
  P.rect(x - 16, base - 7, 32, 7, '#453628');
  P.rect(x - 16, base - 7, 32, 1, '#7a6450');
  P.rect(x - 12, base - 11, 24, 4, '#5a4636');
  P.rect(x - 12, base - 11, 24, 1, '#8a6e52');
  P.rect(x - 6, base - 48, 12, 37, '#6a5442');
  P.rect(x - 6, base - 48, 2, 37, '#a88a62');
  P.rect(x - 6, base - 48, 1, 37, '#c8a878');
  P.rect(x + 4, base - 48, 2, 37, '#3a2c24');
  P.rect(x - 9, base - 54, 18, 6, '#8a6e52');
  P.rect(x - 9, base - 54, 18, 1, '#d0aa78');
  P.rect(x - 9, base - 49, 18, 1, '#3a2c24');
  for (let dy = 0; dy < 9; dy++) {
    const w = 22 - dy * 1.7;
    P.rect(x - w, base - 63 + dy, w * 2, 1, mix('#a07a4c', '#44301f', dy / 8));
  }
  P.rect(x - 25, base - 64, 50, 2, '#e8b860');
  P.rect(x - 25, base - 64, 50, 1, '#fff0c0');
  P.rect(x - 25, base - 62, 50, 1, '#6a4a2a');
  P.rect(x - 16, base - 65, 32, 2, '#3a1c12');
  P.rect(x - 10, base - 66, 20, 1, '#a83a1a');
  P.rect(x - 28, base - 62, 3, 4, '#b89058');
  P.rect(x + 25, base - 62, 3, 4, '#8a6a3c');
}

function paintForeground(g) {
  const W = 640, H = 360;
  // left stone pier
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < 44; x++) {
      const row = Math.floor(y / 18), off = (row % 2) * 13;
      const bx = (x + off) % 26, by = y % 18;
      let c = mix('#221d2c', '#2e2838', hash(x >> 2, row, 9));
      if (by === 0 || bx === 0) c = '#110e19';
      else if (by === 1) c = '#3a3348';
      else if (by === 2) c = '#2c2638';
      if (x === 0) c = '#14111c';
      if (x === 41) c = '#0e0b15';
      if (x === 42) c = '#3e3850';
      if (x === 43) c = '#1a1624';
      P.px(x, y, c);
    }
  }
  for (const my of [128, 300]) {
    P.rect(0, my, 52, 4, '#3a3448'); P.rect(0, my, 52, 1, '#5e5672'); P.rect(0, my + 3, 52, 1, '#120f1a');
    P.rect(0, my + 4, 46, 3, '#2a2436'); P.rect(0, my + 6, 46, 1, '#0e0b15');
  }
  // sweeping arch from the pier to the top edge
  for (let a = Math.PI; a <= Math.PI * 1.5; a += 0.004) {
    for (let r = 160; r <= 190; r++) {
      const x = Math.round(210 + Math.cos(a) * r), y = Math.round(190 + Math.sin(a) * r);
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const k = (r - 160) / 30;
      let c = k < 0.14 ? '#0e0b15' : k < 0.3 ? '#443c54' : k < 0.78 ? mix('#2c2638', '#211c2c', (k - 0.3) / 0.48) : '#15111d';
      if (Math.floor((a - Math.PI) / 0.11) !== Math.floor((a + 0.004 - Math.PI) / 0.11)) c = '#0f0c17';
      P.px(x, y, c);
    }
  }
  // right-hand stone wall (mostly behind the sheet)
  for (let y = 0; y < H; y++) {
    for (let x = 432; x < W; x++) {
      const row = Math.floor(y / 20), off = (row % 2) * 15;
      const bx = (x + off) % 30, by = y % 20;
      let c = mix('#191624', '#231f30', hash(x >> 2, row, 11));
      if (by === 0 || bx === 0) c = '#0d0b14';
      else if (by === 1) c = '#2e2a3e';
      P.px(x, y, c);
    }
  }
  P.rect(432, 0, 2, H, '#3a3450'); P.rect(434, 0, 2, H, '#0e0b15');
  // vines on the pier
  for (let i = 0; i < 46; i++) {
    const vy = Math.floor(hash(i, 1, 41) * 360);
    const vx = 30 + Math.floor(hash(i, 2, 41) * 22);
    const len = 4 + Math.floor(hash(i, 3, 41) * 12);
    for (let k = 0; k < len; k++) P.px(vx + Math.round(Math.sin(k * 0.7 + i) * 2), vy + k, k % 3 ? '#2e5a3a' : '#4a8a4a');
    P.px(vx - 1, vy + 2, '#5a9a52'); P.px(vx + 2, vy + 4, '#6aaa5a'); P.px(vx, vy + 1, '#1e3c28');
  }
  // crimson banner with a golden sun
  P.rect(52, 110, 52, 3, '#6a4a2a'); P.rect(52, 110, 52, 1, '#b08a58'); P.px(52, 113, '#e8b860'); P.px(103, 113, '#e8b860');
  for (let x = 60; x <= 96; x++) {
    const t = (x - 60) / 36;
    const cut = Math.abs(t - 0.5) * 2 * 14;
    const y1 = 166 - Math.round(14 - cut);
    for (let y = 114; y <= y1; y++) {
      let c = mix('#b82a20', '#8a1c1a', t);
      if (t < 0.12) c = '#d8462a';
      if (t > 0.86) c = '#641214';
      if (y === y1) c = '#4a0e10';
      P.px(x, y, c);
    }
    P.px(x, 114, '#e8b860'); P.px(x, 115, '#a87a40');
  }
  const ex = 78, ey = 136;
  P.ell(ex, ey, 7, 7, '#8a5a22');
  P.ell(ex, ey, 6, 6, '#e8b860');
  P.ell(ex, ey - 1, 5, 5, '#ffe8a0');
  P.ell(ex, ey, 3, 3, '#c88a3c');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    P.line(ex + Math.cos(a) * 8, ey + Math.sin(a) * 8, ex + Math.cos(a) * 12, ey + Math.sin(a) * 12, i % 2 ? '#ffe8a0' : '#e8b860');
  }
  P.rect(66, 150, 24, 1, '#e8b860'); P.rect(70, 154, 16, 1, '#c89448');
}

// Dark broad-leaf plants creeping in over the bottom corners of the frame.
function paintFoliage(g) {
  P.use(g);
  const leaf = (x0, y0, ang, len, col, hi) => {
    for (let i = 0; i < len; i++) {
      const k = i / len, w = Math.max(1, Math.round(Math.sin(k * Math.PI) * 4 + 0.5));
      const x = x0 + Math.cos(ang) * i, y = y0 + Math.sin(ang) * i + k * k * 6;
      P.rect(x - w / 2, y - 1, w, 3, col);
      P.px(x - w / 2, y - 1, hi);
      P.px(x, y + 1, '#0e1a14');
    }
    P.px(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len + 6, hi);
  };
  const fern = (bx, by, seed, n, len) => {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.12 + 0.76 * hash(i, seed, 5));
      const l = len * (0.6 + hash(i, seed, 6) * 0.55);
      leaf(bx + (hash(i, seed, 7) - 0.5) * 16, by, a, l, i % 2 ? '#152a1e' : '#1c3626', i % 3 ? '#2c5638' : '#3e7246');
    }
  };
  fern(10, 358, 3, 9, 42); fern(44, 362, 9, 7, 30); fern(86, 364, 15, 5, 16);
  fern(424, 362, 21, 8, 34); fern(438, 350, 27, 6, 26);
  // a few night-blooming bellflowers catching the moon
  for (const [fx, fy] of [[22, 330], [36, 344], [58, 350], [430, 340], [18, 352]]) {
    P.px(fx, fy, '#7fa8e8'); P.px(fx + 1, fy, '#c8dcff'); P.px(fx, fy + 1, '#3e5a9a'); P.px(fx, fy - 1, '#3e7044');
  }
}

function paintVignette(g) {
  for (let y = 0; y < 360; y++) {
    for (let x = 0; x < 640; x++) {
      const d = Math.hypot((x - 230) / 400, (y - 190) / 250);
      if (d > 0.8) {
        g.globalAlpha = Math.min(0.62, (d - 0.8) * 1.5);
        P.px(x, y, '#05040a');
      }
    }
  }
  g.globalAlpha = 1;
}

function drawFlame(g, x, y, t, seed = 0) {
  P.use(g);
  P.ell(x, y + 2, 15, 4, '#7a3a14');
  for (let i = 0; i < 7; i++) {
    const ph = (t * (1.5 + (i % 3) * 0.25) + i * 0.31 + seed) % 1;
    const fx = x + Math.sin(t * 4.2 + i * 1.9 + seed) * (7 - ph * 5);
    const fy = y - ph * 30;
    const r = (1 - ph) * 8 + 1;
    P.ell(fx, fy, r * 0.75, r * 1.25, ph < 0.3 ? '#ffd870' : ph < 0.6 ? '#ff9a3a' : '#e8541e');
  }
  P.ell(x, y - 3, 11, 6, '#ffb84a');
  P.ell(x, y - 3, 6, 4, '#fff0b0');
}
