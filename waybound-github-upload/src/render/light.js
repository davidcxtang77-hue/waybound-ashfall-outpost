// Darkness overlay with soft light holes plus coloured additive tints.
import { makeCanvas, glowSprite } from './pixel.js';

export class Lighting {
  constructor() {
    this.g = makeCanvas(4, 4);
    this.lights = [];
  }
  begin(w, h, ambient, darkness) {
    if (this.g.canvas.width !== w || this.g.canvas.height !== h) {
      this.g.canvas.width = w;
      this.g.canvas.height = h;
      this.g.imageSmoothingEnabled = false;
    }
    this.lights.length = 0;
    this.ambient = ambient;
    this.darkness = darkness;
  }
  add(x, y, r, color = '#ffd9a0', strength = 1, tint = 0.35) {
    if (r >= 1) this.lights.push({ x, y, r, color, strength, tint });
  }
  apply(ctx) {
    if (this.darkness > 0.01) {
      const g = this.g;
      const { width: w, height: h } = g.canvas;
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.clearRect(0, 0, w, h);
      g.fillStyle = this.ambient;
      g.globalAlpha = this.darkness;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out';
      for (const l of this.lights) {
        g.globalAlpha = Math.min(1, l.strength);
        const r = Math.round(l.r);
        g.drawImage(glowSprite('#ffffff', r), Math.round(l.x - r), Math.round(l.y - r));
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      ctx.drawImage(g.canvas, 0, 0);
    }
    for (const l of this.lights) {
      if (l.tint <= 0) continue;
      const r = Math.max(1, Math.round(l.r * 0.8));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = l.tint * Math.min(1, l.strength);
      ctx.drawImage(glowSprite(l.color, r), Math.round(l.x - r), Math.round(l.y - r));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
