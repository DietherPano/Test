const cache = new Map();
const channels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

/** Moves a "#rrggbb" color toward another. An amount of 0 keeps it, and 1 gives the other. */
export function mix(from, to, amount) {
  if (amount === 0) return from;
  const key = `${from}${to}${amount}`;
  if (!cache.has(key)) {
    const target = channels(to);
    const mixed = channels(from).map((value, i) =>
      Math.round(value + (target[i] - value) * amount),
    );
    cache.set(key, `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`);
  }
  return cache.get(key);
}

// Shadows lean toward purple and highlights toward candlelight, which looks richer than gray.
export const darken = (color, amount) => mix(color, '#1b1230', amount);
export const lighten = (color, amount) => mix(color, '#fff0c8', amount);
