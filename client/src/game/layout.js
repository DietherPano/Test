import { toScreen } from './projection.js';

// The shape of the hall: where things stand and where you can walk. Nothing here draws.

export const TILE = 16;
export const COLUMNS = 21;
export const WALL_ROWS = 3;
export const CARPET_COLUMN = 10;
/** The far corner of the floor, in map pixels. */
export const FLOOR = { x: TILE, y: WALL_ROWS * TILE };
const SLOT_COLUMNS = [3, 7, 13, 17];
const PROP_COLUMNS = [5, 15];
const FIRST_SLOT_ROW = 7;
const SLOT_ROW_GAP = 4;
// The corners of the visitor's feet, relative to their position.
const FEET = [
  [-4, -3],
  [4, -3],
  [-4, 2],
  [4, 2],
];

/** The pixel at the middle of a tile. */
export const centerOf = (tile) => tile * TILE + TILE / 2;
export const tileAt = (x, y) => ({ x: Math.floor(x / TILE), y: Math.floor(y / TILE) });

export function slotTile(slot) {
  return {
    x: SLOT_COLUMNS[slot % SLOT_COLUMNS.length],
    y: FIRST_SLOT_ROW + Math.floor(slot / SLOT_COLUMNS.length) * SLOT_ROW_GAP,
  };
}

export function createLayout(slots) {
  const slotRows = slots / SLOT_COLUMNS.length;
  const rows = FIRST_SLOT_ROW + slotRows * SLOT_ROW_GAP;
  const slotTiles = Array.from({ length: slots }, (_, slot) => slotTile(slot));
  const props = Array.from({ length: slotRows }, (_, row) =>
    PROP_COLUMNS.map((x) => ({
      x,
      y: FIRST_SLOT_ROW + row * SLOT_ROW_GAP,
      type: row % 2 ? 'plant' : 'pillar',
    })),
  ).flat();
  const occupied = new Set([...slotTiles, ...props].map(({ x, y }) => `${x},${y}`));

  function isSolid({ x, y }) {
    const isOutside = x < 1 || x >= COLUMNS - 1 || y < WALL_ROWS || y >= rows - 1;
    return isOutside || occupied.has(`${x},${y}`);
  }

  /** Whether someone standing at this pixel would overlap something solid. */
  function isBlocked(x, y) {
    return FEET.some(([dx, dy]) => isSolid(tileAt(x + dx, y + dy)));
  }

  /** The closest pedestal within `reach` pixels, or null. */
  function findSlotNear({ x, y }, reach) {
    let nearest = null;
    let nearestDistance = reach;
    slotTiles.forEach((tile, slot) => {
      const distance = Math.hypot(centerOf(tile.x) - x, centerOf(tile.y) - y);
      if (distance >= nearestDistance) return;
      nearest = slot;
      nearestDistance = distance;
    });
    return nearest;
  }

  /** The pedestal drawn at this spot on screen, counting its trophy and plaque, or null. */
  function findSlotAt(screenX, screenY) {
    const slot = slotTiles.findIndex((tile) => {
      const { x, y } = toScreen(centerOf(tile.x), centerOf(tile.y));
      return Math.abs(screenX - x) < 16 && screenY > y - 44 && screenY < y + 22;
    });
    return slot === -1 ? null : slot;
  }

  return {
    slots,
    rows,
    props,
    width: COLUMNS * TILE,
    height: rows * TILE,
    isSolid,
    isBlocked,
    findSlotNear,
    findSlotAt,
  };
}
