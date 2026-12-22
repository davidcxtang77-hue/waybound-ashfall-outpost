// Pre-renders a dungeon floor (floor tiles, wall faces, rims, decals) for a region palette.
import { makeCanvas, Painter, mix, shade } from '../render/pixel.js';
import { hash, noise } from '../core/math.js';

const P = new Painter();
const toU = (c) => {
  const n = parseInt(c.slice(1), 16);
  return 0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
};

export function buildDungeonBackdrop(level) {
  const { grid, region } = level;
  const W = grid.w * grid.sx, H = grid.h * grid.sy;
  const g = makeCanvas(W, H);
  P.use(g);
  const [s0, s1, s2, s3, s4, s5] = region.stone;
  g.fillStyle = '#07060b';
  g.fillRect(0, 0, W, H);
  const walk = (cx, cy) => {
    const i = grid.index(cx, cy);
    return i >= 0 && (grid.walk[i] === 1 || level.solid?.has(i));
  };
  const img = g.getImageData(0, 0, W, H);
  const d = new Uint32Array(img.data.buffer);
  const floor = [s2, s3, mix(s3, s4, 0.4), s4].map(toU);
  const mortar = toU(s1);
  const liquid = [region.liquid, shade(region.liquid, -0.25), shade(region.liquid, 0.25)].map(toU);
  const style = region.floor;
  // Rooms carry their own stonework: each room's `style` (0-4) picks a floor pattern so the
  // rooms read as different chambers rather than one long hall.
  const roomOf = new Int16Array(grid.w * grid.h).fill(-1);
  for (const rm of level.rooms || [])
    for (let cy = rm.cy - rm.hh - 1; cy <= rm.cy + rm.hh + 1; cy++)
      for (let cx = rm.cx - rm.hw - 1; cx <= rm.cx + rm.hw + 1; cx++) {
        const i = grid.index(cx, cy);
        if (i >= 0 && walk(cx, cy)) roomOf[i] = rm.style;
      }
  for (let cy = 0; cy < grid.h; cy++)
    for (let cx = 0; cx < grid.w; cx++) {
      if (!walk(cx, cy)) continue;
      const pool = level.pools?.has(grid.index(cx, cy));
      const rs = roomOf[grid.index(cx, cy)];
      for (let y = 0; y < grid.sy; y++)
        for (let x = 0; x < grid.sx; x++) {
          const px = cx * grid.sx + x, py = cy * grid.sy + y;
          const n = noise(px / 9, py / 9, region.id) * 0.7 + hash(px, py, 13) * 0.3;
          const k = Math.min(3, Math.floor(n * 4));
          let c;
          if (pool) c = liquid[n > 0.7 ? 2 : n < 0.3 ? 1 : 0];
          else if (style === 'grate') c = rs === 1 && hash(cx, cy, 47) > 0.55 ? (px % 8 === 0 || py % 8 === 0 ? mortar : floor[k]) : px % 4 === 0 || py % 4 === 0 ? mortar : floor[k];
          else if (style === 'plate' || style === 'tile' || style === 'rock' || style === 'moss') {
            // Flagstones with a bevel: lit top-left edge, shaded bottom-right, worn tiles darker.
            const split = hash(cx, cy, 41) > 0.6, sx2 = split ? 8 : grid.sx;
            const lx = x % sx2;
            const worn = hash(cx * 2 + (split && x >= 8 ? 1 : 0), cy, 43);
            const base = style === 'tile' ? ((cx + cy) & 1 ? 1 : 2) : Math.min(3, Math.max(0, k - (worn < 0.2 ? 1 : 0) + (worn > 0.88 ? 1 : 0)));
            if (rs === 1) {
              // one broad slab per cell: heavy bevel and a chiselled inner panel
              const bx = x === 0 || x === grid.sx - 1 ? 1 : 0, by = y === 0 || y === grid.sy - 1 ? 1 : 0;
              if (bx || by) c = mortar;
              else if (x === 1 || y === 1) c = floor[Math.min(3, base + 1)];
              else if (x === grid.sx - 2 || y === grid.sy - 2) c = floor[Math.max(0, base - 1)];
              else c = x === 3 || y === 3 ? floor[Math.max(0, base - 1)] : floor[base];
            } else if (rs === 2) {
              // two courses of narrow bricks per cell, staggered
              const row = y < 7 ? 0 : 1, ly = y - row * 7, off = ((cy * 2 + row) & 1) * 4;
              const bx = (x + off) % 8;
              if (ly === 0 || bx === 0) c = mortar;
              else if (ly === 1 || bx === 1) c = floor[Math.min(3, base + 1)];
              else if (ly === 6 || bx === 7) c = floor[Math.max(0, base - 1)];
              else c = floor[base];
            } else if (rs === 3) {
              // diamond tiles laid on the diagonal
              const d1 = (x + y) % 8, d2 = (x - y + 16) % 8;
              const b2 = (cx + cy) & 1 ? 1 : 2;
              if (d1 === 0 || d2 === 0) c = mortar;
              else if (d1 === 1 || d2 === 1) c = floor[3];
              else if (d1 === 7 || d2 === 7) c = floor[Math.max(0, b2 - 1)];
              else c = floor[Math.min(2, b2 + (k > 2 ? 1 : 0))];
            } else if (rs === 4) {
              // cracked, irregular rock with thin seams
              const seam = hash(px >> 1, py >> 1, 71) > 0.82 && (hash(px, py >> 1, 72) > 0.6 || hash(px >> 1, py, 73) > 0.6);
              if (lx === 0 || y === 0) c = mortar;
              else if (seam) c = floor[0];
              else if (y === 1 || lx === 1) c = floor[Math.min(3, base + 1)];
              else if (y === grid.sy - 1 || lx === sx2 - 1) c = floor[Math.max(0, base - 1)];
              else c = floor[base];
            } else {
              if (lx === 0 || y === 0) c = mortar;
              else if (y === 1 || lx === 1) c = floor[Math.min(3, base + 1)];
              else if (y === grid.sy - 1 || lx === sx2 - 1) c = floor[Math.max(0, base - 1)];
              else c = floor[base];
            }
            if (style === 'moss' && noise(px / 14, py / 14, 7) > 0.62 && hash(px, py, 3) > 0.35) c = toU(mix(region.accent, s3, 0.55));
          } else if (style === 'ice') c = (px + py) % 9 === 0 ? floor[3] : rs === 3 && (px - py + 40) % 12 === 0 ? floor[3] : floor[Math.min(2, k)];
          else c = floor[k];
          d[py * W + px] = c;
        }
    }
  g.putImageData(img, 0, 0);
  // Arrival and commander rooms carry a worn sigil inlaid in the floor.
  for (const rm of level.rooms || []) {
    if (!rm.arrival && !rm.boss) continue;
    const ex = rm.center.x, ey = rm.center.y;
    g.globalAlpha = 0.5;
    P.ell(ex, ey, 46, 22, mix(s2, s0, 0.5));
    P.ring(ex, ey, 46, 22, mix(s2, region.accent, 0.4), 2);
    P.ring(ex, ey, 38, 18, s1, 1);
    P.ring(ex, ey, 16, 8, mix(s2, region.accent, 0.35), 1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      P.line(ex + Math.cos(a) * 38, ey + Math.sin(a) * 18, ex + Math.cos(a) * 45, ey + Math.sin(a) * 21, i % 2 ? region.accent : s1);
    }
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.rect(ex + dx * 4 - (dx ? 0 : 1), ey + dy * 2 - (dy ? 0 : 1), dx ? 1 : 3, dy ? 1 : 3, mix(s3, region.accent, 0.45));
    g.globalAlpha = 1;
  }
  // 3/4-view wall faces above walkable cells, rims elsewhere.
  for (let cy = 0; cy < grid.h; cy++)
    for (let cx = 0; cx < grid.w; cx++) {
      if (walk(cx, cy)) continue;
      const x = cx * grid.sx, y = cy * grid.sy;
      if (walk(cx, cy + 1)) {
        // Brick face: courses of 4px with staggered joints, lit top edges, a dark plinth.
        P.rect(x, y, grid.sx, grid.sy, s1);
        for (let r = 0; r < 3; r++) {
          const yy = y + 1 + r * 4, off = (r + cx) & 1 ? 0 : 5;
          P.hline(x, x + grid.sx - 1, yy, mix(s1, s2, 0.6));
          for (let bx = -off; bx < grid.sx; bx += 10) if (bx >= 0) P.vline(x + bx, yy, yy + 3, s0);
          if (hash(cx, cy * 3 + r, 23) > 0.7) P.rect(x + 2 + Math.floor(hash(cx, r, 24) * 9), yy + 1, 3, 2, mix(s1, s0, 0.5));
          P.hline(x, x + grid.sx - 1, yy + 3, s0);
        }
        P.rect(x, y + grid.sy - 2, grid.sx, 2, s0);
        P.hline(x, x + grid.sx - 1, y, s3);
        P.hline(x, x + grid.sx - 1, y + 1, s2);
        const deco = hash(cx, cy, 21);
        const reg = region.id;
        const dw = grid.sx, dh = grid.sy;
        if (deco > 0.9) {
          // hanging banner in the region colour with a small crest
          const bc = mix(region.accent, '#2a1418', 0.55);
          P.rect(x + 3, y + 1, 10, 1, '#4a3626');
          P.rect(x + 4, y + 2, 8, 9, bc);
          P.rect(x + 4, y + 2, 1, 9, mix(region.accent, '#ffffff', 0.15));
          P.rect(x + 11, y + 2, 1, 9, mix(region.accent, '#000000', 0.35));
          P.px(x + 7, y + 4, region.accent); P.px(x + 8, y + 4, region.accent);
          P.px(x + 7, y + 5, region.accent); P.px(x + 8, y + 5, mix(region.accent, '#ffffff', 0.5));
          P.rect(x + 4, y + 11, 2, 1, bc); P.rect(x + 10, y + 11, 2, 1, bc);
        } else if (deco > 0.82 && (reg === 1 || reg === 5)) {
          // coolant pipes running along the wall with a valve collar
          P.vline(x + 4, y + 1, y + dh - 1, '#1e3a44'); P.vline(x + 5, y + 1, y + dh - 1, mix(region.accent, '#2a4a56', 0.5)); P.vline(x + 7, y + 1, y + dh - 1, '#16282e');
          P.rect(x + 3, y + 5, 6, 2, '#3a4a52'); P.px(x + 5, y + 5, region.accent);
          P.vline(x + 11, y + 1, y + dh - 1, '#1a3038'); P.rect(x + 10, y + 8, 3, 1, '#2e3e46');
        } else if (deco > 0.76) {
          // moss / drip streaks
          for (let i = 0; i < 3; i++) {
            const mx = x + 2 + Math.floor(hash(cx, cy, 30 + i) * 12), ml = 2 + Math.floor(hash(cx, cy, 33 + i) * 6);
            P.vline(mx, y + 2, y + 2 + ml, mix(region.accent, s1, 0.7));
          }
        } else if (deco > 0.68) {
          // recessed niche with a small relic: urn, skull or rune
          P.rect(x + 4, y + 2, 8, 9, mix(s1, '#000000', 0.38));
          P.rect(x + 4, y + 2, 8, 1, '#05040a'); P.rect(x + 3, y + 1, 10, 1, s3); P.rect(x + 3, y + 11, 10, 1, s3);
          P.rect(x + 2, y + 2, 2, 9, s2); P.rect(x + 12, y + 2, 2, 9, s1);
          const r = hash(cx, cy, 37);
          if (r > 0.62) { P.rect(x + 7, y + 6, 2, 4, region.accent); P.px(x + 7, y + 6, mix(region.accent, '#ffffff', 0.6)); P.px(x + 8, y + 8, mix(region.accent, '#000000', 0.4)); }
          else if (r > 0.3) { P.ell(x + 7, y + 8, 2, 2, s4); P.px(x + 6, y + 8, '#05040a'); P.px(x + 8, y + 8, '#05040a'); P.rect(x + 6, y + 10, 3, 1, s3); }
          else { P.rect(x + 6, y + 7, 4, 1, region.accent); P.rect(x + 7, y + 5, 2, 2, region.accent); P.rect(x + 7, y + 9, 2, 1, region.accent); }
        } else if (deco > 0.6 && reg === 0) {
          // garrison wall hooks: a spear and a round shield
          P.rect(x + 3, y + 1, 1, 11, '#3a2a1c'); P.rect(x + 2, y + 2, 3, 2, '#8a96a8'); P.px(x + 3, y + 1, '#c8d0e0');
          P.ell(x + 10, y + 6, 3, 3, '#6a2a22'); P.ell(x + 10, y + 6, 2, 2, '#9a3a2a'); P.px(x + 10, y + 6, '#e8b860');
        } else if (deco > 0.6 && reg === 2) {
          // ember cracks glowing between the bricks
          P.line(x + 2, y + 3, x + 7, y + 7, s0); P.line(x + 7, y + 7, x + 12, y + 6, s0); P.line(x + 7, y + 7, x + 8, y + 11, s0);
          P.px(x + 7, y + 7, region.accent); P.px(x + 5, y + 5, region.accent); P.px(x + 10, y + 6, mix(region.accent, s2, 0.4));
        } else if (deco > 0.6 && reg === 3) {
          // rune tablet
          P.rect(x + 3, y + 2, 10, 9, s0); P.rect(x + 4, y + 3, 8, 7, mix(s0, region.accent, 0.22)); P.hline(x + 4, x + 11, y + 3, s2);
          P.px(x + 6, y + 5, region.accent); P.px(x + 8, y + 6, region.accent); P.px(x + 9, y + 5, region.accent); P.px(x + 6, y + 8, region.accent); P.px(x + 9, y + 8, region.accent);
        } else if (deco > 0.6 && reg === 4) {
          // hanging vines with leaves
          for (let i = 0; i < 3; i++) {
            const vx = x + 2 + i * 5 + Math.floor(hash(cx, cy, 40 + i) * 2), vl = 4 + Math.floor(hash(cx, cy, 43 + i) * 9);
            for (let k = 0; k < vl; k++) P.px(vx + (k % 3 === 2 ? 1 : 0), y + 1 + k, k % 2 ? '#3e7a44' : '#2a5a36');
            P.px(vx + 1, y + vl, '#7ab86a'); P.px(vx - 1, y + 2, '#568a4c');
          }
        } else if (deco > 0.6 && reg === 5) {
          // frost rime creeping down from the top edge
          for (let i = 0; i < 4; i++) {
            const vx = x + 1 + i * 4, vl = 1 + Math.floor(hash(cx, cy, 44 + i) * 4);
            P.vline(vx, y + 1, y + 1 + vl, i % 2 ? '#c8ecfa' : '#8ac4dc');
          }
        }
      } else if (walk(cx, cy - 1) || walk(cx - 1, cy) || walk(cx + 1, cy)) {
        P.rect(x, y, grid.sx, grid.sy, s0);
        if (walk(cx, cy - 1)) P.hline(x, x + grid.sx - 1, y, s3);
        if (walk(cx - 1, cy)) P.vline(x, y, y + grid.sy - 1, s2);
        if (walk(cx + 1, cy)) P.vline(x + grid.sx - 1, y, y + grid.sy - 1, s2);
      }
    }
  for (let cy = 1; cy < grid.h; cy++)
    for (let cx = 0; cx < grid.w; cx++)
      if (walk(cx, cy) && !walk(cx, cy - 1)) {
        g.globalAlpha = 0.45;
        P.rect(cx * grid.sx, cy * grid.sy, grid.sx, 3, '#050409');
        g.globalAlpha = 1;
      }
  for (let i = 0; i < grid.w * grid.h * 0.095; i++) {
    const cx = Math.floor(hash(i, 5, region.id) * grid.w), cy = Math.floor(hash(i, 6, region.id) * grid.h);
    if (!walk(cx, cy) || level.pools?.has(grid.index(cx, cy))) continue;
    const x = cx * grid.sx + 4, y = cy * grid.sy + 4;
    const k = i % 11;
    if (k === 0) {
      // branching crack
      P.line(x, y, x + 5, y + 2, s0); P.line(x + 5, y + 2, x + 9, y + 1, s0); P.line(x + 5, y + 2, x + 6, y + 6, s0);
    } else if (k === 1) {
      g.globalAlpha = 0.45;
      P.ell(x + 4, y + 3, 5, 2, s0);
      g.globalAlpha = 1;
    } else if (k === 2) {
      // rubble pebbles
      for (let j = 0; j < 4; j++) {
        const rx = x + Math.floor(hash(i, j, 51) * 9), ry = y + Math.floor(hash(i, j, 52) * 6);
        P.px(rx, ry + 1, s0); P.px(rx, ry, s4); P.px(rx + 1, ry, s5);
      }
    } else if (k === 3) {
      // bones
      P.line(x, y + 4, x + 6, y + 2, '#cfc6b0'); P.px(x - 1, y + 4, '#e8e0cc'); P.px(x + 7, y + 2, '#e8e0cc');
      P.rect(x + 8, y + 3, 3, 3, '#d8d0bc'); P.px(x + 9, y + 4, '#2a2420'); P.rect(x + 8, y + 6, 3, 1, '#a89e88');
    } else if (k === 4) {
      // moss / weeds tuft
      const mc = mix(region.accent, '#3a7a3a', 0.6);
      P.px(x, y + 2, mc); P.px(x + 1, y + 1, mc); P.px(x + 2, y + 2, mix(mc, '#ffffff', 0.25)); P.px(x + 3, y, mc); P.px(x + 1, y + 3, mix(mc, '#000000', 0.3));
    } else if (k === 5) {
      // scorch mark
      g.globalAlpha = 0.35;
      P.ell(x + 4, y + 3, 6, 3, '#050308');
      g.globalAlpha = 1;
      P.px(x + 3, y + 3, region.accent);
    } else if (k === 6) P.rect(x, y, 2, 2, s5);
    else if (k === 7) {
      // a dropped blade
      P.line(x, y + 5, x + 8, y + 1, s5); P.line(x, y + 6, x + 8, y + 2, s1);
      P.rect(x - 2, y + 4, 3, 2, '#8a6a3c'); P.px(x - 3, y + 5, '#c8a050'); P.px(x - 2, y + 4, '#b08a50');
    } else if (k === 8) {
      // shallow puddle catching the region light
      g.globalAlpha = 0.6;
      P.ell(x + 4, y + 3, 6, 2, mix(s0, '#000000', 0.25));
      g.globalAlpha = 1;
      P.px(x + 2, y + 2, mix(region.accent, s3, 0.45)); P.px(x + 5, y + 2, mix(region.accent, s3, 0.55));
    } else if (k === 9) {
      // scattered grit and a bolt
      for (let j = 0; j < 5; j++) P.px(x + Math.floor(hash(i, j, 61) * 10), y + Math.floor(hash(i, j, 62) * 7), j % 2 ? s5 : s1);
      P.px(x + 4, y + 3, region.accent);
    } else {
      // worn rune tick
      P.rect(x + 2, y + 2, 5, 1, mix(s2, region.accent, 0.35)); P.rect(x + 4, y + 1, 1, 4, mix(s2, region.accent, 0.35)); P.px(x + 2, y + 5, mix(s2, region.accent, 0.2));
    }
  }
  return g.canvas;
}

