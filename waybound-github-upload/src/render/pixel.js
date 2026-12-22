// Pixel-perfect drawing helpers. Everything is drawn with integer fillRect calls so the
// output stays crisp after nearest-neighbour upscaling.
const glowCache = new Map();

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

export class Painter {
  use(ctx) {
    this.ctx = ctx;
    return this;
  }
  rect(x, y, w, h, c) {
    const g = this.ctx;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  px(x, y, c, s = 1) {
    const g = this.ctx;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), s, s);
  }
  hline(x0, x1, y, c) {
    if (x1 < x0) [x0, x1] = [x1, x0];
    this.rect(x0, y, x1 - x0 + 1, 1, c);
  }
  vline(x, y0, y1, c) {
    if (y1 < y0) [y0, y1] = [y1, y0];
    this.rect(x, y0, 1, y1 - y0 + 1, c);
  }
  line(x0, y0, x1, y1, c, w = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const g = this.ctx;
    g.fillStyle = c;
    const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
  }
  ell(cx, cy, rx, ry, c) {
    const g = this.ctx;
    g.fillStyle = c;
    cx = Math.round(cx); cy = Math.round(cy);
    ry = Math.max(1, Math.round(ry));
    for (let dy = -ry; dy <= ry; dy++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.25)) ** 2)));
      g.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
  }
  ring(cx, cy, rx, ry, c) {
    const g = this.ctx;
    g.fillStyle = c;
    const n = Math.max(12, Math.round((rx + ry) * 3));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1);
    }
  }
  arc(cx, cy, rx, ry, a0, a1, c, w = 1) {
    const g = this.ctx;
    g.fillStyle = c;
    const n = Math.max(6, Math.round(Math.abs(a1 - a0) * (rx + ry)));
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      g.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), w, w);
    }
  }
  shadow(cx, cy, rx, ry = rx * 0.4, a = 0.35) {
    const g = this.ctx;
    const prev = g.globalAlpha;
    g.globalAlpha = prev * a;
    this.ell(cx, cy, rx, ry, '#05040a');
    g.globalAlpha = prev;
  }
  // A lit pixel (spark, mote): skipped by sprite outlines, like glows.
  lit(x, y, c) {
    if (this.defer) return void this.defer.push(['px', x, y, c, this.ctx.globalAlpha]);
    this.px(x, y, c);
  }
  // Additive soft light.
  glow(x, y, r, color, alpha = 1) {
    if (r < 1 || alpha <= 0) return;
    const g = this.ctx;
    // While an outlined sprite is being drawn, lights are collected and painted afterwards so
    // they neither get an outline nor bleed into the silhouette.
    if (this.defer) return void this.defer.push([x, y, r, color, alpha * g.globalAlpha]);
    const img = glowSprite(color, Math.round(r));
    const prevOp = g.globalCompositeOperation, prevA = g.globalAlpha;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, alpha) * prevA;
    g.drawImage(img, Math.round(x - r), Math.round(y - r));
    g.globalAlpha = prevA;
    g.globalCompositeOperation = prevOp;
  }
}

export function glowSprite(color, r) {
  const key = color + r;
  let c = glowCache.get(key);
  if (c) return c;
  const g = makeCanvas(r * 2, r * 2);
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, color);
  grad.addColorStop(0.45, color + '66');
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(0, 0, r * 2, r * 2);
  c = g.canvas;
  glowCache.set(key, c);
  return c;
}

export const paint = new Painter();

export function hex(c) {
  const n = parseInt(c.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgb(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return rgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
export const shade = (c, t) => (t < 0 ? mix(c, '#000000', -t) : mix(c, '#ffffff', t));
