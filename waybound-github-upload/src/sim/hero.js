// Persistent hero record (what gets saved) and derived combat stats.
import { HEROES, trainFactor, xpToNext, MANA_COST } from '../data/heroes.js';
import { makeItem } from '../data/items.js';

export function newHero(name, hue) {
  const id = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const def = HEROES[hue];
  const starter = makeItem(1, 77 + hue, def.id, 0, 'weapon');
  starter.name = hue === 0 ? 'Notched Ashblade' : hue === 1 ? 'Old Marshal Rifle' : 'Cracked Crystal';
  starter.stats = { power: 2 };
  starter.tier = 0;
  return {
    id, name, hue, version: 1,
    level: 1, xp: 0, gold: 20, shards: 0, potions: 4, potionMax: 4,
    talents: [0, 0, 0], // Might, Vitality, Focus
    ranks: [1, 0, 0],
    upgrades: {},
    keystone: null,
    gear: { weapon: starter, armor: null, helm: null, ring: null },
    items: [], stash: [],
    depth: 1, depthMax: 1, difficulty: 0, diffMax: 0, floorSeed: 1,
    kills: {}, seen: {}, relays: [false, false, false, false, false, false],
    tactics: [], tactic: null, tacticCharge: 0,
    companion: null,
    reagents: {}, fish: {}, buff: null,
    bounty: null, bountiesDone: 0,
    opened: 0, deaths: 0, bosses: 0, deserters: 0,
    events: [],
    created: Date.now(),
  };
}

export const statPoints = (h) => Math.max(0, h.level - h.talents.reduce((a, b) => a + b, 0));
export const skillSpent = (h) => h.ranks.reduce((a, b) => a + b, 0) - 1 + Object.keys(h.upgrades).length + (h.keystone ? 1 : 0);
// One point per level beyond the first; rank 1 of the basic attack is free.
export const skillPoints = (h) => Math.max(0, h.level - 1 - skillSpent(h));

function modCounts(h) {
  const c = {};
  for (const it of Object.values(h.gear)) if (it?.mod) c[it.mod] = (c[it.mod] || 0) + 1;
  return c;
}

export function derive(h) {
  const def = HEROES[h.hue];
  const tf = trainFactor(h.level);
  const s = {
    power: 6 + h.level * 3 + Math.min(6, h.level),
    weaponDelay: def.trainedPace + ((def.pace - def.trainedPace) * tf) / 6,
    vitality: def.hp + (h.level - 1) * 9 + h.talents[1] * 16,
    armor: def.armor + h.talents[1],
    focus: def.mana + h.talents[2] * 10,
    speed: def.speed,
    critical: def.critical,
    fortune: 0,
    drain: 1,
    regen: 6.5 + h.talents[2] * 1.15,
  };
  for (const it of Object.values(h.gear)) {
    if (!it) continue;
    for (const [k, v] of Object.entries(it.stats)) s[k] = (s[k] || 0) + v * (it.blessed ? 1.2 : 1);
  }
  for (const k of ['power', 'vitality', 'armor', 'focus', 'drain', 'fortune', 'speed', 'critical']) s[k] = Math.round(s[k]);
  s.power = Math.round(s.power * (1 + h.talents[0] * 0.1) * (h.buff === 'might' ? 1.2 : 1));
  s.critical = Math.min(75, s.critical + (h.keystone === 'tempest' ? 10 : 0));
  s.speed = Math.min(65, s.speed);
  if (h.buff === 'focus') s.regen *= 2;
  if (h.companion === 'anzellan') s.fortune += 25;
  s.pairs = {};
  for (const [k, n] of Object.entries(modCounts(h))) if (n >= 2) s.pairs[k] = true;
  s.cost = MANA_COST.map((c) => (c ? Math.max(0, c - (s.pairs.dusk ? 6 : 0)) : 0));
  s.cooldowns = [s.weaponDelay, 2.6, 5.5, s.pairs.gale ? 1.05 / 1.4 : 1.05, 1.8];
  s.rankMult = h.ranks.map((r) => 1 + Math.max(0, r - 1) * 0.15);
  s.moveSpeed = 62 * (1 + s.speed / 100) * (h.hue === 2 ? 0.92 : 1);
  return s;
}

export { xpToNext };

export function logEvent(h, text) {
  h.events.unshift({ t: Date.now(), text });
  if (h.events.length > 40) h.events.length = 40;
}