export function drawPillar(ctx, x, y, region) {
  P.use(ctx);
  const [, s1, s2, s3, s4] = region.stone;
  P.shadow(x, y, 8, 3, 0.4);
  P.rect(x - 6, y - 28, 12, 28, s2);
  P.rect(x - 6, y - 28, 2, 28, s3);
  P.rect(x + 4, y - 28, 2, 28, s1);
  P.rect(x - 7, y - 31, 14, 4, s4);
  P.rect(x - 7, y - 3, 14, 3, s1);
  for (let yy = y - 24; yy < y - 4; yy += 5) P.hline(x - 6, x + 5, yy, s1);
  P.rect(x - 1, y - 20, 2, 6, region.accent);
  P.glow(x, y - 17, 5, region.accent, 0.4);
  P.px(x - 5, y - 27, s4); P.px(x + 3, y - 10, s3);
}

// Wall sconce with a flickering flame.
export function drawLamp(ctx, x, y, t, region) {
  P.use(ctx);
  P.rect(x - 1, y - 1, 3, 4, '#2a2a30');
  P.rect(x - 3, y - 3, 7, 2, '#4a4a54');
  P.rect(x - 3, y - 3, 7, 1, '#6a6a76');
  const f = Math.sin(t * 13 + x) > 0 ? 1 : 0;
  P.rect(x - 1, y - 7 - f, 3, 4 + f, region.accent);
  P.rect(x, y - 6, 1, 3, mix(region.accent, '#ffffff', 0.6));
  P.px(x + (f ? 1 : -1), y - 8 - f, mix(region.accent, '#ffffff', 0.3));
  P.glow(x, y - 5, 12, region.accent, 0.6 * (0.8 + 0.2 * Math.sin(t * 9 + x)));
}

