// The 22 rebindable actions. Keys are the default (QWERTY) letter; settings.keys remaps them.
export const ACTIONS = [
  ['w', 'Move up'],
  ['a', 'Move left'],
  ['s', 'Move down'],
  ['d', 'Move right'],
  ['f', 'Attack'],
  ['q', 'First skill'],
  ['r', 'Second skill'],
  [' ', 'Dodge'],
  ['1', 'Tonic'],
  ['x', 'Commander tactic'],
  ['e', 'Interact'],
  ['t', 'Return to town'],
  ['i', 'Inventory'],
  ['k', 'Skill tree'],
  ['m', 'Map'],
  ['j', 'Journal'],
  ['c', 'Character'],
  ['p', 'Companions'],
  ['n', 'Bestiary'],
  ['g', 'Scanner'],
  ['v', 'Toggle sound'],
  ['h', 'Controls'],
];

export const boundKey = (keys, action) => keys?.[action] ?? action;

export function keyLabel(keys, action) {
  const k = boundKey(keys, action);
  return k === ' ' ? 'Space' : k.toUpperCase();
}

export const moveLabel = (keys) => ['w', 'a', 's', 'd'].map((a) => keyLabel(keys, a)).join('');

// Normalise a KeyboardEvent into a lowercase key, using the physical key for non-latin layouts.
export function eventKey(e) {
  if (/^Digit[0-9]$/.test(e.code)) return e.code.slice(-1);
  const k = (e.key || '').toLowerCase();
  if (k.length === 1 && !/[a-z0-9 ]/.test(k) && /^Key[A-Z]$/.test(e.code)) return e.code.slice(-1).toLowerCase();
  return k;
}

const PASSTHROUGH = ['escape', 'tab', 'enter', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'];

// Map a pressed key back to its action id (or a passthrough key name).
export function actionFor(keys, key) {
  if (PASSTHROUGH.includes(key)) return key;
  const hit = ACTIONS.find(([a]) => boundKey(keys, a) === key);
  if (hit) return hit[0];
  return key === 'b' ? 'i' : null;
}

// Rebind one action; swaps with whatever action previously used that key.
export function rebind(settings, action, key) {
  if (!/^[a-z0-9 ]$/.test(key)) return false;
  const prev = ACTIONS.find(([a]) => boundKey(settings.keys, a) === key);
  const old = boundKey(settings.keys, action);
  settings.keys = { ...settings.keys, [action]: key };
  if (prev && prev[0] !== action) settings.keys[prev[0]] = old;
  return true;
}

export function setAzerty(settings, on) {
  settings.keys = on ? { w: 'z', a: 'q', q: 'a' } : {};
}
