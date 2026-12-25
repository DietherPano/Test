import { drawSprite } from './canvas.js';
import { drawText, textWidth } from './font.js';

const TITLE = 'HALL OF ACHIEVEMENTS';
const BRASS = '#d79b45';
const WALL_EDGE = '#142a32';
const WALL_TOP = '#1f3f47';
const SEAM = '#6d432f';
const PLANKS = ['#8a5a3f', '#92613f', '#835339'];
const PLANK = { width: 64, height: 8 };
const CARPET_WIDTH = 48;
const STARS = [
  [4, 4],
  [12, 9],
  [22, 3],
  [27, 12],
  [8, 15],
];

function paintFloor(rect, { width, height }) {
  for (let row = 0; row * PLANK.height < height; row++) {
    const y = row * PLANK.height;
    for (let column = -1; column * PLANK.width < width; column++) {
      const x = column * PLANK.width + ((row * 27) % PLANK.width);
      rect(PLANKS[(column * 7 + row * 5 + 21) % 3], x, y, PLANK.width, PLANK.height);
      rect(SEAM, x, y, 1, PLANK.height);
    }
    rect(SEAM, 0, y + PLANK.height - 1, width, 1);
  }
}

function paintCarpet(rect, { width, height, wall, tile }) {
  const left = (width - CARPET_WIDTH) / 2;
  const middle = width / 2;
  const length = height - wall - tile;
  rect('#5e1f33', left - 2, wall, CARPET_WIDTH + 4, length);
  rect(BRASS, left, wall, CARPET_WIDTH, length);
  rect('#9c2f42', left + 2, wall, CARPET_WIDTH - 4, length);
  for (let y = wall + 12; y < height - tile - 8; y += 24) {
    rect('#b8464f', middle - 1, y - 4, 2, 10);
    rect('#b8464f', middle - 3, y - 2, 6, 6);
    rect(BRASS, middle - 1, y, 2, 2);
  }
}

function paintBackWall(rect, { width, wall }) {
  rect('#23474d', 0, 0, width, wall);
  rect('#1a363e', 0, 0, width, 6);
  rect(BRASS, 0, 6, width, 1);
  for (let x = 0; x < width; x += 16) rect('#285158', x + 4, 8, 8, wall - 18);
  rect('#4b2f2c', 0, wall - 10, width, 10);
  rect('#6b4436', 0, wall - 10, width, 2);
  rect('#331f22', 0, wall - 1, width, 1);
  rect(SEAM, 0, wall, width, 3);
}

function paintWindow(rect, x) {
  const y = 11;
  rect('#d8c9a8', x - 2, y - 2, 36, 28);
  rect('#152042', x, y, 32, 24);
  rect('#26386a', x, y + 14, 32, 10);
  for (const [starX, starY] of STARS) rect('#f6efcf', x + starX, y + starY, 1, 1);
  // A crescent moon: a square with a bite taken out of it.
  rect('#f6efcf', x + 22, y + 6, 5, 5);
  rect('#152042', x + 21, y + 5, 4, 4);
  rect('#d8c9a8', x + 15, y, 2, 24);
  rect('#d8c9a8', x, y + 11, 32, 1);
}

function paintSign(rect, g, { width }) {
  const titleWidth = textWidth(TITLE) * 2;
  const x = Math.round((width - titleWidth) / 2);
  rect(BRASS, x - 8, 11, titleWidth + 16, 22);
  rect('#2a1b22', x - 6, 13, titleWidth + 12, 18);
  drawText(g, TITLE, x, 17, '#ffd98a', 2);
}

/** The side and front walls, seen from above. */
function paintOuterWalls(rect, { width, height, tile }) {
  for (const x of [0, width - tile]) {
    rect(WALL_EDGE, x, 0, tile, height);
    rect(WALL_TOP, x + 2, 0, tile - 4, height);
  }
  rect(BRASS, tile - 1, 6, 1, height);
  rect(BRASS, width - tile, 6, 1, height);
  rect(WALL_EDGE, 0, height - tile, width, tile);
  rect(WALL_TOP, 2, height - tile + 3, width - 4, tile - 5);
  rect(BRASS, tile - 1, height - tile, width - 2 * tile + 2, 1);
}

/** Paints everything that never moves. Sizes are in pixels; `wall` is the back wall's height. */
export function paintRoom(size) {
  return drawSprite(size.width, size.height, (rect, g) => {
    paintFloor(rect, size);
    paintCarpet(rect, size);
    paintBackWall(rect, size);
    paintWindow(rect, 28);
    paintWindow(rect, size.width - 60);
    paintSign(rect, g, size);
    paintOuterWalls(rect, size);
  });
}