// ---------- dressing props (depth-sorted, screen-space feet at x, y) --------------------------

// Broken masonry: a toppled, fluted column drum and scattered blocks.
export function drawRubble(ctx, x, y, region) {
  P.use(ctx);
  const [s0, s1, s2, s3, s4, s5] = region.stone;
  P.shadow(x, y, 12, 3, 0.4);
  P.rect(x - 10, y - 6, 7, 6, s1); P.rect(x - 10, y - 6, 7, 1, s3); P.rect(x - 10, y - 6, 1, 6, s2);
  P.rect(x - 4, y - 9, 6, 5, s2); P.rect(x - 4, y - 9, 6, 1, s4); P.px(x - 3, y - 8, s4);
  P.rect(x + 1, y - 8, 12, 7, s2);
  P.hline(x + 1, x + 12, y - 8, s4); P.hline(x + 1, x + 12, y - 7, s3);
  P.hline(x + 1, x + 12, y - 2, s0);
  for (const gx of [4, 7, 10]) P.vline(x + gx, y - 6, y - 3, s1);
  P.ell(x + 12, y - 4.5, 1.6, 3.2, s3); P.px(x + 12, y - 5, s0);
  P.rect(x - 7, y - 3, 4, 3, s3); P.rect(x - 7, y - 3, 4, 1, s4);
  P.rect(x + 9, y - 3, 4, 3, s1); P.rect(x + 9, y - 3, 4, 1, s2);
  P.px(x - 1, y - 1, s4); P.px(x + 2, y, s1);
  if (region.floor === 'moss' || region.id === 4) { P.px(x - 8, y - 6, mix(region.accent, '#3a7a3a', 0.5)); P.px(x + 3, y - 8, mix(region.accent, '#3a7a3a', 0.5)); P.px(x + 5, y - 9, mix(region.accent, '#3a7a3a', 0.6)); }
}

