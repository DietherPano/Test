import { toMap, toScreen } from '../game/projection.js';
import { drawSlanted, drawSprite } from './canvas.js';
import { drawText, textWidth } from './font.js';
import { ROOM_THEMES } from './room-themes.js';

const BRASS = '#d79b45';
const WALL_HEIGHT = 88;
const FLOOR_THICKNESS = 10;
const MARGIN = 12;
const PLANKS = ['#8a5a3f', '#92613f', '#835339'];
const MOONLIT_PLANKS = ['#a08372', '#a88a72', '#997c6c'];
const SEAM = '#6d432f';
const PLANK = { length: 64, width: 8 };
const CARPET_RADIUS = 26;
const WINDOW = { width: 32, height: 40, gap: 64 };
const STARS = [
  [4, 5],
  [12, 12],
  [21, 4],
  [27, 17],
  [8, 22],
  [19, 28],
];
const DOOR = { width: 32, height: 40 };

function carpetColor(fromMiddle, y, { edge, base, pattern }) {
  const distance = Math.abs(fromMiddle);
  if (distance >= 24) return edge;
  if (distance >= 22) return BRASS;
  // A square on the map looks like a diamond on screen.
  const fromCenter = Math.max(distance, Math.abs((y % 32) - 16));
  if (fromCenter < 2) return BRASS;
  return fromCenter < 7 ? pattern : base;
}

function plankColor(x, y, isLit) {
  const row = Math.floor(y / PLANK.width);
  const along = x + ((row * 27) % PLANK.length);
  if (y % PLANK.width < 1 || along % PLANK.length < 1) return SEAM;
  const colors = isLit ? MOONLIT_PLANKS : PLANKS;
  return colors[(Math.floor(along / PLANK.length) * 7 + row * 5) % colors.length];
}

/** How far along the side wall its windows are. A door takes the place of a window. */
function placeSideWindows(length, doors) {
  const windows = [];
  const inset = (WINDOW.gap - WINDOW.width) / 2;
  for (let y = inset; y + WINDOW.width < length; y += WINDOW.gap) {
    const isTaken = doors.some((door) => Math.abs(door.offset - y) < WINDOW.width);
    if (!isTaken) windows.push(y);
  }
  return windows;
}

/** Whether light from a window in the side wall falls here. */
function isMoonlit(x, y, sideWindows) {
  if (x <= 14 || x >= 50 || y % 16 <= 1) return false;
  return sideWindows.some((start) => y > start && y < start + WINDOW.width);
}

/** The floor's color at a position measured from the corner of the room, or null outside it. */
function floorColor(x, y, { width, length, carpet, sideWindows }) {
  if (x < 0 || y < 0 || x >= width || y >= length) return null;
  const fromMiddle = x - width / 2;
  if (Math.abs(fromMiddle) < CARPET_RADIUS) return carpetColor(fromMiddle, y, carpet);
  if (x < 3 || y < 3) return '#4b2f2c';
  return plankColor(x, y, isMoonlit(x, y, sideWindows));
}

/** The floor's edge, seen from the front as if the room were a model on a table. */
function edgeColor(x, y, size) {
  for (let depth = 1; depth <= FLOOR_THICKNESS; depth++) {
    const above = toMap(x, y - depth);
    if (floorColor(above.x, above.y, size)) {
      if (depth === 1) return BRASS;
      return above.y > size.length - FLOOR_THICKNESS - 2 ? '#4b2f2c' : '#331f22';
    }
  }
  return null;
}

