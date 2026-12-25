import { darken, lighten } from './color.js';
import { drawText, textWidth } from './font.js';

// Each function paints flat onto a wall, which is slanted afterwards.

export const WALL_HEIGHT = 88;
export const DOOR_WIDTH = 32;
const BRASS = '#d79b45';
const BRASS_LIGHT = '#ffd98a';
const PANELS = { top: 60, width: 16 };
const WINDOW = { top: 14, width: 32, height: 40 };
// How much narrower each row at the top of an arch is, on both sides.
const ARCH = [11, 8, 6, 4, 3, 2, 1, 1];
const STARS = [
  [6, 12],
  [12, 5],
  [21, 6],
  [27, 19],
  [9, 21],
];
// Height and width of each building in the skyline outside.
const SKYLINE = [
  [9, 5],
  [14, 6],
  [7, 5],
  [17, 5],
  [11, 6],
  [8, 5],
];

function paintWainscot(rect, width) {
  const { top } = PANELS;
  rect('#5f3b31', 0, top, width, WALL_HEIGHT - top);
  rect('#8f5f45', 0, top, width, 1);
  rect('#75483a', 0, top + 1, width, 2);
  rect('#3b2326', 0, top + 3, width, 1);
  for (let x = 2; x < width; x += PANELS.width) {
    rect('#7d5040', x, top + 6, 12, 11);
    rect('#402729', x + 1, top + 7, 11, 10);
    rect('#543329', x + 1, top + 7, 10, 9);
  }
  rect('#75483a', 0, WALL_HEIGHT - 8, width, 1);
  rect('#452a2a', 0, WALL_HEIGHT - 7, width, 7);
}

export function paintWall(rect, width, { face, panel, top }) {
  rect(face, 0, 0, width, WALL_HEIGHT);
  const motif = lighten(panel, 0.14);
  for (let x = 4; x < width; x += 16) {
    rect(panel, x, 8, 8, PANELS.top - 8);
    for (let y = 14; y < PANELS.top - 4; y += 12) {
      rect(motif, x + 3, y, 2, 6);
      rect(motif, x + 2, y + 2, 4, 2);
    }
  }
  rect(lighten(top, 0.25), 0, 0, width, 1);
  rect(top, 0, 1, width, 4);
  rect(BRASS_LIGHT, 0, 5, width, 1);
  rect(BRASS, 0, 6, width, 1);
  rect(darken(face, 0.45), 0, 7, width, 2);
  paintWainscot(rect, width);
}

function paintArch(rect, color, x, y, width, height) {
  ARCH.forEach((inset, row) => rect(color, x + inset, y + row, width - 2 * inset, 1));
  rect(color, x, y + ARCH.length, width, height - ARCH.length);
}

function paintCurtain(rect, x, { edge, base, pattern }) {
  const { top, height } = WINDOW;
  rect(base, x, top - 1, 7, height + 4);
  rect(pattern, x + 1, top - 1, 1, height + 4);
  rect(edge, x + 3, top - 1, 1, height + 4);
  rect(pattern, x + 5, top - 1, 1, height + 4);
  rect(BRASS, x, top + 24, 7, 2);
}

function paintSky(rect, x, { sky, city, hasStars, orb }) {
  const { top, width, height } = WINDOW;
  paintArch(rect, sky[0], x, top, width, height);
  rect(sky[1], x, top + 18, width, 10);
  rect(sky[2], x, top + 28, width, 12);
  if (hasStars) for (const [starX, starY] of STARS) rect('#f6efcf', x + starX, top + starY, 1, 1);
  rect(orb.color, x + 20, top + orb.y, 6, 6);
  // A crescent moon: a square with a bite taken out of it.
  if (orb.isMoon) rect(sky[0], x + 19, top + orb.y - 1, 5, 5);
  let left = x;
  for (const [tall, wide] of SKYLINE) {
    const roof = top + height - tall;
    rect(city, left, roof, wide, tall);
    if (hasStars) {
      rect('#ffcf6e', left + 1, roof + 2, 1, 1);
      rect('#ffcf6e', left + 3, roof + 5, 1, 1);
    }
    left += wide;
  }
}