// A weathered, hooded sentinel statue resting on its sword.
export function drawStatue(ctx, x, y, region) {
  P.use(ctx);
  const [s0, s1, s2, s3, s4, s5] = region.stone;
  P.shadow(x, y, 10, 3, 0.45);
  // plinth
  P.rect(x - 8, y - 5, 16, 5, s1); P.hline(x - 8, x + 7, y - 5, s4); P.rect(x - 8, y - 5, 1, 5, s3); P.rect(x + 6, y - 5, 2, 5, s0);
  P.rect(x - 6, y - 8, 12, 3, s2); P.hline(x - 6, x + 5, y - 8, s4); P.rect(x + 4, y - 8, 2, 3, s0);
  // robe
  P.rect(x - 4, y - 12, 8, 4, s2); P.rect(x - 3, y - 16, 7, 5, s3); P.rect(x - 2, y - 20, 5, 4, s3);
  P.vline(x - 4, y - 15, y - 8, s4); P.vline(x - 2, y - 20, y - 12, s4);
  P.vline(x + 3, y - 12, y - 8, s1); P.vline(x + 2, y - 16, y - 12, s1); P.vline(x + 2, y - 20, y - 16, s1);
  // hood and shadowed face
  P.rect(x - 2, y - 24, 5, 4, s3); P.px(x - 1, y - 25, s4); P.rect(x, y - 23, 2, 2, '#06050b');
  // hands folded over the pommel of a planted sword
  P.rect(x + 2, y - 16, 4, 2, s2); P.rect(x + 4, y - 15, 1, 12, s5); P.px(x + 4, y - 3, s4);
  P.rect(x + 2, y - 17, 5, 1, s4); P.rect(x + 4, y - 20, 1, 3, s2); P.px(x + 4, y - 21, region.accent);
  // cracks and growth
  P.px(x - 1, y - 14, s0); P.px(x + 1, y - 10, s0); P.px(x + 1, y - 19, s1);
  P.px(x - 5, y - 15, mix(region.accent, '#3a7a3a', 0.45)); P.px(x - 4, y - 14, mix(region.accent, '#3a7a3a', 0.55)); P.px(x + 5, y - 9, region.accent);
}

