// Life and resource orbs: a sculpted statue cradles a glass globe half-filled with liquid
// (128x96 canvases, CSS-upscaled).
import { Painter, mix, shade, makeCanvas } from '../render/pixel.js';

const P = new Painter();
const frames = {};

function statueLeft() {
  for (let i = 0; i < 30; i++) {
    const w = 22 - i * 0.6;
    P.ell(14 + i * 0.25, 46 - i * 0.9, Math.max(2, w * 0.5), 3, i % 6 < 3 ? '#3a3644' : '#4a4656');
  }
  P.arc(18, 30, 18, 20, -1.4, 0.2, '#5e5a6c');
  P.ell(18, 74, 14, 16, '#2e2a38');
  P.ell(16, 72, 11, 13, '#3e3a4a');
  P.ell(14, 70, 6, 8, '#54505f');
  P.ell(26, 50, 9, 8, '#3e3a4a');
  P.ell(25, 49, 7, 6, '#54505f');
  P.rect(20, 42, 3, 6, '#6a6678'); P.rect(21, 40, 2, 3, '#8a8698');
  P.rect(30, 41, 3, 6, '#4a4656'); P.rect(31, 39, 2, 3, '#6a6678');
  P.px(28, 49, '#ffb04a'); P.px(24, 49, '#ffb04a');
  P.rect(23, 54, 5, 1, '#1a1622');
  P.ell(36, 62, 6, 4, '#3e3a4a');
  P.ell(41, 58, 3, 3, '#54505f');
  P.rect(42, 55, 2, 2, '#8a8698'); P.rect(40, 54, 2, 2, '#8a8698');
  P.rect(4, 90, 34, 6, '#2a2634'); P.rect(4, 90, 34, 1, '#4e4a5c');
}

function statueRight() {
  for (let i = 0; i < 22; i++) P.ell(112 - i * 0.4, 44 + i * 1.2, 6 + i * 0.35, 3, i % 4 < 2 ? '#4a4656' : '#5a5668');
  P.arc(108, 40, 20, 22, Math.PI * 0.9, Math.PI * 1.9, '#6a6678');
  P.ell(110, 74, 13, 16, '#2e2a38');
  P.ell(112, 72, 10, 13, '#3e3a4a');
  P.ell(114, 70, 5, 8, '#54505f');
  P.ell(102, 50, 8, 9, '#3e3a4a');
  P.ell(103, 50, 6, 7, '#54505f');
  P.ell(104, 52, 4, 4, '#1e1a26');
  P.px(102, 50, '#ffe0a0');
  P.ell(92, 62, 6, 4, '#3e3a4a');
  P.ell(87, 58, 3, 3, '#54505f');
  P.rect(90, 90, 34, 6, '#2a2634'); P.rect(90, 90, 34, 1, '#4e4a5c');
}

function frame(kind) {
  if (frames[kind]) return frames[kind];
  const g = makeCanvas(128, 96);
  P.use(g);
  const cx = 64, cy = 46, r = 34;
  P.ell(cx, cy + 1, r + 7, r + 7, '#1c1418');
  P.ell(cx, cy, r + 6, r + 6, '#7a5a30');
  P.ell(cx, cy - 1, r + 5, r + 5, '#c89a58');
  P.ell(cx, cy, r + 3, r + 3, '#3a2218');
  P.ell(cx, cy, r + 2, r + 2, '#140d12');
  if (kind === 'blood') statueLeft();
  else statueRight();
  frames[kind] = g.canvas;
  return g.canvas;
}

export function drawOrb(canvas, frac, t, liquid, kind = 'blood') {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, 128, 96);
  g.drawImage(frame(kind), 0, 0);
  P.use(g);
  const cx = 64, cy = 46, r = 32;
  const deep = shade(liquid, -0.45);
  P.ell(cx, cy, r, r, '#100a10');
  const level = cy + r - Math.max(0, Math.min(1, frac)) * 2 * r;
  for (let y = cy - r; y <= cy + r; y++) {
    const half = Math.round(r * Math.sqrt(Math.max(0, 1 - ((y - cy) / (r + 0.25)) ** 2)));
    for (let x = cx - half; x <= cx + half; x++) {
      const wave = Math.sin(x * 0.3 + t * 3) * 1.3 + Math.sin(x * 0.15 - t * 2) * 0.8;
      if (y < level + wave) continue;
      const depth = (y - (level + wave)) / (2 * r), edge = Math.abs(x - cx) / (half + 1);
      P.px(x, y, y < level + wave + 1.2 ? mix(liquid, '#ffffff', 0.4) : mix(liquid, deep, Math.min(1, depth * 1.3 + edge * 0.55)));
    }
  }
  g.globalAlpha = 0.5;
  P.ell(cx - 12, cy - 13, 5, 10, '#ffffff');
  g.globalAlpha = 0.2;
  P.ell(cx - 10, cy - 14, 10, 15, '#ffffff');
  g.globalAlpha = 1;
  P.px(cx + 18, cy + 16, '#ffffff'); P.px(cx + 17, cy + 17, '#e8d8c8');
  P.arc(cx, cy, r + 2, r + 2, 0.5, 2.6, '#e8b860');
  P.arc(cx, cy, r + 1, r + 1, 0.6, 2.5, '#fff0c0');
}