function paintFloor(rect, size, corner, canvasSize) {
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

function paintWindow(rect, x, y) {
  const { width, height } = WINDOW;
  rect('#d8c9a8', x - 2, y - 2, width + 4, height + 4);
  rect('#152042', x, y, width, height);
  rect('#26386a', x, y + height - 14, width, 14);
  for (const [starX, starY] of STARS) rect('#f6efcf', x + starX, y + starY, 1, 1);
  // A crescent moon: a square with a bite taken out of it.
  rect('#f6efcf', x + 22, y + 9, 6, 6);
  rect('#152042', x + 21, y + 8, 5, 5);
  rect('#d8c9a8', x + width / 2 - 1, y, 2, height);
  rect('#d8c9a8', x, y + 19, width, 2);
}

/** An opening with a glimpse of the room behind it. */
function paintDoor(rect, x, { backWall, carpet }) {
  const { width, height } = DOOR;
  const top = WALL_HEIGHT - height;
  rect(BRASS, x - 3, top - 3, width + 6, height + 3);
  rect('#4b2f2c', x - 1, top - 1, width + 2, height + 1);
  rect(backWall.face, x, top, width, height - 12);
  rect(backWall.panel, x + 6, top, 6, height - 14);
  rect(backWall.panel, x + 20, top, 6, height - 14);
  rect('#6d432f', x, WALL_HEIGHT - 12, width, 12);
  rect(carpet.base, x + 8, WALL_HEIGHT - 12, 16, 12);
  rect('#1a1420', x, top, width, 3);
  rect('#1a1420', x, top, 2, height);
}

function paintWallFace(rect, width, colors) {
  rect(colors.face, 0, 0, width, WALL_HEIGHT);
  for (let x = 4; x < width; x += 16) rect(colors.panel, x, 10, 8, WALL_HEIGHT - 26);
  rect(colors.top, 0, 0, width, 5);
  rect(BRASS, 0, 5, width, 2);
  rect('#6b4436', 0, WALL_HEIGHT - 13, width, 2);
  rect('#4b2f2c', 0, WALL_HEIGHT - 11, width, 11);
}

function paintSign(rect, g, width, title) {
  const titleWidth = textWidth(title) * 2;
  // Even, so that slanting the wall never splits the letters' two-pixel dots.
  const x = Math.round((width - titleWidth) / 4) * 2;
  rect(BRASS, x - 10, 22, titleWidth + 20, 30);
  rect('#2a1b22', x - 8, 24, titleWidth + 16, 26);
  drawText(g, title, x, 32, '#ffd98a', 2);
}

/**
 * Paints walls and floor. `corner` is where the room's far corner ends up in the picture. Each
 * door's `offset` is how far along its wall it starts, measured from that corner.
 */
export function paintRoom({ width, length, doors, theme }) {
  const backDoors = doors.filter((door) => door.wall === 'back');
  const sideDoors = doors.filter((door) => door.wall === 'side');
  const sideWindows = placeSideWindows(length, sideDoors);
  const size = { width, length, carpet: theme.carpet, sideWindows };
  const corner = { x: length + MARGIN, y: WALL_HEIGHT + MARGIN };
  const front = toScreen(width, length);
  const canvasSize = {
    width: width + length + 2 * MARGIN,
    height: corner.y + front.y + FLOOR_THICKNESS + MARGIN,
  };

  const backWall = drawSprite(width, WALL_HEIGHT, (rect, g) => {
    paintWallFace(rect, width, theme.backWall);
    if (backDoors.length === 0) {
      paintWindow(rect, 20, 20);
      paintWindow(rect, width - 20 - WINDOW.width, 20);
    }
    for (const { offset, to } of backDoors) paintDoor(rect, offset, ROOM_THEMES[to]);
    paintSign(rect, g, width, theme.sign);
  });
  const sideWall = drawSprite(length, WALL_HEIGHT, (rect) => {
    paintWallFace(rect, length, theme.sideWall);
    // This picture starts at the near end of the wall, so measure from the far end.
    for (const y of sideWindows) paintWindow(rect, length - y - WINDOW.width, 20);
    for (const { offset, to } of sideDoors) {
      paintDoor(rect, length - offset - DOOR.width, ROOM_THEMES[to]);
    }
  });

  const canvas = drawSprite(canvasSize.width, canvasSize.height, (rect, g) => {
    paintFloor(rect, size, corner, canvasSize);
    drawSlanted(g, backWall, corner.x, corner.y - WALL_HEIGHT + 1, 0.5);
    drawSlanted(g, sideWall, corner.x - length, corner.y + length / 2 - WALL_HEIGHT, -0.5);
  });
  return { canvas, corner };
}