// Iron fire-bowl on a tripod, burning in the region's flame colour.
export function drawDungeonBrazier(ctx, x, y, t, region) {
  P.use(ctx);
  P.shadow(x, y, 7, 2.4, 0.45);
  P.line(x - 4, y - 1, x, y - 10, '#2a2a32'); P.line(x + 4, y - 1, x, y - 10, '#3a3a44'); P.vline(x, y - 10, y - 2, '#22222a'); P.px(x, y - 1, '#4a4a54');
  P.rect(x - 6, y - 13, 12, 3, '#3a3a44'); P.hline(x - 6, x + 5, y - 13, '#6a6a78'); P.hline(x - 5, x + 4, y - 10, '#1c1c24');
  P.rect(x - 5, y - 14, 10, 1, '#121218');
  const acc = region.accent;
  for (let i = 0; i < 5; i++) {
    const ph = (t * (1.6 + (i % 2) * 0.3) + i * 0.23 + x * 0.01) % 1;
    const fx = x + Math.sin(t * 5 + i * 1.9 + x) * (3.5 - ph * 2.5) + (i - 2) * 1.2;
    const fy = y - 15 - ph * 12;
    const r = (1 - ph) * 4.2 + 0.6;
    P.ell(fx, fy, r * 0.7, r * 1.2, ph < 0.3 ? '#fff4c0' : ph < 0.62 ? acc : mix(acc, '#3a1408', 0.5));
  }
  P.rect(x - 3, y - 16, 6, 2, acc); P.rect(x - 1, y - 17, 3, 2, mix(acc, '#ffffff', 0.6));
  P.glow(x, y - 17, 16, acc, 0.55 + 0.1 * Math.sin(t * 11 + x));
}

