// Generated UI textures injected as CSS custom properties (border-image frames, sockets, slabs).
import { dataURL } from '../render/sprite.js';
import { Painter, mix, shade } from '../render/pixel.js';
import { hash } from '../core/math.js';

const P = new Painter();

// Ornate 72x72 panel frame (slice 18): dark leather, double brass rail, gold corner flourishes.
function frame(g) {
  P.use(g);
  const s = 72;
  P.rect(0, 0, s, s, '#0a080c');
  P.rect(3, 3, s - 6, s - 6, '#2e2226');
  for (let y = 3; y < s - 3; y++)
    for (let x = 3; x < s - 3; x++) P.px(x, y, mix('#261c20', '#3a2c30', hash(x >> 1, y, 5)));
  // outer brass rail
  P.rect(1, 1, s - 2, 1, '#e0b068'); P.rect(1, 2, s - 2, 1, '#a87a40');
  P.rect(1, s - 3, s - 2, 1, '#6a4c2a'); P.rect(1, s - 2, s - 2, 1, '#8a6232');
  P.rect(1, 1, 1, s - 2, '#d0a05c'); P.rect(2, 1, 1, s - 2, '#8a6a3c');
  P.rect(s - 3, 1, 1, s - 2, '#7a5a32'); P.rect(s - 2, 1, 1, s - 2, '#5c4226');
  // inner brass rail
  P.rect(7, 7, s - 14, 1, '#c89a58'); P.rect(7, 8, s - 14, 1, '#6e5230');
  P.rect(7, s - 9, s - 14, 1, '#5a4228'); P.rect(7, s - 8, s - 14, 1, '#8a6a3c');
  P.rect(7, 7, 1, s - 14, '#b98d4e'); P.rect(8, 7, 1, s - 14, '#6e5230');
  P.rect(s - 9, 7, 1, s - 14, '#5a4228'); P.rect(s - 8, 7, 1, s - 14, '#8a6a3c');
  // inner shadow fading into the panel weave
  P.rect(9, 9, s - 18, 3, '#0d0a0f');
  P.rect(9, 12, s - 18, 3, '#120e15');
  P.rect(9, 15, s - 18, s - 24, '#151017');
  P.rect(9, 9, 3, s - 18, '#0d0a0f');
  P.rect(12, 9, 3, s - 18, '#120e15');
  P.rect(s - 12, 9, 3, s - 18, '#0f0c12');
  P.rect(s - 15, 9, 3, s - 18, '#120e15');
  P.rect(9, s - 12, s - 18, 3, '#0f0c12');
  P.rect(9, s - 15, s - 18, 3, '#120e15');
  // gold corner flourishes (kept inside the 18px corner slices)
  for (const [ox, oy, sx, sy] of [[0, 0, 1, 1], [s, 0, -1, 1], [0, s, 1, -1], [s, s, -1, -1]]) {
    const R = (x, y, w, h, c) => P.rect(sx > 0 ? ox + x : ox - x - w, sy > 0 ? oy + y : oy - y - h, w, h, c);
    R(4, 4, 6, 1, '#f0c478'); R(4, 4, 1, 6, '#f0c478');
    R(4, 5, 5, 1, '#b98d4e'); R(5, 4, 1, 5, '#b98d4e');
    R(4, 9, 2, 1, '#6e5230'); R(9, 4, 1, 2, '#6e5230');
    R(11, 9, 1, 1, '#a87a40'); R(10, 10, 3, 1, '#c89a58'); R(11, 10, 1, 1, '#fff0c0');
    R(9, 11, 5, 1, '#a87a40'); R(10, 11, 3, 1, '#e8b860'); R(11, 11, 1, 1, '#fff6d0');
    R(10, 12, 3, 1, '#c89a58'); R(11, 12, 1, 1, '#ffe8a8');
    R(11, 13, 1, 1, '#a87a40');
    R(13, 3, 2, 1, '#6e5230'); R(3, 13, 1, 2, '#6e5230');
  }
  g.clearRect(18, 18, s - 36, s - 36);
}

