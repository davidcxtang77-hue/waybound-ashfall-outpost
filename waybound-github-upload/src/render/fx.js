// Particles, rings and lingering custom effects drawn in world space.
import { paint, mix } from './pixel.js';
import { TAU } from '../core/math.js';

export class Effects {
  constructor() {
    this.parts = [];
    this.rings = [];
    this.marks = [];
  }
  clear() {
    this.parts.length = this.rings.length = this.marks.length = 0;
  }
  burst(x, y, color, n = 12, speed = 50, life = 0.5, opts = {}) {
    if (this.parts.length > 900) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({
        x, y, z: opts.z ?? 4,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: (opts.up ?? 30) * Math.random(),
        g: opts.gravity ?? 80, life: life * (0.6 + Math.random() * 0.6), max: life,
        color, color2: opts.fade, size: opts.size ?? 1, glow: opts.glow,
      });
    }
  }
  spark(x, y, vx, vy, color, life = 0.3, opts = {}) {
    if (this.parts.length > 900) return;
    this.parts.push({ x, y, z: opts.z ?? 6, vx, vy, vz: opts.vz ?? 0, g: opts.gravity ?? 0, life, max: life, color, color2: opts.fade, size: opts.size ?? 1, glow: opts.glow });
  }
  ring(x, y, radius, color, life = 0.35, width = 1) {
    this.rings.push({ x, y, radius, color, life, max: life, width });
  }
  // draw(ctx, cam, t 0..1) is called every frame for `life` seconds.
  mark(life, draw, ground = false) {
    this.marks.push({ life, max: life, draw, ground });
  }
  update(dt) {
    for (const p of this.parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vz -= p.g * dt;
      p.z += p.vz * dt;
      if (p.z < 0) {
        p.z = 0;
        p.vz *= -0.3;
        p.vx *= 0.6;
        p.vy *= 0.6;
      }
      p.vx *= 1 - dt * 2;
      p.vy *= 1 - dt * 2;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const m of this.marks) m.life -= dt;
    this.marks = this.marks.filter((m) => m.life > 0);
  }
  drawGround(ctx, cam) {
    paint.use(ctx);
    for (const m of this.marks) if (m.ground) m.draw(ctx, cam, 1 - m.life / m.max);
    for (const r of this.rings) {
      const t = 1 - r.life / r.max;
      const rad = r.radius * (0.3 + 0.7 * Math.sqrt(t));
      ctx.globalAlpha = 1 - t;
      paint.ring(r.x - cam.left, r.y - cam.top, rad, rad * 0.55, r.color);
      if (r.width > 1) paint.ring(r.x - cam.left, r.y - cam.top, rad - 1, rad * 0.55 - 1, r.color);
      ctx.globalAlpha = 1;
    }
  }
  drawAir(ctx, cam) {
    paint.use(ctx);
    for (const m of this.marks) if (!m.ground) m.draw(ctx, cam, 1 - m.life / m.max);
    for (const p of this.parts) {
      const t = 1 - p.life / p.max;
      const c = p.color2 ? mix(p.color, p.color2, Math.min(1, t)) : p.color;
      const x = p.x - cam.left, y = p.y - cam.top - p.z;
      ctx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 2));
      paint.rect(x, y, p.size, p.size, c);
      if (p.glow) paint.glow(x, y, 4, p.color, 0.4 * (1 - t));
    }
    ctx.globalAlpha = 1;
  }
}