// A cluster of glowing crystal shards.
export function drawCrystal(ctx, x, y, t, region) {
  P.use(ctx);
  const [, s1, s2, , s4] = region.stone;
  const acc = region.accent;
  P.shadow(x, y, 8, 2.4, 0.4);
  P.ell(x, y - 2, 7, 3, s1); P.ell(x - 1, y - 3, 5, 2, s2); P.px(x - 3, y - 4, s4);
  const pulse = 0.75 + 0.25 * Math.sin(t * 2.2 + x);
  const shard = (bx, by, h, w, lean, bright) => {
    for (let i = 0; i < h; i++) {
      const k = i / (h - 1), ww = Math.max(1, Math.round(w * (1 - k * k)));
      const cxx = Math.round(bx + lean * i);
      const lit = i % 2 ? mix(acc, '#ffffff', 0.4 * bright) : mix(acc, '#ffffff', 0.1);
      P.hline(cxx - Math.floor(ww / 2), cxx + Math.floor(ww / 2), by - i, i === h - 1 ? '#ffffff' : lit);
      if (ww > 1) P.px(cxx + Math.floor(ww / 2), by - i, mix(acc, '#000000', 0.35));
      if (ww > 1) P.px(cxx - Math.floor(ww / 2), by - i, '#ffffff');
    }
  };
  shard(x - 4, y - 3, 9, 4, -0.25, 0.4);
  shard(x + 4, y - 3, 7, 3, 0.3, 0.4);
  shard(x, y - 3, 15, 5, 0.08, 1);
  P.glow(x, y - 9, 18, acc, 0.5 * pulse);
}

