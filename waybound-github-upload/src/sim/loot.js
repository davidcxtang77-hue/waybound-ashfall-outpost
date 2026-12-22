// Drops: credits, bacta, ember shards, reagents and gear. Chest and kill tables.
import { makeItem, TIER_COLORS, REAGENTS } from '../data/items.js';
import { HEROES } from '../data/heroes.js';
import { DIFFICULTIES } from '../data/enemies.js';

let seq = 1;

export function spawnPickup(world, x, y, kind, data = {}) {
  const a = Math.random() * Math.PI * 2;
  const s = 20 + Math.random() * 30;
  world.pickups.push({ id: seq++, x, y, kind, ...data, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, z: 6, vz: 40 + Math.random() * 30, age: 0 });
}

const diffOf = (world) => DIFFICULTIES[world.game.hero.difficulty] || DIFFICULTIES[0];

export function dropGear(world, x, y, minTier = 0) {
  const g = world.game;
  const depth = Math.max(1, (world.level.depth || 1) + diffOf(world).bonus);
  const item = makeItem(depth, (Math.random() * 2 ** 31) | 0, HEROES[g.hero.hue].id, minTier);
  spawnPickup(world, x, y, 'item', { item, color: TIER_COLORS[item.tier] });
}

export function dropGold(world, x, y, amount) {
  const total = Math.max(1, Math.round(amount * diffOf(world).gold * (1 + world.game.stats.fortune / 100)));
  const coins = Math.min(6, Math.max(1, Math.round(total / 6)));
  let left = total;
  for (let i = 0; i < coins; i++) {
    const a = i === coins - 1 ? left : Math.round(total / coins);
    left -= a;
    spawnPickup(world, x, y, 'gold', { amount: a });
  }
}

function maybeReagent(world, x, y, chance) {
  if (Math.random() >= chance) return;
  const [id, , color] = REAGENTS[Math.floor(Math.random() * REAGENTS.length)];
  spawnPickup(world, x, y, 'reagent', { reagent: id, color });
}

export function killDrops(world, e) {
  const depth = world.level.depth || 1;
  if (e.dummy) return;
  if (e.type === 'deserter') {
    dropGold(world, e.x, e.y, 60 + depth * 12);
    dropGear(world, e.x, e.y, 2);
    return;
  }
  if (e.boss) {
    dropGold(world, e.x, e.y, 40 + depth * 10);
    dropGear(world, e.x, e.y, 2);
    dropGear(world, e.x, e.y, 1);
    if (Math.random() < 0.5) dropGear(world, e.x, e.y, 0);
    spawnPickup(world, e.x, e.y, 'potion');
    return;
  }
  if (Math.random() < 0.55) dropGold(world, e.x, e.y, 2 + depth * 1.4 + (e.elite ? 8 : 0));
  if (Math.random() < (e.elite ? 0.55 : 0.09)) dropGear(world, e.x, e.y, e.elite ? 1 : 0);
  if (Math.random() < 0.06) spawnPickup(world, e.x, e.y, 'potion');
  if (Math.random() < (e.elite ? 0.5 : 0.05)) spawnPickup(world, e.x, e.y, 'shard');
  maybeReagent(world, e.x, e.y, 0.08);
}

export function chestDrops(world, t) {
  const depth = world.level.depth || 1;
  dropGold(world, t.x, t.y + 4, 8 + depth * 4);
  dropGear(world, t.x, t.y + 4, t.rich ? 2 : Math.random() < 0.25 ? 1 : 0);
  if (Math.random() < 0.35) spawnPickup(world, t.x, t.y + 4, 'potion');
  if (Math.random() < 0.3) spawnPickup(world, t.x, t.y + 4, 'shard');
  maybeReagent(world, t.x, t.y + 4, 0.4);
}