// 42x42 action socket (slice 14): bevelled ring with corner rivets.
function socket(g, gold) {
  P.use(g);
  const s = 42;
  const a = gold ? '#e8b85a' : '#7a6a58', b = gold ? '#7a4c1c' : '#241c20', hi = gold ? '#fff0b0' : '#a89880', lo = gold ? '#5a3410' : '#120e14';
  P.rect(0, 0, s, s, '#0a080c');
  P.rect(1, 1, s - 2, s - 2, b);
  P.rect(1, 1, s - 2, 2, a);
  P.rect(1, 1, 2, s - 2, a);
  P.rect(1, 1, s - 2, 1, hi);
  P.rect(1, 1, 1, s - 2, hi);
  P.rect(2, s - 3, s - 4, 1, lo);
  P.rect(s - 3, 2, 1, s - 4, lo);
  P.rect(3, 3, s - 6, s - 6, '#0c0a10');
  for (const [x, y] of [[4, 4], [s - 6, 4], [4, s - 6], [s - 6, s - 6]]) P.rect(x, y, 2, 2, hi);
  g.clearRect(14, 14, s - 28, s - 28);
}

function brass(g) {
  P.use(g);
  const s = 21;
  P.rect(0, 0, s, s, '#1a120c');
  P.rect(1, 1, s - 2, s - 2, '#b89058');
  P.rect(1, 1, s - 2, 1, '#f4d49c');
  P.rect(1, 1, 1, s - 2, '#e6bc7c');
  P.rect(1, s - 2, s - 2, 1, '#6a4a26');
  P.rect(s - 2, 1, 1, s - 2, '#7a562c');
  P.rect(3, 3, s - 6, s - 6, '#221812');
  g.clearRect(7, 7, s - 14, s - 14);
}

function firegold(g) {
  P.use(g);
  const s = 21;
  P.rect(0, 0, s, s, '#3a120a');
  P.rect(1, 1, s - 2, s - 2, '#f0b25a');
  P.rect(1, 1, s - 2, 1, '#fff6c0');
  P.rect(1, 1, 1, s - 2, '#ffdc90');
  P.rect(2, 2, s - 4, s - 4, '#8a3418');
  P.rect(3, 3, s - 6, s - 6, '#d2702a');
  P.rect(3, 3, s - 6, 1, '#ff9a4a');
  for (const [x, y] of [[2, 2], [s - 4, 2], [2, s - 4], [s - 4, s - 4]]) P.rect(x, y, 2, 2, '#fff6c0');
  g.clearRect(7, 7, s - 14, s - 14);
}

function slab(g) {
  P.use(g);
  for (let y = 0; y < 33; y++)
    for (let x = 0; x < 112; x++) P.px(x, y, mix('#18141a', '#2a2226', hash(x >> 1, y >> 1, 7) * 0.9));
  for (let x = 0; x < 112; x += 28) { P.vline(x, 0, 32, '#0f0c11'); P.vline(x + 1, 0, 32, '#2c2428'); }
  P.hline(0, 111, 0, '#30272b');
  P.hline(0, 111, 32, '#120f14');
}

function weave(g) {
  P.use(g);
  for (let y = 0; y < 86; y++)
    for (let x = 0; x < 118; x++) P.px(x, y, mix('#0d0a12', '#1a1522', hash(x, y, 3) * 0.55 + (((x + y) & 3) === 0 ? 0.1 : 0)));
}

function nameplate(g) {
  P.use(g);
  for (let y = 0; y < 24; y++) P.hline(0, 79, y, mix('#1d1620', '#0f0c12', y / 23));
  P.rect(0, 0, 80, 1, '#7a5a36');
  P.rect(1, 1, 78, 1, '#3a2c24');
  P.rect(0, 23, 80, 1, '#3a2a1c');
}

