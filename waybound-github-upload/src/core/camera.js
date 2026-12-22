// Camera follows a target with exponential smoothing, clamps to level bounds and supports shake.
import { clamp } from './math.js';

// Visible world height per camera setting (Wide, Normal, Close); the upscale is the nearest integer.
export const VIEW_HEIGHTS = [360, 270, 210];

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.w = 640;
    this.h = 360;
    this.shake = 0;
    this.ox = 0;
    this.oy = 0;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
  }

  snap(x, y) {
    this.x = x;
    this.y = y - 6;
  }

  follow(target, dt, bounds) {
    const k = 1 - Math.exp(-dt * 7);
    this.x += (target.x - this.x) * k;
    this.y += (target.y - 6 - this.y) * k;
    if (bounds) {
      const hw = this.w / 2, hh = this.h / 2;
      this.x = bounds.w < this.w ? bounds.x + bounds.w / 2 : clamp(this.x, bounds.x + hw, bounds.x + bounds.w - hw);
      this.y = bounds.h < this.h ? bounds.y + bounds.h / 2 : clamp(this.y, bounds.y + hh, bounds.y + bounds.h - hh);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      const m = this.shake * 18;
      this.ox = (Math.random() - 0.5) * m;
      this.oy = (Math.random() - 0.5) * m;
    } else this.ox = this.oy = 0;
  }

  // Top-left world coordinate of the view, rounded to whole pixels for crisp art.
  get left() {
    return Math.round(this.x - this.w / 2 + this.ox);
  }
  get top() {
    return Math.round(this.y - this.h / 2 + this.oy);
  }
}
