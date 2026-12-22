// Garrison trooper roster. Each entry reuses the stats of one reference archetype (noted in `ref`)
// and adds its own look and attack style.
//   melee attacks: 'jab' (point-blank burst), 'baton', 'knife', 'slam', 'staff', 'dive'
//   ranged attacks: 'bolt', 'jammer', 'mortar', 'firebomb', 'snipe'
export const ENEMIES = {
  deserter: {
    ref: 'thief', name: 'Deserter trooper', life: 78, speed: 67, damage: 0, flees: true,
    look: { armor: '#7a7468', trim: '#8a6b4a', helm: 'storm', weapon: 'sack', size: 1 },
    lore: 'Abandoned his post with a pouch of garrison coin. Catch him before he slips away.',
  },
  mortar: {
    ref: 'widow', name: 'Mortar trooper', life: 25, speed: 34, damage: 5, reach: 98, period: 2.6, ranged: true, attack: 'mortar',
    look: { armor: '#7e8478', trim: '#5a6b4a', helm: 'storm', weapon: 'tube', pack: true, size: 1 },
    lore: 'Lobs shells that land a moment later. Watch for the red target ring.',
  },
  trooper: {
    ref: 'imp', name: 'Ash trooper', life: 22, speed: 36, damage: 6, reach: 21, period: 1.16, attack: 'jab',
    look: { armor: '#8a909c', trim: '#a8321f', helm: 'storm', weapon: 'blaster', size: 1 },
    lore: 'The backbone of the remnant garrison. Fires point-blank bursts.',
  },
  riot: {
    ref: 'skeleton', name: 'Riot trooper', life: 35, speed: 26, damage: 8, reach: 24, period: 1.6, attack: 'baton',
    look: { armor: '#6e7480', trim: '#2e4a7a', helm: 'storm', weapon: 'baton', shield: true, size: 1 },
    lore: 'Carries a riot shield and a shock baton. Shrugs off frontal blows.',
  },
  scout: {
    ref: 'hound', name: 'Scout trooper', life: 24, speed: 47, damage: 6, reach: 23, period: 1.3, attack: 'knife',
    look: { armor: '#6a6656', trim: '#4a5a3a', helm: 'scout', weapon: 'knife', size: 0.92 },
    lore: 'Light armour, fast legs. Flanks and slashes with a hooked knife.',
  },
  marksman: {
    ref: 'archer', name: 'Marksman trooper', life: 22, speed: 24, damage: 8, reach: 118, period: 2.3, ranged: true, attack: 'bolt',
    look: { armor: '#8a909c', trim: '#2e4a7a', helm: 'storm', weapon: 'rifle', pauldron: '#c8a050', size: 1 },
    lore: 'Hangs back and fires aimed bolts from a long rifle.',
  },
  shore: {
    ref: 'wraith', name: 'Tide trooper', life: 31, speed: 33, damage: 8, reach: 26, period: 1.4, attack: 'jab',
    look: { armor: '#a89a78', trim: '#3a7a86', helm: 'shore', weapon: 'blaster', size: 1 },
    lore: 'Coastal garrison troops in sand-striped armour.',
  },
  comms: {
    ref: 'warlock', name: 'Comms trooper', life: 28, speed: 22, damage: 10, reach: 104, period: 2.2, ranged: true, attack: 'jammer',
    look: { armor: '#7e8490', trim: '#5a4a8a', helm: 'storm', weapon: 'antenna', pack: true, size: 1 },
    lore: 'Broadcasts a jamming pulse that drags at your limbs.',
  },
  heavy: {
    ref: 'golem', name: 'Heavy trooper', life: 55, speed: 18, damage: 14, reach: 32, period: 1.95, attack: 'slam',
    look: { armor: '#5e646e', trim: '#a8321f', helm: 'heavy', weapon: 'repeater', size: 1.3 },
    lore: 'Hauls a repeating cannon and stomps the deck hard enough to stagger.',
  },
  incinerator: {
    ref: 'rotcap', name: 'Incinerator trooper', life: 28, speed: 25, damage: 10, reach: 93, period: 2.3, ranged: true, attack: 'firebomb',
    look: { armor: '#6a5e54', trim: '#d46a2a', helm: 'flame', weapon: 'flamer', pack: true, size: 1 },
    lore: 'Throws incendiary canisters that leave burning pools.',
  },
  purge: {
    ref: 'briar', name: 'Hunter trooper', life: 58, speed: 24, damage: 11, reach: 29, period: 2.1, attack: 'staff',
    look: { armor: '#2a2c33', trim: '#c23a2a', helm: 'purge', weapon: 'staff', size: 1.12 },
    lore: 'Black-armoured hunters of mystics with electrostaffs.',
  },
  jet: {
    ref: 'frostwing', name: 'Jet trooper', life: 23, speed: 58, damage: 8, reach: 22, period: 1.5, attack: 'dive', flies: true,
    look: { armor: '#8a909c', trim: '#d8a040', helm: 'jet', weapon: 'blaster', jetpack: true, size: 1 },
    lore: 'Rocket packs carry them over the fight before they dive in.',
  },
  snowmark: {
    ref: 'seer', name: 'Snow marksman', life: 26, speed: 19, damage: 9, reach: 125, period: 2.4, ranged: true, attack: 'snipe',
    look: { armor: '#a8b0bc', trim: '#3a6a9a', helm: 'snow', weapon: 'rifle', cape: '#e8ecf0', size: 1 },
    lore: 'Patient cold-weather snipers. Their charged shots chill on impact.',
  },
  commander: {
    ref: 'guardian', name: 'Commander', life: 358, speed: 27, damage: 16, reach: 34, period: 1.6, attack: 'boss', boss: true,
    look: { armor: '#b8a070', trim: '#8a1c1c', helm: 'officer', weapon: 'rifle', pauldron: '#e0b050', size: 1.6 },
    lore: 'Remnant officers guarding each signal relay.',
  },
};

