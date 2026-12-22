// Gear generation (reference formula). Slots: weapon, armor, helm, ring ("Signet").
import { rng } from '../core/math.js';

export const SLOTS = ['weapon', 'armor', 'helm', 'ring'];
export const SLOT_NAMES = { weapon: 'Weapon', armor: 'Armor', helm: 'Helmet', ring: 'Signet' };
export const TIERS = ['Common', 'Modified', 'Rare', 'Legendary'];
export const TIER_COLORS = ['#ded5c5', '#80caff', '#ffe483', '#ff8745'];
export const BAG_SIZE = 40;

export const STATS = {
  power: ['Damage', ''],
  vitality: ['Life', ''],
  armor: ['Defense', ''],
  focus: ['Resource', ''],
  speed: ['Speed', '%'],
  critical: ['Critical chance', '%'],
  drain: ['Life on kill', ''],
  fortune: ['Credits found', '%'],
};
export const WEIGHT = { power: 1.3, armor: 1, vitality: 5, focus: 3, critical: 0.8, speed: 0.9, drain: 0.61, fortune: 3 };
export const PRIMARY = { weapon: 'power', helm: 'vitality', armor: 'armor', ring: 'critical' };

const NOUNS = {
  weapon: {
    luke: ['Blade', 'Sabre', 'Edge', 'Brand', 'Falchion', 'Cutter'],
    din: ['Rifle', 'Carbine', 'Longgun', 'Repeater', 'Musket', 'Scattergun'],
    grogu: ['Crystal', 'Charm', 'Staff', 'Lantern', 'Relic', 'Shard'],
  },
  helm: ['Helmet', 'Visor', 'Hood', 'Cowl', 'Mask', 'Crest'],
  armor: ['Cuirass', 'Plate', 'Vest', 'Mantle', 'Robe', 'Jerkin'],
  ring: ['Signet', 'Talon', 'Band', 'Seal', 'Token', 'Badge'],
};
const ADJ = ['Brass', 'Ashfall', 'Ironbound', 'Frontier', 'Dustwind', 'Emberforged', 'Hollow', 'Starglass', 'Cinder', 'Duskiron'];

export const LEGENDARY = {
  weapon: {
    luke: ['Sunscar, the Last Ember', 'Ashwarden Heirloom'],
    din: ['Widowmaker Longgun', 'The Marshal’s Promise'],
    grogu: ['Lantern of the First Ash', 'The Singing Shard'],
  },
  helm: ['Hood of the Ashling', 'Crown of Cinders'],
  armor: ['Ironbound Bulwark', 'Robes of the Dusk Choir'],
  ring: ['Talon Signet', 'Wayfarer’s Token'],
};

export function rollTier(r, floor = 0) {
  const x = r();
  return Math.max(floor, x < 0.035 ? 3 : x < 0.205 ? 2 : x < 0.53 ? 1 : 0);
}

let itemSeq = 0;

// Create one item. heroId flavours names; depth drives numbers.
export function makeItem(depth, seed, heroId = 'luke', minTier = 0, slot = null) {
  const r = rng(seed);
  slot = slot ?? SLOTS[Math.floor(r() * SLOTS.length)];
  const tier = rollTier(r, minTier);
  const primary = PRIMARY[slot];
  const stats = {};
  const base = 2 + depth * 1.43 + tier * 1.85;
  stats[primary] = Math.max(1, Math.round((base + r() * 2) * WEIGHT[primary]));
  const pool = Object.keys(STATS).filter((k) => k !== primary);
  for (let i = 0; i < tier; i++) {
    const k = pool.splice(Math.floor(r() * pool.length), 1)[0];
    stats[k] = Math.max(1, Math.round((1 + depth * 0.45 + tier * 0.62 + r() * 1.8) * WEIGHT[k]));
  }
  let name;
  if (tier === 3) {
    const list = slot === 'weapon' ? LEGENDARY.weapon[heroId] : LEGENDARY[slot];
    name = list[Math.floor(r() * list.length)];
  } else {
    const nouns = slot === 'weapon' ? NOUNS.weapon[heroId] : NOUNS[slot];
    name = ADJ[Math.floor(r() * ADJ.length)] + ' ' + nouns[Math.floor(r() * nouns.length)];
  }
  return {
    id: 'i' + Date.now().toString(36) + (itemSeq++).toString(36) + Math.floor(r() * 1e6).toString(36),
    name, tier, slot, stats, depth,
    cost: 5 + depth * 2 + tier * (tier + 2) * 3,
    rank: 0, mod: null, blessed: false, locked: false,
  };
}

