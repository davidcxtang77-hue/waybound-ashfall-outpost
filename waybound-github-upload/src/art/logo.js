// "WAYBOUND" logotype rendered with Cinzel on a 260x72 canvas: dark outline, warm halo,
// stacked extrusion and a gold gradient face. Plus the lobby gem ornament.
import { Painter } from '../render/pixel.js';

const WORD = 'WAYBOUND';
const P = new Painter();

export function drawLogo(canvas, t = 0) {
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  g.imageSmoothingEnabled = true;
  g.clearRect(0, 0, W, H);
  const cx = W / 2;
  let size = Math.round(W * 0.19);
  const setFont = () => (g.font = `900 ${size}px Cinzel, 'Times New Roman', serif`);
  setFont();
  if ('letterSpacing' in g) g.letterSpacing = `${Math.round(size * 0.035)}px`;
  const m = g.measureText(WORD);
  if (m.width > W - 16) {
    size = Math.floor((size * (W - 16)) / m.width);
    setFont();
    if ('letterSpacing' in g) g.letterSpacing = `${Math.round(size * 0.035)}px`;
  }
  const base = Math.round(H * 0.7);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.lineJoin = 'round';
  // warm halo behind the word
  g.save();
  g.shadowColor = 'rgba(255,116,38,0.85)';
  g.shadowBlur = 18;
  g.fillStyle = '#3a160a';
  g.fillText(WORD, cx, base + 1);
  g.restore();
  // dark outline
  g.strokeStyle = '#150705';
  g.lineWidth = 7;
  g.strokeText(WORD, cx, base + 2);
  g.strokeText(WORD, cx, base);
  // stacked extrusion for depth
  for (let d = 4; d >= 1; d--) {
    g.fillStyle = d === 1 ? '#a84e1e' : d === 2 ? '#8a3412' : '#63220f';
    g.fillText(WORD, cx, base + d);
  }
  // golden gradient face
  const grad = g.createLinearGradient(0, base - size * 0.78, 0, base + 3);
  grad.addColorStop(0, '#fffbe8');
  grad.addColorStop(0.2, '#ffe8a8');
  grad.addColorStop(0.48, '#f6bd62');
  grad.addColorStop(0.74, '#e08a3a');
  grad.addColorStop(1, '#b8561e');
  g.fillStyle = grad;
  g.fillText(WORD, cx, base);
  // top-edge gleam
  g.save();
  g.globalAlpha = 0.5;
  g.strokeStyle = '#fff6d8';
  g.lineWidth = 1.1;
  g.strokeText(WORD, cx, base - 0.8);
  g.restore();
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  // drifting embers
  P.use(g);
  for (let k = 0; k < 8; k++) {
    const ph = (t * 0.35 + k * 0.13) % 1;
    g.globalAlpha = (1 - ph) * 0.85;
    P.px(20 + ((k * 41) % (W - 40)) + Math.sin(t + k) * 4, base + 6 - ph * (H - 10), k % 2 ? '#ffb050' : '#ff7a2a', k % 3 ? 1 : 2);
  }
  g.globalAlpha = 1;
}

// Winged diamond ornament above panel titles (140x18).
export function drawGem(canvas) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  P.use(g);
  const cx = Math.floor(canvas.width / 2), cy = 9;
  // flanking rules with diamond terminals
  for (const dir of [-1, 1]) {
    const x0 = cx + dir * 11, x1 = dir < 0 ? 8 : canvas.width - 9;
    P.hline(Math.min(x0, x1), Math.max(x0, x1), cy - 1, '#b98d4e');
    P.hline(Math.min(x0, x1), Math.max(x0, x1), cy, '#6e5230');
    const ex = dir < 0 ? 6 : canvas.width - 7;
    P.px(ex, cy - 2, '#c89a58'); P.rect(ex - 1, cy - 1, 3, 1, '#e8b860'); P.px(ex, cy, '#fff0c0');
    P.rect(ex - 1, cy + 1, 3, 1, '#a87a40'); P.px(ex, cy + 2, '#6e5230');
    // small inner stud
    const sx = cx + dir * 26;
    P.px(sx, cy - 1, '#e8b860'); P.px(sx, cy, '#a87a40');
  }
  // gold diamond frame
  for (let dy = -7; dy <= 7; dy++) {
    const w = 7 - Math.abs(dy);
    P.px(cx - w, cy + dy, '#e8b860');
    P.px(cx + w, cy + dy, dy < 0 ? '#ffe8a8' : '#b8843c');
  }
  for (let dx = -7; dx <= 7; dx++) {
    const w = 7 - Math.abs(dx);
    P.px(cx + dx, cy - w, '#ffe8a8');
    P.px(cx + dx, cy + w, '#8a6232');
  }
  // crimson gem
  for (let dy = -4; dy <= 4; dy++) {
    const w = 4 - Math.abs(dy);
    P.rect(cx - w, cy + dy, w * 2 + 1, 1, Math.abs(dy) < 2 ? '#d8462a' : '#9a261a');
  }
  P.rect(cx - 2, cy - 2, 2, 2, '#ffb090');
  P.px(cx - 1, cy - 3, '#ffe0c8');
  P.rect(cx - 4, cy, 1, 2, '#ff7a5a');
}