// Glowing toadstools.
export function drawMushroom(ctx, x, y, t, region) {
  P.use(ctx);
  const [, s1, , , ,] = region.stone;
  const acc = region.accent;
  P.shadow(x, y, 8, 2.2, 0.35);
  P.ell(x, y - 1, 7, 2, s1);
  const cap = (bx, by, r, h) => {
    const sw = Math.max(2, (r - 3) * 2 + 1);
    P.rect(bx - Math.max(1, r - 3), by, sw, h, '#d8d0c0'); P.vline(bx - Math.max(1, r - 3), by, by + h - 1, '#f0ead8');
    const ch = Math.ceil(r * 0.6);
    P.rect(bx - r, by - ch, r * 2 + 1, ch, mix(acc, '#2a3a1a', 0.3));
    P.hline(bx - r + 1, bx + r - 1, by - ch, mix(acc, '#ffffff', 0.35));
    P.px(bx - Math.floor(r * 0.4), by - 1, mix(acc, '#ffffff', 0.7)); P.px(bx + Math.floor(r * 0.35), by - 2, mix(acc, '#ffffff', 0.5));
    P.px(bx + r, by - 1, mix(acc, '#000000', 0.35));
  };
  cap(x - 5, y - 3, 3, 3); cap(x + 5, y - 4, 4, 4); cap(x, y - 3, 5, 5);
  P.glow(x, y - 6, 15, acc, 0.42 + 0.1 * Math.sin(t * 2.6 + x));
}

