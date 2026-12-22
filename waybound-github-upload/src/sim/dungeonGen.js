// Floor generator following the reference algorithm: rooms on a jittered lattice, a random
// spanning tree plus extra loops, L-shaped corridors, arrival room, commander in the farthest room.
// Pure (no DOM) so it can be unit-tested in Node.
import { Grid } from '../core/grid.js';
import { hash, rng } from '../core/math.js';
import { regionFor } from '../data/regions.js';

export function generateFloor(depth, seed = 1) {
  const region = regionFor(depth);
  const base = Math.floor(hash(depth, seed, 783) * 2147483647);
  const r = rng(base);
  const variant = depth === 1 ? 0 : Math.floor(hash(depth, seed, 34) * 5);
  const cols = [3, 4, 3, 4, 4][variant], rows = [3, 3, 4, 2, 4][variant];
  const grid = new Grid(cols * 25 + 4, rows * 20 + 5, 16, 14);
  const count = cols * rows;
  const arrival = depth === 1 ? 0 : [0, cols - 1, cols, count - 1, count - cols][Math.floor(hash(depth, seed, 56) * 5)];
  const carve = (x, y, w, h) => {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        const i = grid.index(xx, yy);
        if (i >= 0) grid.walk[i] = 1;
      }
  };
  const rooms = [];
  for (let i = 0; i < count; i++) {
    const cx = 14 + (i % cols) * 25 + Math.floor(r() * 5) - 2;
    const cy = 12 + Math.floor(i / cols) * 20 + Math.floor(r() * 5) - 2;
    const hw = 7 + Math.floor(r() * 3), hh = 5 + Math.floor(r() * 3);
    const bevel = 1 + Math.floor(r() * 3);
    const style = Math.floor(hash(i, base, 296) * 5);
    rooms.push({ i, cx, cy, hw, hh, style, center: grid.point(grid.index(cx, cy)) });
    for (let k = -hh; k <= hh; k++) {
      let inset = Math.max(0, Math.abs(k) - hh + bevel);
      if (style === 1) inset = Math.abs(k) > hh - 3 ? 2 : 0;
      if (style === 2) inset = Math.round((Math.abs(k) / hh) ** 2 * 3);
      if (style === 3) inset = Math.abs(k) === hh ? 1 : 0;
      carve(cx - hw + inset, cy + k, 2 * (hw - inset) + 1, 1);
    }
  }
  const edges = [];
  for (let i = 0; i < count; i++) {
    if (i % cols < cols - 1) edges.push([i, i + 1]);
    if (i < count - cols) edges.push([i, i + cols]);
  }
  const inTree = new Set([arrival]);
  const links = [];
  while (inTree.size < count) {
    const frontier = edges.filter(([a, b]) => inTree.has(a) !== inTree.has(b));
    const [a, b] = frontier[Math.floor(r() * frontier.length)];
    links.push([a, b]);
    inTree.add(a);
    inTree.add(b);
  }
  for (const e of edges) if (!links.some(([a, b]) => a === e[0] && b === e[1]) && r() < 0.43) links.push(e);
  for (const [a, b] of links) {
    const A = rooms[a], B = rooms[b];
    const half = r() < 0.78 ? 2 : 3;
    if (b === a + 1) {
      const mx = Math.floor((A.cx + B.cx) / 2);
      carve(A.cx, A.cy - half, mx - A.cx + 1, 2 * half + 1);
      carve(mx - half, Math.min(A.cy, B.cy) - half, 2 * half + 1, Math.abs(A.cy - B.cy) + 2 * half + 1);
      carve(mx, B.cy - half, B.cx - mx + 1, 2 * half + 1);
    } else {
      const my = Math.floor((A.cy + B.cy) / 2);
      carve(A.cx - half, A.cy, 2 * half + 1, my - A.cy + 1);
      carve(Math.min(A.cx, B.cx) - half, my - half, Math.abs(A.cx - B.cx) + 2 * half + 1, 2 * half + 1);
      carve(B.cx - half, my, 2 * half + 1, B.cy - my + 1);
    }
  }
  // Pillars: decided before placement so nothing spawns inside them.
  const props = [];
  const solid = new Set();
  for (const rm of rooms) {
    if (rm.hw < 8 || rm.style === 3 || rm.i === arrival) continue;
    for (const [dx, dy] of [[-3, -2], [3, 2]]) {
      const i = grid.index(rm.cx + dx, rm.cy + dy);
      if (i >= 0 && grid.walk[i]) {
        grid.walk[i] = 0;
        solid.add(i);
        props.push({ kind: 'pillar', ...grid.point(i) });
      }
    }
  }
  const start = rooms[arrival].center;
  grid.flood(grid.at(start.x, start.y));
  const stepsOf = (rm) => grid.steps[grid.index(rm.cx, rm.cy)];
  const bossRoom = rooms.reduce((a, b) => (stepsOf(a) > stepsOf(b) ? a : b));
  for (const rm of rooms) {
    rm.boss = rm === bossRoom;
    rm.arrival = rm.i === arrival;
  }
  // Coolant / lava pools in some rooms (cosmetic, freezable). Decided before dressing so
  // nothing gets placed in the liquid.
  const pools = new Set();
  for (const rm of rooms) {
    if (rm.arrival || rm.boss || hash(rm.i, base, 9) > 0.3) continue;
    const pcx = rm.cx + Math.round((hash(rm.i, base, 10) - 0.5) * rm.hw), pcy = rm.cy + Math.round((hash(rm.i, base, 11) - 0.5) * rm.hh);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) === 2 && Math.abs(dy) === 1) continue;
        const i = grid.index(pcx + dx, pcy + dy);
        if (i >= 0 && grid.walk[i]) pools.add(i);
      }
  }

  // Placement helper: snaps to the nearest reachable, unoccupied, body-fitting cell in the room.
  const used = new Set();
  const place = (rm, dx, dy, pad = 3) => {
    const tries = [[dx, dy]];
    for (let k = 1; k <= 4; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, -k], [k, -k], [-k, k]]) tries.push([dx + a, dy + b]);
    for (const [ax, ay] of tries) {
      const i = grid.index(rm.cx + ax, rm.cy + ay);
      if (i < 0 || !grid.walk[i] || used.has(i) || grid.steps[i] < 0) continue;
      const p = grid.point(i);
      if (!grid.fits(p.x, p.y, pad)) continue;
      used.add(i);
      return p;
    }
    return null;
  };
  used.add(grid.at(start.x, start.y));
  const targets = [];
  const enemies = [];
  const gatePos = place(bossRoom, 0, -bossRoom.hh + 1) || bossRoom.center;
  targets.push({ ...gatePos, kind: 'gate', id: 'descend', name: 'Descend', open: false });
  for (const rm of rooms) {
    const R = rng(base + rm.i * 1287);
    if (rm.boss) {
      const p = place(rm, 0, 1, 5) || rm.center;
      enemies.push({ type: 'commander', ...p, room: rm.i });
    }
    if (rm.arrival) {
      if (depth === 1) {
        const p = place(rm, -4, 2);
        if (p) targets.push({ ...p, kind: 'chest', id: 'c200', name: 'Supply crate' });
      }
      for (const [k, [dx, dy]] of [[5, -2], [5, 2]].entries()) {
        const type = k === 0 ? (depth === 1 ? 'trooper' : region.minions[0]) : region.minions[1];
        const p = place(rm, dx, dy);
        if (p) enemies.push({ type, ...p, room: rm.i });
      }
    } else {
      const n = rm.boss ? 2 : 3 + Math.floor(R() * 3) + Math.min(2, Math.floor(depth / 5)) + (depth >= 2 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const roll = R();
        const type = region.minions[Math.floor(R() * region.minions.length)];
        const dx = Math.round(Math.cos(k * 2.4) * (rm.hw - 3) * (0.5 + R() * 0.5));
        const dy = Math.round(Math.sin(k * 2.4) * (rm.hh - 2) * (0.5 + R() * 0.4));
        const p = place(rm, dx, dy);
        if (p) enemies.push({ type, ...p, elite: !rm.boss && k === 0 && roll < 0.5, room: rm.i });
      }
      if (rm.i % 2 === 0 || rm.boss) {
        const p = place(rm, rm.hw - 3, rm.hh - 2);
        if (p) targets.push({ ...p, kind: 'chest', id: 'c' + rm.i, name: 'Supply crate', rich: rm.boss });
      }
      if (rm.i === 4 || rm.i === 7) {
        const p = place(rm, -rm.hw + 3, rm.hh - 2);
        if (p) targets.push({ ...p, kind: 'shrine', id: 's' + rm.i, name: 'Healing spring' });
      }
    }
    for (const dx of [-rm.hw + 3, rm.hw - 3]) {
      const p = grid.point(grid.index(rm.cx + dx, rm.cy - rm.hh));
      props.push({ kind: 'lamp', x: p.x, y: p.y + 4 });
    }
    if (R() < 0.5) {
      const p = place(rm, -rm.hw + 2, -rm.hh + 2, 2);
      if (p) targets.push({ ...p, kind: 'urn', id: 'u' + rm.i, name: 'Power cell', element: Math.floor(R() * 3) });
    }
  }
  // ---- dressing: the clutter that makes a room read as a place people lived in ------------
  // Supply crates and barrels in the arrival room, a ring of fire and debris around the
  // commander, and per-room scatter (rubble, caches, bones, statues, weapon racks) plus a
  // region-flavoured light source (embers, crystal, glowing fungus).
  const D = rng(base + 7919);
  const lightKind = region.id === 1 || region.id === 3 || region.id === 5 ? 'crystal' : region.id === 4 ? 'mushroom' : 'brazier';
  const spot = (rm, dx, dy) => {
    const p = place(rm, dx, dy, 2);
    if (!p) return null;
    const i = grid.at(p.x, p.y);
    if (pools.has(i)) {
      used.delete(i);
      return null;
    }
    return p;
  };
  for (const rm of rooms) {
    const picked = [];
    const n = rm.boss ? 6 : rm.arrival ? 7 : 3 + Math.floor(D() * 3);
    let lit = 0;
    for (let k = 0; k < n + 4 && picked.length < n; k++) {
      const a = k * 2.399 + D() * 1.1;
      const p = spot(rm, Math.round(Math.cos(a) * (rm.hw - 1.5)), Math.round(Math.sin(a) * (rm.hh - 1.5)));
      if (!p) continue;
      let kind;
      if (rm.arrival) kind = ['crate', 'barrel', 'crate', 'barrel', 'crate', 'sack', 'barrel'][picked.length % 7];
      else if (rm.boss) kind = ['brazier', 'rubble', 'bones', 'brazier', 'rubble', 'rack'][picked.length % 6];
      else {
        const r = D();
        const big = rm.hw >= 8 && rm.style !== 1;
        if (r < 0.26 && !lit) (kind = lightKind), lit++;
        else if (r < 0.42) kind = 'rubble';
        else if (r < 0.56) kind = 'barrel';
        else if (r < 0.7) kind = 'crate';
        else if (r < 0.79) kind = 'bones';
        else if (r < 0.87) kind = big ? 'statue' : 'rubble';
        else if (r < 0.94) kind = 'rack';
        else (kind = lightKind), lit++;
      }
      picked.push({ kind, ...p });
    }
    props.push(...picked);
  }
  // Wall sconces along the corridors (rooms already carry their own pair of lamps).
  const inRoom = (cx, cy) => rooms.some((rm) => Math.abs(cx - rm.cx) <= rm.hw && Math.abs(cy - rm.cy) <= rm.hh);
  for (let cy = 1; cy < grid.h; cy++)
    for (let cx = 1; cx < grid.w; cx++) {
      const i = grid.index(cx, cy);
      if (grid.walk[i] !== 1 || grid.walk[grid.index(cx, cy - 1)] === 1 || inRoom(cx, cy)) continue;
      if (hash(cx >> 2, cy, base & 0xffff) > 0.24) continue;
      const p = grid.point(i);
      if (props.some((o) => o.kind === 'lamp' && Math.abs(o.x - p.x) < 44 && Math.abs(o.y - p.y) < 30)) continue;
      props.push({ kind: 'lamp', x: p.x, y: p.y + 4 });
    }
  if (depth >= 2 && hash(depth, seed, 404) < 0.35) {
    const rm = rooms[(arrival + 1 + Math.floor(hash(depth, seed, 405) * (count - 1))) % count];
    const p = !rm.boss && place(rm, 0, 0);
    if (p) enemies.push({ type: 'deserter', ...p, room: rm.i });
  }
  return { depth, seed, region, grid, rooms, targets, enemies, props, pools, solid, spawn: { ...start }, bossRoom: bossRoom.i };
}
