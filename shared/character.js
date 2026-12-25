// Character choices. The browser draws them and the server checks them.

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

export const DEFAULT_LOOK = { hair: 'brown', skin: 'peach', outfit: 'teal' };

export function isLook(value) {
  return Object.entries(LOOK_OPTIONS).every(
    ([part, choices]) => typeof value?.[part] === 'string' && Object.hasOwn(choices, value[part]),
  );
}

export function createRandomLook() {
  const pick = (choices) => {
    const names = Object.keys(choices);
    return names[Math.floor(Math.random() * names.length)];
  };
  return Object.fromEntries(
    Object.entries(LOOK_OPTIONS).map(([part, choices]) => [part, pick(choices)]),
  );
}