// Weapon rack with a spear, a sword and an axe.
export function drawRack(ctx, x, y, region) {
  P.use(ctx);
  P.shadow(x, y, 10, 2.6, 0.4);
  P.rect(x - 9, y - 20, 2, 20, '#4a3422'); P.rect(x - 9, y - 20, 1, 20, '#7a5a3c');
  P.rect(x + 8, y - 20, 2, 20, '#3e2c1c'); P.rect(x + 8, y - 20, 1, 20, '#6a4e34');
  P.rect(x - 9, y - 19, 19, 2, '#5a4030'); P.rect(x - 9, y - 19, 19, 1, '#8a6a48');
  P.rect(x - 9, y - 6, 19, 2, '#4a3422'); P.rect(x - 9, y - 6, 19, 1, '#74563a');
  // spear
  P.vline(x - 5, y - 26, y - 1, '#6a5038'); P.px(x - 5, y - 28, '#c8ccd8'); P.px(x - 5, y - 27, '#9aa0b0'); P.px(x - 6, y - 27, '#e0e4ee'); P.px(x - 4, y - 27, '#7a8090');
  // sword
  P.vline(x - 1, y - 23, y - 8, '#aab4c4'); P.px(x - 1, y - 24, '#e8ecf6'); P.rect(x - 3, y - 7, 5, 1, '#c8a050'); P.rect(x - 1, y - 6, 1, 4, '#5a3e26');
  // axe
  P.vline(x + 4, y - 24, y - 1, '#6a5038'); P.rect(x + 2, y - 24, 5, 4, '#8a92a0'); P.rect(x + 2, y - 24, 5, 1, '#c8d0dc'); P.px(x + 6, y - 23, '#5a606e'); P.px(x + 6, y - 21, '#d8dce6');
  P.px(x - 5, y - 19, region.accent); P.px(x - 1, y - 19, region.accent);
}

// A pile of bones and a skull.
export function drawBones(ctx, x, y, region) {
  P.use(ctx);
  P.shadow(x, y, 8, 2.2, 0.35);
  const bone = '#cfc6b0', hi = '#ece4d0', lo = '#9a9080';
  for (let i = 0; i < 3; i++) P.arc(x - 1, y - 3, 5 - i, 3 - i * 0.4, Math.PI, 0, i === 1 ? hi : bone);
  P.line(x - 6, y - 1, x + 5, y - 2, bone); P.line(x - 5, y, x + 6, y, lo);
  P.line(x + 1, y - 2, x + 8, y - 5, hi); P.px(x + 9, y - 6, bone); P.px(x + 8, y - 6, bone); P.px(x + 9, y - 5, lo);
  P.ell(x - 4, y - 6, 3.4, 3, '#e0d8c2'); P.rect(x - 6, y - 4, 5, 2, bone);
  P.px(x - 6, y - 7, '#2a2420'); P.px(x - 3, y - 7, '#2a2420'); P.px(x - 5, y - 4, '#6a6258'); P.px(x - 4, y - 4, '#6a6258'); P.px(x - 3, y - 4, '#6a6258');
  P.px(x - 6, y - 8, region.accent);
}

// Supply sack.
export function drawSack(ctx, x, y) {
  P.use(ctx);
  P.shadow(x, y, 7, 2.2, 0.35);
  P.ell(x, y - 5, 7, 5, '#8a7458'); P.ell(x - 1, y - 6, 5, 3.6, '#a8906e');
  P.rect(x - 2, y - 12, 4, 3, '#8a7458'); P.rect(x - 3, y - 10, 6, 1, '#5a4836'); P.px(x - 3, y - 6, '#6a5a44'); P.px(x + 2, y - 3, '#5e4e3a');
  P.rect(x + 3, y - 12, 2, 2, '#c8a050');
}
