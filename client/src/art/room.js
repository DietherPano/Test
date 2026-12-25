import { toScreen } from '../game/projection.js';
import { drawSlanted, drawSprite } from './canvas.js';
import { WINDOW_WIDTH, paintFloor } from './floor.js';
import { ROOM_THEMES } from './room-themes.js';
import {
  DOOR_WIDTH,
  WALL_HEIGHT,
  paintDoor,
  paintEmblem,
  paintSconce,
  paintSign,
  paintWall,
  paintWindow,
} from './walls.js';

const FRONT_SPACE = 22;
const MARGIN = 12;
const WINDOW_GAP = 64;
const BACK_WINDOW_INSET = 20;
const EMBLEM_INSET = 88;

/** How far along the side wall its windows are. A door takes the place of a window. */
function placeSideWindows(length, doors) {
  const windows = [];
  const inset = (WINDOW_GAP - WINDOW_WIDTH) / 2;
  for (let y = inset; y + WINDOW_WIDTH < length; y += WINDOW_GAP) {
    const isTaken = doors.some((door) => Math.abs(door.offset - y) < WINDOW_WIDTH);
    if (!isTaken) windows.push(y);
  }
  return windows;
}

function drawBackWall(width, doors, theme, daylight) {
  return drawSprite(width, WALL_HEIGHT, (rect, g) => {
    paintWall(rect, width, theme.backWall);
    if (doors.length === 0) {
      paintWindow(rect, BACK_WINDOW_INSET, theme.carpet, daylight);
      paintWindow(rect, width - BACK_WINDOW_INSET - WINDOW_WIDTH, theme.carpet, daylight);
    }
    if (theme.emblem) {
      paintEmblem(rect, EMBLEM_INSET, theme);
      paintEmblem(rect, width - EMBLEM_INSET, theme);
    }
    for (const { offset, to } of doors) paintDoor(rect, offset, ROOM_THEMES[to]);
    paintSign(rect, g, width, theme.sign);
  });
}

function drawSideWall(length, { doors, windows, sconces }, theme, daylight) {
  return drawSprite(length, WALL_HEIGHT, (rect) => {
    paintWall(rect, length, theme.sideWall);
    // This picture starts at the near end of the wall, so measure from the far end.
    for (const y of windows) {
      paintWindow(rect, length - y - WINDOW_WIDTH, theme.carpet, daylight);
    }
    for (const y of sconces) paintSconce(rect, length - y);
    for (const { offset, to } of doors) {
      paintDoor(rect, length - offset - DOOR_WIDTH, ROOM_THEMES[to]);
    }
  });
}

/**
 * Paints walls and floor. `corner` is where the room's far corner ends up in the picture. The
 * `offset` of a door, and each of `sconces`, is how far along its wall it is from that corner.
 */
export function paintRoom({ width, length, doors, sconces, theme, daylight }) {
  const backDoors = doors.filter((door) => door.wall === 'back');
  const sideDoors = doors.filter((door) => door.wall === 'side');
  const sideWindows = placeSideWindows(length, sideDoors);
  const corner = { x: length + MARGIN, y: WALL_HEIGHT + MARGIN };
  const canvasSize = {
    width: width + length + 2 * MARGIN,
    height: corner.y + toScreen(width, length).y + FRONT_SPACE,
  };
  const backWall = drawBackWall(width, backDoors, theme, daylight);
  const sideFeatures = { doors: sideDoors, windows: sideWindows, sconces };
  const sideWall = drawSideWall(length, sideFeatures, theme, daylight);

  const canvas = drawSprite(canvasSize.width, canvasSize.height, (rect, g) => {
    const size = { width, length, carpet: theme.carpet, sideWindows, daylight };
    paintFloor(rect, size, corner, canvasSize);
    drawSlanted(g, backWall, corner.x, corner.y - WALL_HEIGHT + 1, 0.5);
    drawSlanted(g, sideWall, corner.x - length, corner.y + length / 2 - WALL_HEIGHT, -0.5);
  });
  return { canvas, corner };
}
