// Builds level descriptors consumed by World: town (Ruun's Rest) and dungeon floors.
import { Grid } from '../core/grid.js';
import { TOWN_GRID, TOWN_TARGETS, townBlocked, inYard } from '../data/town.js';
import { buildTownBackdrop, TOWN_BOUNDS, TOWN_WINDOWS, inRiver, riverBand, onPier } from '../art/townArt.js';
import { buildDungeonBackdrop } from '../art/dungeonArt.js';
import { generateFloor } from '../sim/dungeonGen.js';

let townCache = null;

export function townGrid() {
  const { w, h, sx, sy, ox, oy } = TOWN_GRID;
  const grid = new Grid(w, h, sx, sy, ox, oy);
  for (let i = 0; i < grid.walk.length; i++) {
    const { x, y } = grid.point(i);
    grid.walk[i] = inYard(x, y) || onPier(x, y) || !(townBlocked(x, y) || inRiver(x, y)) ? 1 : 0;
  }
  for (const [x, y, rx, ry] of [[117, 52, 12, 6], [58, 220, 6, 4]])
    for (let i = 0; i < grid.walk.length; i++) {
      const c = grid.point(i);
      if (Math.abs(c.x - x) < rx && Math.abs(c.y - y) < ry) grid.walk[i] = 0;
    }
  grid.seen.fill(1);
  return grid;
}

export function townLevel() {
  townCache ??= { grid: townGrid(), backdrop: buildTownBackdrop() };
  const props = [
    { kind: 'campfire', x: -54, y: 12 },
    { kind: 'vaporator', x: -16, y: 211 },
    { kind: 'banner', x: 20, y: -74 },
    { kind: 'banner', x: 86, y: -74 },
    { kind: 'speeder', x: 220, y: 110 },
    { kind: 'crate', x: 96, y: 66 },
    { kind: 'crate', x: -112, y: 90 },
    { kind: 'lamppost', x: -90, y: -40 },
    { kind: 'lamppost', x: 100, y: -40 },
    { kind: 'lamppost', x: -60, y: 190 },
    { kind: 'lamppost', x: 120, y: 190 },
    { kind: 'brazier', x: 26, y: -48 },
    { kind: 'brazier', x: 80, y: -48 },
    { kind: 'barrel', x: -104, y: -30 },
    { kind: 'barrel', x: -96, y: -24 },
    { kind: 'barrel', x: 138, y: 70 },
    { kind: 'well', x: -30, y: 60 },
    { kind: 'signpost', x: 10, y: 92 },
    { kind: 'pot', x: 112, y: -24 },
    { kind: 'pot', x: -116, y: 46 },
    { kind: 'crate', x: 104, y: 70 },
    { kind: 'crate', x: -170, y: 30 },
  ];
  return {
    kind: 'town', depth: 0, region: null,
    grid: townCache.grid, backdrop: townCache.backdrop, bx: TOWN_BOUNDS.x, by: TOWN_BOUNDS.y, bounds: TOWN_BOUNDS,
    targets: TOWN_TARGETS.map((t) => ({ ...t })),
    enemies: [],
    npcs: TOWN_TARGETS.filter((t) => t.kind === 'npc'),
    props,
    windows: TOWN_WINDOWS.slice(),
    lamps: props.filter((p) => p.kind === 'lamppost' || p.kind === 'brazier').map((p) => [p.x, p.y - 20]),
    spawn: { x: 0, y: 0 },
    riverBand,
    yard: (p) => inYard(p.x, p.y),
  };
}

export function dungeonLevel(depth, seed) {
  const f = generateFloor(depth, seed);
  const backdrop = buildDungeonBackdrop(f);
  const g = f.grid;
  return {
    kind: 'dungeon', ...f, backdrop, bx: g.ox, by: g.oy,
    bounds: { x: g.ox - 40, y: g.oy - 40, w: g.w * g.sx + 80, h: g.h * g.sy + 80 },
    npcs: [],
  };
}
