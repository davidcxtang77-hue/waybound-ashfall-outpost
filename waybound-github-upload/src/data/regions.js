// Six garrison vaults beneath Ruun's Rest. Depth d uses region (d-1) % 6.
export const REGIONS = [
  {
    id: 0, title: 'Garrison Tunnels', boss: 'Ashfall Commander', bossLook: { armor: '#b8a070', trim: '#8a1c1c', helm: 'officer' },
    minions: ['trooper', 'riot', 'marksman', 'scout'],
    stone: ['#191b27', '#252939', '#363947', '#484951', '#61616a', '#888477'],
    accent: '#ff973f', liquid: '#326079', mist: '#989fb3', floor: 'plate',
    tactic: 'detonator', relay: 'the garrison uplink',
  },
  {
    id: 1, title: 'Coolant Works', boss: 'Shore Commander', bossLook: { armor: '#a89a78', trim: '#3a8a96', helm: 'shore' },
    minions: ['shore', 'scout', 'comms', 'riot', 'mortar'],
    stone: ['#101f26', '#172e35', '#223b40', '#2c4a4c', '#42605d', '#63827c'],
    accent: '#5ae4d1', liquid: '#378ba5', mist: '#629c9a', floor: 'grate',
    tactic: 'shield', relay: 'the coolant pumps',
  },
  {
    id: 2, title: 'Cinder Vault', boss: 'Incinerator Captain', bossLook: { armor: '#6a5e54', trim: '#e2581e', helm: 'flame' },
    minions: ['heavy', 'trooper', 'scout', 'comms'],
    stone: ['#24151d', '#321f26', '#432b30', '#553433', '#703e32', '#98553a'],
    accent: '#ff7834', liquid: '#e44415', mist: '#bb7055', floor: 'rock',
    tactic: 'incinerate', relay: 'the cinder forge',
  },
  {
    id: 3, title: 'Black Archive', boss: 'Wraith Captain', bossLook: { armor: '#24252c', trim: '#59e07a', helm: 'death' },
    minions: ['comms', 'marksman', 'shore', 'heavy', 'mortar'],
    stone: ['#1c172b', '#29223a', '#36314a', '#463956', '#5a496b', '#766788'],
    accent: '#c092fd', liquid: '#713ace', mist: '#9182c4', floor: 'tile',
    tactic: 'mark', relay: 'the data vault',
  },
  {
    id: 4, title: 'Overgrown Hangar', boss: 'Thornwood Captain', bossLook: { armor: '#6a6656', trim: '#4f7a3a', helm: 'scout' },
    minions: ['incinerator', 'purge', 'mortar', 'scout', 'shore'],
    stone: ['#122123', '#223633', '#31433a', '#3d5342', '#647356', '#95a474'],
    accent: '#b8e974', liquid: '#49b585', mist: '#638957', floor: 'moss',
    tactic: 'drone', relay: 'the hangar beacon',
  },
  {
    id: 5, title: 'Frost Relay', boss: 'Frost Commander', bossLook: { armor: '#a8b0bc', trim: '#c0392b', helm: 'snow' },
    minions: ['jet', 'snowmark', 'marksman', 'riot', 'heavy'],
    stone: ['#171c38', '#242d4a', '#354362', '#475b78', '#6892ae', '#a0cbdf'],
    accent: '#83e2ff', liquid: '#61b8ff', mist: '#818eca', floor: 'ice',
    tactic: 'cryo', relay: 'the frost array',
  },
];

export const regionFor = (depth) => REGIONS[(Math.max(1, depth) - 1) % REGIONS.length];

// Commander tactics (keeper-echo equivalent), learned by defeating each region's commander.
export const TACTICS = {
  detonator: { name: 'Thermal detonator', icon: 'detonator', detail: 'Throw a detonator at your target. It blasts everything nearby.', charge: 8 },
  shield: { name: 'Riot shield', icon: 'shieldT', detail: 'Raise a deflector for three seconds that blocks all damage.', charge: 10 },
  incinerate: { name: 'Incinerate', icon: 'flame', detail: 'Send a wave of fire rolling ahead of you.', charge: 8 },
  mark: { name: 'Death mark', icon: 'mark', detail: 'Mark every visible foe. Marked foes take 50% more damage for six seconds.', charge: 10 },
  drone: { name: 'Scout drone', icon: 'drone', detail: 'Deploy a drone that fires at nearby foes for ten seconds.', charge: 12 },
  cryo: { name: 'Cryo grenade', icon: 'cryo', detail: 'Freeze every foe around your target for three seconds.', charge: 9 },
};
