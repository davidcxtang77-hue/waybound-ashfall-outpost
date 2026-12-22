// Ruun's Rest layout. Coordinates follow the reference town footprint
// (103x63 cells of 8 px, origin -520,-176) so walk paths and camera framing match.
export const TOWN_GRID = { w: 103, h: 63, sx: 8, sy: 8, ox: -520, oy: -176 };

export const TOWN_TARGETS = [
  { kind: 'gate', id: 'gate', name: 'Cinder Gate', x: 53, y: -58 },
  { kind: 'npc', id: 'armorer', name: 'Armorer', x: -140, y: -19, look: 'armorer' },
  { kind: 'npc', id: 'medic', name: 'Field Medic', x: 150, y: 16, look: 'medic' },
  { kind: 'npc', id: 'trader', name: 'Frontier Trader', x: -135, y: 72, look: 'trader' },
  { kind: 'stash', id: 'stash', name: 'Cargo Stash', x: 117, y: 57 },
  { kind: 'npc', id: 'cantina', name: 'Cantina Keeper', x: -93, y: 270, look: 'cantina' },
  { kind: 'npc', id: 'tuner', name: 'Crystal Tuner', x: 169, y: 259, look: 'tuner' },
  { kind: 'stone', id: 'beacon', name: 'Nav Beacon', x: 58, y: 224 },
  { kind: 'npc', id: 'archive', name: 'Lore Archive', x: -232, y: -1, look: 'archivist' },
  { kind: 'pier', id: 'pier', name: 'Landing Pier', x: -50, y: 98 },
  { kind: 'yard', id: 'yard', name: 'Training Yard', x: -300, y: 18 },
];

// Training yard footprint west of town.
export function inYard(x, y) {
  return x >= -490 && x < -270 && y >= (x < -312 ? -48 : -8) && y <= (x < -312 ? 83 : 49);
}

// Blocked rectangles: buildings, cliffs, the gate arch and props.
export function townBlocked(x, y) {
  const A = Math.abs;
  return (
    y < -119 || x < -271 || x > 274 || y > 301 ||
    (y < -47 && A(x + 157) < 68) || // armorer forge
    (y < -15 && y > -110 && A(x - 178) < 67) || // medic clinic
    (A(x - 53) < 42 && y < -66) || // gate arch
    (A(x + 186) < 37 && A(y - 46) < 17) || // trader stall
    (A(x + 16) < 18 && A(y - 211) < 9) || // vaporator
    (A(x + 54) < 15 && A(y - 12) < 7) || // campfire ring
    (A(x + 152) < 63 && y > 217 && y < 251) || // cantina
    (A(x - 192) < 62 && A(y - 215) < 26) // tuner workshop
  );
}

// River crossing the south of the square; the pier extends into it.
export const RIVER = { y0: 112, y1: 168 };
export const BRIDGE = { x0: 92, x1: 132 };

export const NPC_LINES = {
  armorer: ['Starsteel is not for sale. But I can temper what you carry.', 'Steel remembers.'],
  medic: ['Tonic, fresh from the tanks. Mostly fresh.', 'Bring me reagents and I will brew.'],
  trader: ['Credits for scrap, scrap for credits.', 'Garrison surplus, no questions.'],
  cantina: ['Take a seat. The spotchka is cold.', 'Need a hand down there? Plenty of drifters here.'],
  tuner: ['Crystal sings if you listen.', 'Slot a cell, pair it, feel the difference.'],
  archive: ['Every trooper type is logged here.', 'The holocron remembers what you defeat.'],
};