// Crimson swallow-tail ribbon with gold trim, stretched behind panel titles.
function ribbon(g) {
  P.use(g);
  const W = 240, H = 56, top = 4, bot = 51, notch = 18;
  for (let x = 0; x < W; x++) {
    const tail = x < notch ? notch - x : x > W - 1 - notch ? x - (W - 1 - notch) : 0;
    const parts = tail ? [[top, 27 - tail], [28 + tail, bot]] : [[top, bot]];
    for (const [y0, y1] of parts)
      for (let y = y0; y <= y1; y++) {
        const k = (y - top) / (bot - top);
        let c = k < 0.45 ? mix('#c23a2a', '#96201c', k / 0.45) : mix('#96201c', '#5c1218', (k - 0.45) / 0.55);
        if (tail) c = mix(c, '#2a0a0e', 0.35);
        if (y === y0) c = '#3a120e';
        if (y === y1) c = '#2a0c0c';
        P.px(x, y, c);
      }
    for (const [ty, tc] of [[6, '#f0c070'], [7, '#b8843c'], [48, '#c89448'], [49, '#7a5228']]) {
      for (const [y0, y1] of parts) if (ty >= y0 && ty <= y1) P.px(x, ty, tail ? shade(tc, -0.25) : tc);
    }
    if (!tail) {
      P.px(x, 8, '#e0583a');
      P.px(x, 47, '#4a0e12');
    }
  }
  // fold shadows where the tails tuck behind the body
  for (let y = top; y <= bot; y++) {
    P.rect(notch, y, 4, 1, y % 2 ? '#3a0c0e' : '#2e0a0c');
    P.rect(W - notch - 4, y, 4, 1, y % 2 ? '#3a0c0e' : '#2e0a0c');
  }
  for (let y = top + 2; y <= bot - 2; y++) {
    P.rect(notch + 4, y, 1, 1, '#d8503a');
    P.rect(W - notch - 5, y, 1, 1, '#6a1a1a');
  }
}

function cursor(g, kind) {
  P.use(g);
  if (kind === 'point') {
    const rows = ['X.........', 'XX........', 'XoX.......', 'XooX......', 'XoooX.....', 'XooooX....', 'XoooooX...', 'XooooooX..', 'XoooXXXX..', 'XooX......', 'XoX.......', 'XX........'];
    rows.forEach((r, y) => [...r].forEach((ch, x) => ch !== '.' && P.px(x, y, ch === 'X' ? '#1a1214' : '#f0d8a8')));
  } else {
    P.ring(7, 7, 5, 5, '#1a1214');
    P.ring(7, 7, 4, 4, '#f0d8a8');
    P.px(7, 7, '#f0d8a8');
  }
}

export function installTextures(root = document.documentElement) {
  const set = (k, v) => root.style.setProperty(k, `url("${v}")`);
  set('--frame', dataURL('ui:frame', 72, 72, frame));
  set('--socket', dataURL('ui:socket', 42, 42, (g) => socket(g, false)));
  set('--socketGold', dataURL('ui:socketG', 42, 42, (g) => socket(g, true)));
  set('--brass', dataURL('ui:brass', 21, 21, brass));
  set('--firegold', dataURL('ui:fire', 21, 21, firegold));
  set('--slab', dataURL('ui:slab', 112, 33, slab));
  set('--weave', dataURL('ui:weave', 118, 86, weave));
  set('--nameplate', dataURL('ui:plate', 80, 24, nameplate));
  set('--ribbon', dataURL('ui:ribbon', 240, 56, ribbon));
  root.style.setProperty('--point-cursor', `url("${dataURL('ui:cpoint', 10, 12, (g) => cursor(g, 'point'))}") 0 0, pointer`);
  root.style.setProperty('--walk-cursor', `url("${dataURL('ui:cwalk', 15, 15, (g) => cursor(g, 'walk'))}") 7 7, crosshair`);
}
