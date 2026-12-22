// Local save slots in localStorage plus validated JSON import/export of a single hero.
import { newHero } from '../sim/hero.js';
import { SLOTS as GEAR, STATS, MODS, BAG_SIZE } from '../data/items.js';
import { TACTICS } from '../data/regions.js';
import { HEROES } from '../data/heroes.js';
import { COMPANIONS } from '../data/companions.js';

const KEY = 'waybound.heroes.v1';
const SETTINGS = 'waybound.settings.v1';
export const SLOTS = 6;

let available = true;
try {
  localStorage.setItem('waybound.probe', '1');
  localStorage.removeItem('waybound.probe');
} catch {
  available = false;
}
export const storageAvailable = () => available;

export function loadHeroes() {
  if (!available) return [];
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((h) => h && typeof h.id === 'string' && HEROES[h.hue]) : [];
  } catch {
    return [];
  }
}

function saveHeroes(list) {
  if (!available) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function upsertHero(hero) {
  const list = loadHeroes();
  const i = list.findIndex((h) => h.id === hero.id);
  if (i < 0 && list.length >= SLOTS) return false;
  hero.saved = Date.now();
  if (i >= 0) list[i] = hero;
  else list.push(hero);
  return saveHeroes(list);
}

export function deleteHero(id) {
  return saveHeroes(loadHeroes().filter((h) => h.id !== id));
}

export function loadSettings(defaults) {
  const base = structuredClone(defaults);
  if (!available) return base;
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS) || '{}');
    return { ...base, ...s, volume: { ...base.volume, ...(s.volume || {}) } };
  } catch {
    return base;
  }
}

export function saveSettings(s) {
  if (!available) return;
  try {
    localStorage.setItem(SETTINGS, JSON.stringify(s));
  } catch {}
}

export function exportHero(hero) {
  const blob = new Blob([JSON.stringify({ game: 'waybound', version: 1, hero }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${hero.name.replace(/[^\w-]+/g, '_') || 'hero'}.waybound.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Rebuilds a hero from untrusted JSON, keeping only known, in-range fields. Throws on bad input.
export function sanitizeHero(data) {
  const raw = data?.hero;
  if (data?.game !== 'waybound' || data.version !== 1 || !raw ||
      typeof raw.name !== 'string' || !raw.name.trim() ||
      !Number.isInteger(raw.hue) || raw.hue < 0 || raw.hue > 2) {
    throw new Error('Invalid WAYBOUND hero');
  }
  const hero = newHero(raw.name.trim().slice(0, 16), raw.hue);
  const nat = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const limits = { level: 99, depth: 999, depthMax: 999, xp: 1e6, gold: 1e8, shards: 1e8, potions: 11, potionMax: 8,
    difficulty: 2, diffMax: 2, deaths: 1e6, opened: 1e6, bosses: 1e6, deserters: 1e6, bountiesDone: 1e6, floorSeed: 1e9 };
  for (const [key, max] of Object.entries(limits)) if (nat(raw[key], max)) hero[key] = raw[key];
  hero.level = Math.max(1, hero.level);
  hero.depthMax = Math.max(1, hero.depthMax);
  hero.depth = Math.max(1, Math.min(hero.depth, hero.depthMax));
  hero.difficulty = Math.min(hero.difficulty, hero.diffMax);
  hero.potionMax = Math.max(4, hero.potionMax);
  hero.potions = Math.min(hero.potions, hero.potionMax + 3);
  const item = (it) => {
    if (!it || !GEAR.includes(it.slot) || typeof it.name !== 'string' || typeof it.id !== 'string' ||
        !nat(it.tier, 3) || !nat(it.rank, 5) || !nat(it.depth, 999) || !nat(it.cost, 1e7)) return null;
    const stats = Object.fromEntries(Object.entries(it.stats ?? {}).filter(([k, v]) => Object.hasOwn(STATS, k) && nat(v, 1e5)));
    return { id: it.id.slice(0, 64), slot: it.slot, name: it.name.slice(0, 80), tier: it.tier,
      depth: it.depth, cost: it.cost, rank: it.rank, stats, mod: Object.hasOwn(MODS, it.mod) ? it.mod : null,
      blessed: it.blessed === true, locked: it.locked === true };
  };
  if (raw.gear) for (const key of GEAR) {
    const it = item(raw.gear[key]);
    hero.gear[key] = it?.slot === key ? it : key === 'weapon' ? hero.gear.weapon : null;
  }
  for (const key of ['items', 'stash']) if (Array.isArray(raw[key])) hero[key] = raw[key].slice(0, BAG_SIZE).map(item).filter(Boolean);
  if (Array.isArray(raw.ranks) && raw.ranks.length === 3 && raw.ranks.every((v) => nat(v, 5))) hero.ranks = [Math.max(1, raw.ranks[0]), raw.ranks[1], raw.ranks[2]];
  if (Array.isArray(raw.talents) && raw.talents.length === 3 && raw.talents.every((v) => nat(v, hero.level)) &&
      raw.talents.reduce((a, b) => a + b, 0) <= hero.level) hero.talents = raw.talents.slice();
  for (const { upgrade: [up], keystone: [key] } of HEROES[hero.hue].branches) {
    if (raw.upgrades?.[up] === true) hero.upgrades[up] = true;
    if (hero.upgrades[up] && raw.keystone === key) hero.keystone = key;
  }
  if (Array.isArray(raw.relays)) hero.relays = hero.relays.map((_, i) => raw.relays[i] === true);
  if (Array.isArray(raw.tactics)) hero.tactics = [...new Set(raw.tactics.filter((t) => Object.hasOwn(TACTICS, t)))];
  if (hero.tactics.includes(raw.tactic)) hero.tactic = raw.tactic;
  if (Number.isFinite(raw.tacticCharge)) hero.tacticCharge = Math.max(0, Math.min(1, raw.tacticCharge));
  if (COMPANIONS.some((c) => c.id === raw.companion)) hero.companion = raw.companion;
  for (const key of ['kills', 'reagents', 'fish', 'seen']) {
    hero[key] = Object.fromEntries(Object.entries(raw[key] ?? {}).slice(0, 100).filter(([k, v]) =>
      /^[\w -]{1,48}$/.test(k) && !Object.hasOwn(Object.prototype, k) && (key === 'seen' ? v === true : nat(v, 1e7))));
  }
  if (Array.isArray(raw.events)) hero.events = raw.events.slice(0, 40)
    .filter((e) => typeof e?.text === 'string' && Number.isFinite(e.t))
    .map(({ t, text }) => ({ t, text: text.slice(0, 180) }));
  return hero;
}

export async function importHeroFile(file) {
  if (!file) throw new Error('No hero file selected');
  if (file.size > 512 * 1024) throw new Error('Hero file too large');
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('Invalid WAYBOUND hero');
  }
  return sanitizeHero(data);
}
