import { toScreen } from './projection.js';

// The shape of the hall: where things stand and where you can walk. Nothing here draws.

export const TILE = 16;
export const COLUMNS = 21;
export const WALL_ROWS = 3;
export const CARPET_COLUMN = 10;
/** The far corner of the floor, in map pixels. */
export const FLOOR = { x: TILE, y: WALL_ROWS * TILE };
/** Where the project of the week stands in the main hall, under the big sign. */
export const SHOWCASE = { x: CARPET_COLUMN, y: WALL_ROWS };
const SLOT_COLUMNS = [3, 7, 13, 17];
const PROP_COLUMNS = [5, 15];
const PROP_TYPES = ['decor', 'plant'];
/** Tiles between wall lamps, which hang between the windows of the side wall. */
const SCONCE_GAP = 4;
// Leaves room for the project of the week and its plaques.
const FIRST_SLOT_ROW = 9;
const SLOT_ROW_GAP = 4;
// Where people arrive: clear of the plaques of the project of the week and of the first pillar.
const ARRIVAL = { row: 7, columns: [8, 9, 10] };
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

/** A position to arrive at, at random so that people do not appear on top of each other. */
export function pickArrival() {
  const { row, columns } = ARRIVAL;
  const column = columns[Math.floor(Math.random() * columns.length)];
  return { x: centerOf(column), y: centerOf(row) };
}

export function slotTile(slot) {
  return {
    x: SLOT_COLUMNS[slot % SLOT_COLUMNS.length],
    y: FIRST_SLOT_ROW + Math.floor(slot / SLOT_COLUMNS.length) * SLOT_ROW_GAP,
  };
}

/** Works out where a door from doors.js is. */
function placeDoor(door) {
  const { wall, tile } = door;
  const middle = (tile + 1) * TILE;
  if (wall === 'back') {
    return {
      ...door,
      tiles: [tile, tile + 1].map((x) => ({ x, y: WALL_ROWS - 1 })),
      /** The middle of its doorstep. */
      step: { x: middle, y: FLOOR.y },
      /** Where someone who comes through it ends up. */
      arrival: { x: middle, y: centerOf(WALL_ROWS + 1), direction: 'down-left' },
    };
  }
  return {
    ...door,
    tiles: [tile, tile + 1].map((y) => ({ x: 0, y })),
    step: { x: FLOOR.x, y: middle },
    arrival: { x: centerOf(2), y: middle, direction: 'down-right' },
  };
}

/** Whether a pedestal on this tile is drawn at this spot on screen, with its trophy and plaque. */
function isDrawnAt(tile, screenX, screenY) {
  const { x, y } = toScreen(centerOf(tile.x), centerOf(tile.y));
  return Math.abs(screenX - x) < 16 && screenY > y - 44 && screenY < y + 22;
}

/** `showcase` is the tile of an extra pedestal that nobody can claim, or null. */
export function createLayout(slots, roomDoors = [], showcase = null) {
  const doors = roomDoors.map(placeDoor);
  const slotRows = slots / SLOT_COLUMNS.length;
  const rows = FIRST_SLOT_ROW + slotRows * SLOT_ROW_GAP;
  const slotTiles = Array.from({ length: slots }, (_, slot) => slotTile(slot));
  const props = Array.from({ length: slotRows }, (_, row) =>
    PROP_COLUMNS.map((x, i) => ({
      x,
      y: FIRST_SLOT_ROW + row * SLOT_ROW_GAP,
      // Pillars are tall, so the first row has none: they would hide the project of the week.
      type: row % 2 ? 'pillar' : PROP_TYPES[i],
    })),
  ).flat();
  /** Where the wall lamps are, as map positions along the side wall. */
  const sconces = [];
  for (let row = WALL_ROWS + SCONCE_GAP; row < rows - 1; row += SCONCE_GAP) {
    sconces.push({ x: FLOOR.x, y: row * TILE });
  }
  const occupied = new Set(
    [...slotTiles, ...props, showcase ?? []].flat().map(({ x, y }) => `${x},${y}`),
  );

  /** The door whose opening covers this tile, or null. */
  const findDoorOn = ({ x, y }) =>
    doors.find((door) => door.tiles.some((tile) => tile.x === x && tile.y === y)) ?? null;

  function isSolid({ x, y }) {
    if (findDoorOn({ x, y })) return false;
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
    const slot = slotTiles.findIndex((tile) => isDrawnAt(tile, screenX, screenY));
    return slot === -1 ? null : slot;
  }

  const isShowcaseAt = (screenX, screenY) =>
    showcase !== null && isDrawnAt(showcase, screenX, screenY);

  const isShowcaseNear = ({ x, y }, reach) =>
    showcase !== null && Math.hypot(centerOf(showcase.x) - x, centerOf(showcase.y) - y) < reach;

  /** The door drawn at this spot on screen, or null. */
  function findDoorAt(screenX, screenY) {
    const isHit = ({ step }) => {
      const { x, y } = toScreen(step.x, step.y);
      return Math.abs(screenX - x) < 18 && screenY > y - 62 && screenY < y + 6;
    };
    return doors.find(isHit) ?? null;
  }

  return {
    slots,
    showcase,
    doors,
    rows,
    props,
    sconces,
    width: COLUMNS * TILE,
    height: rows * TILE,
    isSolid,
    isBlocked,
    findSlotNear,
    findSlotAt,
    isShowcaseAt,
    isShowcaseNear,
    findDoorAt,
    findDoorOn,
  };
}
