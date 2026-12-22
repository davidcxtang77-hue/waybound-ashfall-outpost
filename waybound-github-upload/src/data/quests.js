// Main quest chain ("Break the blockade": six relays) and repeatable bounties.
import { REGIONS } from './regions.js';

export const MAIN = {
  title: 'Break the blockade',
  intro:
    "Garrison remnants have sealed Ruun's Rest. Beneath the outpost, six garrison vaults broadcast a tracking signal searching for the foundling. Destroy each relay and defeat the commander guarding it.",
};

export const relays = () =>
  REGIONS.map((r, i) => ({ id: 'relay' + i, title: r.title, goal: `Defeat ${r.boss} and destroy ${r.relay}`, depth: i + 1 }));

// Bounties offered in the journal; one active at a time. kind: 'slay' | 'open' | 'commander' | 'deserter'.
export const BOUNTIES = [
  { kind: 'slay', type: 'trooper', count: 15, reward: 60, title: 'Thin the ranks' },
  { kind: 'slay', type: 'riot', count: 6, reward: 70, title: 'Break the shield wall' },
  { kind: 'slay', type: 'marksman', count: 6, reward: 70, title: 'Counter-snipe' },
  { kind: 'open', count: 5, reward: 80, title: 'Buried fortune', detail: 'Open supply crates' },
  { kind: 'slay', type: 'heavy', count: 4, reward: 90, title: 'Heavy hitters' },
  { kind: 'commander', count: 1, reward: 150, title: 'Officer hunt', detail: 'Defeat any commander' },
  { kind: 'deserter', count: 1, reward: 120, title: 'Catch the deserter', detail: 'Catch a deserter trooper' },
];
