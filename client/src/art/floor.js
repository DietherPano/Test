import { toMap } from '../game/projection.js';
import { darken, mix } from './color.js';

const BRASS = '#d79b45';
const DARK_WOOD = '#4b2f2c';
const FLOOR_THICKNESS = 10;
const MOONLIGHT = '#b4c4ec';
const WOODS = ['#94603f', '#8a583b', '#9c6845', '#845238'];
// Square blocks of four planks, each turned a quarter from the next.
const BLOCK = 32;
const PLANK = 8;
const BORDER = { width: 10, inlay: 6 };
const CARPET_RADIUS = 26;
const MOTIF_GAP = 32;
export const WINDOW_WIDTH = 32;

function carpetColor(fromMiddle, y, { edge, base, pattern }) {
  const distance = Math.abs(fromMiddle);
  if (distance >= 24) return edge;
  if (distance >= 22) return BRASS;
  if (distance >= 20) return edge;
  if (distance >= 19) return pattern;
  // A square on the map looks like a diamond on screen.
  const fromCenter = Math.max(distance, Math.abs((y % MOTIF_GAP) - MOTIF_GAP / 2));
  if (fromCenter < 2) return BRASS;
  if (fromCenter < 5) return edge;
  if (fromCenter < 9) return pattern;
  if (fromCenter < 10) return BRASS;
  const fromGap = Math.max(distance, Math.abs(((y + MOTIF_GAP / 2) % MOTIF_GAP) - MOTIF_GAP / 2));
  return fromGap < 2 ? pattern : base;
}

function parquetColor(x, y) {
  const column = Math.floor(x / BLOCK);
  const row = Math.floor(y / BLOCK);
  const across = (column + row) % 2 ? x % BLOCK : y % BLOCK;
  const plank = Math.floor(across / PLANK);
  const wood = WOODS[(plank * 3 + column * 5 + row * 7) % WOODS.length];
  const isSeam = across % PLANK < 1 || x % BLOCK < 1 || y % BLOCK < 1;
  return isSeam ? darken(wood, 0.25) : wood;
}

/** How brightly the moon shines here through a side window, from 0 to 1. */
function moonlightAt(x, y, sideWindows) {
  if (x < 12 || x > 60) return 0;
  const start = sideWindows.find((side) => y > side + 1 && y < side + WINDOW_WIDTH - 1);
  if (start === undefined) return 0;
  // The bars of the window leave a shadow in the middle.
  if (Math.abs(y - start - WINDOW_WIDTH / 2) < 1.5 || Math.abs(x - 34) < 1.5) return 0;
  return x < 34 ? 0.36 : 0.24;
}

function materialAt(x, y, { width, length, carpet }) {
  const fromMiddle = x - width / 2;
  if (Math.abs(fromMiddle) < CARPET_RADIUS) return carpetColor(fromMiddle, y, carpet);
  const fromEdge = Math.min(x, y, width - x, length - y);
  if (fromEdge >= BORDER.width) return parquetColor(x, y);
  return fromEdge >= BORDER.inlay && fromEdge < BORDER.inlay + 1.5 ? BRASS : '#5d3a30';
}

/** The floor's color at a position measured from the corner of the room, or null outside it. */
function floorColor(x, y, size) {
  if (x < 0 || y < 0 || x >= size.width || y >= size.length) return null;
  const color = mix(materialAt(x, y, size), MOONLIGHT, moonlightAt(x, y, size.sideWindows));
  // Walls keep light off the floor beside them.
  const fromWall = Math.min(x, y);
  if (fromWall < 4) return darken(color, 0.5);
  return fromWall < 9 ? darken(color, 0.25) : color;
}

/** The floor's edge, seen from the front as if the room were a model on a table. */
function edgeColor(x, y, size) {
  for (let depth = 1; depth <= FLOOR_THICKNESS; depth++) {
    const above = toMap(x, y - depth);
    if (floorColor(above.x, above.y, size)) {
      if (depth === 1) return BRASS;
      return above.y > size.length - FLOOR_THICKNESS - 2 ? DARK_WOOD : '#331f22';
    }
  }
  return null;
}

/** Paints the floor. `corner` is where its far corner goes in the picture. */
export function paintFloor(rect, size, corner, canvasSize) {
  const colorAt = (canvasX, canvasY) => {
    const x = canvasX - corner.x + 0.5;
    const y = canvasY - corner.y + 0.5;
    const map = toMap(x, y);
    return floorColor(map.x, map.y, size) ?? edgeColor(x, y, size);
  };
  for (let y = corner.y; y < canvasSize.height; y++) {
    let start = 0;
    let color = null;
    // Neighbouring pixels are often the same color, so paint them in runs.
    for (let x = 0; x <= canvasSize.width; x++) {
      const next = x < canvasSize.width ? colorAt(x, y) : null;
      if (next === color) continue;
      if (color) rect(color, start, y, x - start, 1);
      start = x;
      color = next;
    }
  }
}
