// Random names for the lobby die button; frontier flavoured, original.
export const NAMES = [
  'Kael', 'Vessa', 'Doran', 'Mirek', 'Talia', 'Brask', 'Oryn', 'Selka', 'Jaxen', 'Nira',
  'Corvin', 'Ysolde', 'Tavik', 'Rhen', 'Lira', 'Dax', 'Sorrel', 'Venn', 'Kira', 'Paz',
  'Teff', 'Ardo', 'Mavi', 'Zeb', 'Quell', 'Imra', 'Rook', 'Sabe', 'Teva', 'Lorn', 'Hesk', 'Cyra',
];

export function randomName(prev) {
  let n;
  do n = NAMES[Math.floor(Math.random() * NAMES.length)];
  while (n === prev);
  return n;
}