/** An arched window onto a city, with curtains. */
export function paintWindow(rect, x, carpet, daylight) {
  const { top, width, height } = WINDOW;
  paintArch(rect, '#6b4a3c', x - 3, top - 3, width + 6, height + 6);
  paintArch(rect, '#e2d2ae', x - 2, top - 2, width + 4, height + 4);
  paintSky(rect, x, daylight);
  rect('#e2d2ae', x + width / 2 - 1, top, 2, height);
  rect('#e2d2ae', x, top + 19, width, 2);
  rect('#8f5f45', x - 5, top + height + 2, width + 10, 3);
  paintCurtain(rect, x - 6, carpet);
  paintCurtain(rect, x + width - 1, carpet);
  rect(BRASS_LIGHT, x - 8, top - 4, width + 16, 1);
  rect(BRASS, x - 8, top - 3, width + 16, 1);
}

/** An opening with a glimpse of the room behind it. */
export function paintDoor(rect, x, { backWall, carpet }) {
  const height = 40;
  const top = WALL_HEIGHT - height;
  rect('#6d432f', x - 5, top - 5, DOOR_WIDTH + 10, height + 5);
  rect(BRASS_LIGHT, x - 4, top - 4, DOOR_WIDTH + 8, 1);
  rect(BRASS, x - 4, top - 3, DOOR_WIDTH + 8, height + 3);
  rect('#3b2326', x - 1, top - 1, DOOR_WIDTH + 2, height + 1);
  rect(backWall.face, x, top, DOOR_WIDTH, height - 12);
  for (const stripe of [4, 14, 24]) rect(backWall.panel, x + stripe, top, 5, height - 18);
  rect('#543329', x, top + height - 18, DOOR_WIDTH, 6);
  rect('#8a583b', x, WALL_HEIGHT - 12, DOOR_WIDTH, 12);
  rect(BRASS, x + 7, WALL_HEIGHT - 12, 18, 12);
  rect(carpet.base, x + 8, WALL_HEIGHT - 12, 16, 12);
  rect(darken(backWall.face, 0.55), x, top, DOOR_WIDTH, 4);
  rect(darken(backWall.face, 0.55), x, top, 3, height);
}

/** A lamp's bracket and glass. Its flame is drawn live, so that it can flicker. */
export function paintSconce(rect, x) {
  rect('#6d432f', x - 3, 36, 6, 12);
  rect(BRASS, x - 2, 37, 4, 10);
  rect(BRASS_LIGHT, x - 2, 37, 1, 10);
  rect(BRASS, x - 5, 40, 10, 2);
  rect('#9a652b', x - 4, 42, 8, 1);
}

/** A picture in a gold frame. */
export function paintEmblem(rect, x, { emblem, carpet }) {
  const [width, height] = [emblem[0].length * 2, emblem.length * 2];
  const [left, top] = [Math.round((x - width / 2) / 2) * 2, 22];
  rect('#6d432f', left - 8, top - 8, width + 16, height + 16);
  rect(BRASS, left - 7, top - 7, width + 14, height + 14);
  rect(BRASS_LIGHT, left - 7, top - 7, width + 14, 1);
  rect(BRASS_LIGHT, left - 7, top - 7, 1, height + 14);
  rect(darken(carpet.edge, 0.3), left - 4, top - 4, width + 8, height + 8);
  emblem.forEach((row, y) =>
    [...row].forEach((dot, column) => {
      if (dot === '#') rect(lighten(carpet.pattern, 0.45), left + column * 2, top + y * 2, 2, 2);
    }),
  );
}

export function paintSign(rect, g, width, title) {
  const titleWidth = textWidth(title) * 2;
  // Even, so that slanting the wall never splits the letters' two-pixel dots.
  const x = Math.round((width - titleWidth) / 4) * 2;
  rect('#6d432f', x - 11, 19, titleWidth + 22, 32);
  rect(BRASS, x - 10, 20, titleWidth + 20, 30);
  rect(BRASS_LIGHT, x - 10, 20, titleWidth + 20, 1);
  rect('#2a1b2c', x - 8, 22, titleWidth + 16, 26);
  rect('#3d2738', x - 6, 24, titleWidth + 12, 1);
  rect('#3d2738', x - 6, 45, titleWidth + 12, 1);
  drawText(g, title, x, 31, '#a8622c', 2);
  drawText(g, title, x, 30, BRASS_LIGHT, 2);
}
