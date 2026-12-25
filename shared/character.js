// Character choices. The browser draws them and the server checks them.

/** Parts that come in colors. */
export const LOOK_OPTIONS = {
  hair: {
    brown: ['#4a2b2c'],
    black: ['#221c28'],
    blonde: ['#d9a441'],
    red: ['#a8452f'],
    silver: ['#b9c0c9'],
    violet: ['#6c4a9e'],
  },
  skin: {
    porcelain: ['#f3cda8'],
    peach: ['#e8b48a'],
    honey: ['#c68a5e'],
    chestnut: ['#94603e'],
    cocoa: ['#6b4331'],
  },
  // Outfits have a second, darker color for their shaded side.
  outfit: {
    teal: ['#3f8f8b', '#2b6668'],
    crimson: ['#c04a55', '#7d2b3d'],
    gold: ['#d79b45', '#9a652b'],
    blue: ['#5a74c4', '#3a4b8c'],
    green: ['#5a9a54', '#376a3f'],
    white: ['#e4dccb', '#a89f95'],
  },
};

/** Parts that come in shapes. The first of each is for characters saved before it existed. */
export const LOOK_SHAPES = {
  hairstyle: ['short', 'long', 'ponytail', 'bun', 'spiky', 'curly'],
  hat: ['none', 'cap', 'beanie', 'crown', 'wizard', 'headphones'],
  glasses: ['none', 'round', 'shades'],
};
const COLOR_PARTS = Object.entries(LOOK_OPTIONS).map(([part, colors]) => [
  part,
  Object.keys(colors),
]);
const SHAPE_PARTS = Object.entries(LOOK_SHAPES);
const BARE_CHANCE = 0.6;

/** A clean copy of a character with every part filled in, or null if it isn't a valid one. */
export function toLook(value) {
  const look = {};
  for (const [part] of COLOR_PARTS) look[part] = value?.[part];
  for (const [part, names] of SHAPE_PARTS) look[part] = value?.[part] ?? names[0];
  const isValid = [...COLOR_PARTS, ...SHAPE_PARTS].every(([part, names]) =>
    names.includes(look[part]),
  );
  return isValid ? look : null;
}

export const DEFAULT_LOOK = toLook({ hair: 'brown', skin: 'peach', outfit: 'teal' });

function pick(names) {
  // Most people start without a hat or glasses, so that hairstyles can be seen.
  if (names[0] === 'none' && Math.random() < BARE_CHANCE) return 'none';
  return names[Math.floor(Math.random() * names.length)];
}

export function createRandomLook() {
  return Object.fromEntries(
    [...COLOR_PARTS, ...SHAPE_PARTS].map(([part, names]) => [part, pick(names)]),
  );
}