// Order shown in the bestiary.
export const BESTIARY_ORDER = ['trooper', 'riot', 'scout', 'marksman', 'shore', 'comms', 'heavy', 'mortar', 'incinerator', 'purge', 'jet', 'snowmark', 'deserter', 'commander'];

// Elite modifiers.
export const ELITE_MODS = {
  volatile: { title: 'Volatile', color: '#ff964b', detail: 'Its power cell explodes after a short delay.' },
  shielded: { title: 'Shielded', color: '#91dfff', detail: 'A deflector absorbs the first blows.' },
  swift: { title: 'Swift', color: '#ffe27a', detail: 'Moves and attacks faster.' },
  vampiric: { title: 'Blood-fed', color: '#9cf28f', detail: 'Heals whenever it lands a hit.' },
};

// Difficulty presets (reference: Pilgrim, Nightfall, Torment).
export const DIFFICULTIES = [
  { name: 'Scout', life: 1, damage: 1, gold: 1, xp: 1, bonus: 0, summary: 'Standard squads and rewards.' },
  { name: 'Veteran', life: 1.55, damage: 1.4, gold: 1.5, xp: 1.3, bonus: 1, summary: 'Tougher squads. +50% credits, +30% XP and gear one depth higher.' },
  { name: 'Ashborn', life: 2.45, damage: 1.92, gold: 2, xp: 1.65, bonus: 2, summary: 'Lethal squads. Double credits, +65% XP and gear two depths higher.' },
];

// Depth scaling (reference formula).
export function scaleEnemy(type, depth, elite, difficulty = DIFFICULTIES[0]) {
  const b = ENEMIES[type];
  const boss = !!b.boss;
  const a = 1 + (depth - 1) * 0.26 + (depth - 1) ** 1.2 * 0.035;
  const life = Math.round(
    b.life * a * (elite ? 1.95 : 1) * (boss ? 1 + Math.min(25, depth - 1) * 0.051 : 1) * difficulty.life + (boss ? Math.max(0, 10 - depth) * 40 : 0),
  );
  // Harder than the reference curve: hits land heavier and keep climbing with depth.
  const damage = Math.round((b.damage * 1.12 + depth * 1.06) * (elite ? 1.38 : 1) * difficulty.damage);
  return { life, damage };
}
