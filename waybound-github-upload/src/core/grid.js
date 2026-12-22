// Walkability grid with BFS flow fields, smoothed paths, line of sight and fog of war.
export class Grid {
  constructor(w, h, sx, sy, ox = 0, oy = 0) {
    Object.assign(this, { w, h, sx, sy, ox, oy });
    this.walk = new Uint8Array(w * h);
    this.seen = new Uint8Array(w * h);
    this.steps = new Int32Array(w * h);
    this.parents = new Int32Array(w * h);
    this.queue = new Int32Array(w * h);
    this.lastSeen = -1;
  }

  index(cx, cy) {
    return cx < 0 || cy < 0 || cx >= this.w || cy >= this.h ? -1 : cy * this.w + cx;
  }

  at(x, y) {
    return this.index(Math.floor((x - this.ox) / this.sx), Math.floor((y - this.oy) / this.sy));
  }

  point(i) {
    return { x: this.ox + ((i % this.w) + 0.5) * this.sx, y: this.oy + (Math.floor(i / this.w) + 0.5) * this.sy };
  }

  free(x, y) {
    const i = this.at(x, y);
    return i >= 0 && this.walk[i] === 1;
  }

  // A body of radius r fits if its four extreme points are free.
  fits(x, y, r = 3) {
    return this.free(x - r, y) && this.free(x + r, y) && this.free(x, y - r * 0.6) && this.free(x, y + r * 0.6);
  }

  // Move with sliding collision. Returns true if the body moved.
  slide(body, dx, dy, r = 3) {
    if (this.fits(body.x + dx, body.y + dy, r)) {
      body.x += dx;
      body.y += dy;
      return true;
    }
    let moved = false;
    if (dx && this.fits(body.x + dx, body.y, r)) {
      body.x += dx;
      moved = true;
    }
    if (dy && this.fits(body.x, body.y + dy, r)) {
      body.y += dy;
      moved = true;
    }
    return moved;
  }

  // Sampled line of sight.
  sight(a, b) {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(d / (Math.min(this.sx, this.sy) * 0.5)));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (!this.free(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
    }
    return true;
  }

  // BFS from a cell; fills steps (distance) and parents for flow-field chasing.
  flood(from) {
    this.steps.fill(-1);
    if (from < 0) return;
    let head = 0, tail = 0;
    const { w, walk, steps, parents, queue } = this;
    queue[tail++] = from;
    steps[from] = 0;
    parents[from] = from;
    while (head < tail) {
      const c = queue[head++];
      const cx = c % w;
      const s = steps[c] + 1;
      const n0 = cx > 0 ? c - 1 : -1, n1 = cx < w - 1 ? c + 1 : -1, n2 = c - w, n3 = c + w;
      for (const j of [n0, n1, n2, n3]) {
        if (j < 0 || j >= walk.length || !walk[j] || steps[j] >= 0) continue;
        steps[j] = s;
        parents[j] = c;
        queue[tail++] = j;
      }
    }
  }

  // Next waypoint from a position toward the flood origin, or null.
  toward(x, y) {
    let i = this.at(x, y);
    if (i < 0 || this.steps[i] < 0) return null;
    for (let k = 0; k < 3 && this.parents[i] !== i; k++) i = this.parents[i];
    return this.point(i);
  }

  // Shortest path between two points as a smoothed list of waypoints. Clobbers the flow field.
  path(a, b) {
    const start = this.at(a.x, a.y);
    let goal = this.at(b.x, b.y);
    if (start < 0 || goal < 0) return [];
    if (!this.walk[goal]) goal = this.nearestWalk(goal);
    if (goal < 0) return [];
    this.flood(goal);
    if (this.steps[start] < 0) return [];
    const raw = [];
    let i = start;
    while (i !== goal) {
      i = this.parents[i];
      raw.push(this.point(i));
    }
    const out = [];
    let from = a, k = 0;
    while (k < raw.length) {
      let j = raw.length - 1;
      while (j > k && !this.sight(from, raw[j])) j--;
      out.push(raw[j]);
      from = raw[j];
      k = j + 1;
    }
    return out;
  }

  // Closest walkable cell index to a cell (spiral search), or -1.
  nearestWalk(i, maxR = 6) {
    const cx = i % this.w, cy = Math.floor(i / this.w);
    for (let r = 1; r <= maxR; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const j = this.index(cx + dx, cy + dy);
          if (j >= 0 && this.walk[j]) return j;
        }
    return -1;
  }

  // Fog of war: mark an ellipse of cells around (x,y) as seen.
  reveal(x, y, rx = 10, ry = 8) {
    const c = this.at(x, y);
    if (c < 0 || c === this.lastSeen) return false;
    this.lastSeen = c;
    const cx = c % this.w, cy = Math.floor(c / this.w);
    for (let dy = -ry; dy <= ry; dy++)
      for (let dx = -rx; dx <= rx; dx++) {
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
        const i = this.index(cx + dx, cy + dy);
        if (i >= 0) this.seen[i] = 1;
      }
    return true;
  }
}