// Score for comparing items.
export const rating = (it) => (it ? Math.round(Object.entries(it.stats).reduce((t, [k, v]) => t + v / WEIGHT[k], 0) * 10) / 10 : 0);
export const statText = (k, v) => (v >= 0 ? '+' : '') + v + STATS[k][1] + ' ' + STATS[k][0];

// Armorer tempering.
export const temperCost = (it) => 20 + it.depth * 4 + it.rank * 14 + it.tier * 5;
export function temper(hero, it) {
  const cost = temperCost(it);
  if (hero.gold < cost || it.rank >= 5) return false;
  hero.gold -= cost;
  it.rank++;
  const k = PRIMARY[it.slot];
  it.stats[k] = (it.stats[k] || 0) + Math.max(1, Math.round((2 + it.depth * 0.11) * WEIGHT[k]));
  return true;
}
export const salvageValue = (it) => 1 + it.tier * 2 + (it.tier === 3 ? 4 : 0);
export const sellValue = (it) => Math.max(1, Math.round(it.cost * 0.4 + it.rank * 4));

// Crystal cells (reference runes): two of the same equipped grant a pair bonus.
export const MODS = {
  ember: { name: 'Ember cell', color: '#ff8a4a', pair: 'Burning hands', detail: 'Basic attacks burn for 2 seconds.' },
  rime: { name: 'Rime cell', color: '#8fe0ff', pair: 'Frost guard', detail: 'Taking a hit slows the attacker.' },
  gale: { name: 'Gale cell', color: '#c8f7a0', pair: 'Tailwind', detail: 'Dodge recharges 40% faster.' },
  dusk: { name: 'Dusk cell', color: '#c39aff', pair: 'Efficiency', detail: 'Skills cost 6 less resource.' },
  vanguard: { name: 'Vanguard cell', color: '#ffd37a', pair: 'Vanguard', detail: '+15% damage while above 80% life.' },
  conduit: { name: 'Conduit cell', color: '#7fffd0', pair: 'Conduit', detail: 'Kills restore 5 resource.' },
};

// Field Medic brewing (reference Alchemist herbs).
export const REAGENTS = [
  ['bloodmoss', 'Bloodmoss', '#d2475a'],
  ['nysillin', 'Nysillin', '#9a7cff'],
  ['sunflower', 'Sun-bloom', '#ffd05a'],
  ['duskwine', 'Jogan fruit', '#7b3c8a'],
  ['lionblood', 'Krayt bile', '#e8792a'],
  ['jade', 'Jade kelp', '#4fc79a'],
];
export const RECIPES = [
  { a: 'bloodmoss', b: 'sunflower', name: 'Mending tonic', give: { potions: 3 }, detail: 'Three tonics.' },
  { a: 'nysillin', b: 'jade', name: 'Focus draught', give: { buff: 'focus' }, detail: 'Double resource recovery until you return.' },
  { a: 'lionblood', b: 'duskwine', name: 'Ember salt', give: { shards: 3 }, detail: 'Three ember shards.' },
  { a: 'bloodmoss', b: 'lionblood', name: 'Battle stim', give: { buff: 'might' }, detail: '+20% damage until you return.' },
];

// Landing pier fishing catches.
export const FISH = [
  { id: 'eel', name: 'Dune eel', weight: 0.42, reward: 'credits', amount: 12, color: '#c8a06a' },
  { id: 'rosefin', name: 'Rosefin', weight: 0.24, reward: 'potion', amount: 1, color: '#ff8fa0' },
  { id: 'carp', name: 'Mirror carp', weight: 0.18, reward: 'shard', amount: 1, color: '#d8e8ff' },
  { id: 'frog', name: 'Sorgan frog', weight: 0.11, reward: 'credits', amount: 40, color: '#7fd07a' },
  { id: 'king', name: 'Kingscale', weight: 0.05, reward: 'ring', amount: 1, color: '#ffd76a' },
];
