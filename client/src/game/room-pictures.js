import { ROOM_THEMES } from '../art/room-themes.js';
import { paintRoom } from '../art/room.js';
import { FLOOR, TILE } from './layout.js';
import { toScreen } from './projection.js';

function paint({ id, layout, daylight }) {
  const doors = layout.doors.map(({ to, wall, tile }) => ({
    to,
    wall,
    offset: tile * TILE - (wall === 'back' ? FLOOR.x : FLOOR.y),
  }));
  const { canvas, corner } = paintRoom({
    width: layout.width - 2 * FLOOR.x,
    length: layout.height - FLOOR.x - FLOOR.y,
    doors,
    sconces: layout.sconces.map(({ y }) => y - FLOOR.y),
    theme: ROOM_THEMES[id],
    daylight,
  });
  const origin = toScreen(FLOOR.x, FLOOR.y);
  return { canvas, x: origin.x - corner.x, y: origin.y - corner.y, daylight };
}

/** Pictures of the empty rooms, painted once for each shape and time of day. */
export function createRoomPictures() {
  const pictures = new WeakMap();

  /** Returns `{ canvas, x, y }` for a scene, where x and y are its place on screen. */
  return function getPicture(scene) {
    if (pictures.get(scene.layout)?.daylight !== scene.daylight) {
      pictures.set(scene.layout, paint(scene));
    }
    return pictures.get(scene.layout);
  };
}
