// The three heroes. Ids are kept from earlier saves: luke = Kael (melee), din = Vessa (ranged),
// grogu = Wren (caster).
export const HEROES = [
  {
    id: 'luke',
    name: 'Kael Ashwarden',
    short: 'Kael',
    role: 'Ember duelist',
    resource: 'Resolve',
    weapon: 'saber',
    theme: '#ffa53e',
    description: 'A scarred wanderer with an ember-forged blade. Carve through the line, then call down the sun to mend.',
    hp: 120, mana: 80, range: 45, pace: 0.5, trainedPace: 0.35,
    armor: 3, speed: 0, critical: 5, radius: 4,
    skills: [
      ['Ember arc', 'saber', 'Cut through nearby foes with a sweeping blazing arc. Deflects bolts mid-swing.'],
      ['Cinder cyclone', 'cyclone', 'Spin your blade to hit every foe around you and knock them back.'],
      ['Sunfall', 'surge', 'Call down a pillar of light on your target and mend a quarter of your life.'],
    ],
    branches: [
      { name: 'Form', upgrade: ['fullCircle', 'Full circle', 'Sweep a full circle with a longer reach.'],
        keystone: ['deflection', 'Deflection', 'Critical blade hits heal 2% of your life. Deflected bolts fly back at the shooter.'] },
      { name: 'Fury', upgrade: ['forcePull', 'Ember chain', 'Pull foes into blade reach and stun them.'],
        keystone: ['momentum', 'Momentum', 'End each dodge with a smaller cyclone at half damage.'] },
      { name: 'Light', upgrade: ['doubleSurge', 'Twin sunfall', 'Strike twice, the second time at half damage. Each strike shocks for three seconds.'],
        keystone: ['serenity', 'Serenity', 'Each blade hit on a shocked foe restores 4 Resolve and recharges Sunfall by 0.5 s.'] },
    ],
  },
  {
    id: 'din',
    name: 'Vessa Holt',
    short: 'Vessa',
    role: 'Frontier gunslinger',
    resource: 'Fuel',
    weapon: 'blaster',
    theme: '#5fd0c8',
    description: 'A dust-road marshal with a long rifle and a brass fuel tank. Keep your distance, burn the line, then let the rockets fly.',
    hp: 98, mana: 90, range: 167, pace: 0.47, trainedPace: 0.31,
    armor: 2, speed: 12, critical: 10, radius: 4,
    skills: [
      ['Rifle shot', 'blaster', 'Fire a quick bolt from your rifle at your target.'],
      ['Firebrand', 'flame', 'Roast nearby foes with your tank-fed flamethrower, rooting and burning them for three seconds.'],
      ['Rocket volley', 'birds', 'Launch a volley of small rockets across a wide area around your target.'],
    ],
    branches: [
      { name: 'Gunslinger', upgrade: ['piercing', 'Piercing bolt', 'Bolts pass through up to two more foes.'],
        keystone: ['fanHammer', 'Fan the hammer', 'Every fourth shot fires a fan of five bolts.'] },
      { name: 'Flame', upgrade: ['napalm', 'Napalm', 'The flame leaves burning ground for three seconds.'],
        keystone: ['jetDive', 'Rocket leap', 'Dodge becomes a longer, harder-burning tank leap.'] },
      { name: 'Arsenal', upgrade: ['swarm', 'Barrage', 'Launch half again as many rockets.'],
        keystone: ['smokescreen', 'Smokescreen', 'Each dodge vents a cloud of hot smoke that stuns nearby foes for a second.'] },
    ],
  },
  {
    id: 'grogu',
    name: 'Wren of the Ash',
    short: 'Wren',
    role: 'Ashling mystic',
    resource: 'Aether',
    weapon: 'force',
    theme: '#8fd3ff',
    description: 'A small hooded ashling with a singing crystal. Shove foes aside, hold them still, then slam them down.',
    hp: 88, mana: 112, range: 146, pace: 0.62, trainedPace: 0.42,
    armor: 0, speed: 0, critical: 5, radius: 3,
    skills: [
      ['Aether push', 'push', 'Shove one foe with a burst of aether.'],
      ['Stasis', 'hold', 'Freeze nearby foes in place for two seconds and lock coolant into ice.'],
      ['Stone slam', 'slam', 'Lift a cargo crate and slam it on your target. Melts ice and ignites foes in the blast.'],
    ],
    branches: [
      { name: 'Push', upgrade: ['chainPush', 'Chain push', 'Each push arcs to two more nearby foes.'],
        keystone: ['tempest', 'Tempest', 'Pushes stun for half a second and gain 10% critical chance.'] },
      { name: 'Hold', upgrade: ['crush', 'Crush', 'Held foes take 30% more damage.'],
        keystone: ['stillness', 'Stillness', 'Each dodge releases a small stasis.'] },
      { name: 'Slam', upgrade: ['rockfall', 'Rockfall', 'Slam two more crates around your target.'],
        keystone: ['wildfire', 'Wildfire', 'Each slam leaves a burning fuel pool for four seconds.'] },
    ],
  },
];

// Lobby shows the reference order: melee, caster, ranged.
export const LOBBY_ORDER = [0, 2, 1];

export const SKILL_LEVELS = [1, 2, 5];
export const SKILL_MAX_RANK = 5;
export const MANA_COST = [0, 22, 32];

export const ATTRIBUTES = [
  ['Might', 'might', '+10% damage'],
  ['Vitality', 'vitality', '+16 life and +1 defense'],
  ['Focus', 'focus', '+10 resource and +1.15 regen/s'],
];

// trainFactor shrinks as the hero levels, speeding up the basic attack (reference ZC).
export const trainFactor = (level) => Math.max(0, Math.min(6, 10 - level));
export const xpToNext = (level) => 80 + level * 20 + trainFactor(level) * 10;
