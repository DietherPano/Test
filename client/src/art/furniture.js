import { drawBox, drawSprite } from './canvas.js';

const MARBLE = { top: '#f3e9d3', left: '#cfc3ac', right: '#968b82' };
const STONE = { top: '#8c9a96', left: '#687675', right: '#48565a' };
const BRASS = { top: '#f2c56d', left: '#d79b45', right: '#9a652b' };
const GOLD = { top: '#ffe08a', left: '#e0a63f', right: '#a96f26' };

/** How far above the floor things stand on a pedestal. */
export const PEDESTAL_HEIGHT = 27;
/** The front of a pedestal, where its number goes, measured from the sprite's top left. */
export const PEDESTAL_FACE = { x: 5, y: 24, width: 11 };

const pedestal = (body, trim) =>
  drawSprite(32, 44, (rect, g) => {
    drawBox(g, { x: 16, bottom: 44, radius: 15, height: 4, ...body });
    drawBox(g, { x: 16, bottom: 38, radius: 11, height: 17, ...body });
    drawBox(g, { x: 16, bottom: 23, radius: 14, height: 2, ...trim });
    drawBox(g, { x: 16, bottom: 21, radius: 14, height: 4, ...body });
    // The edge that faces the viewer catches the light.
    for (const [y, height] of [
      [17, 4],
      [23, 14],
      [40, 3],
    ]) {
      rect(body.top, 15, y, 1, height);
    }
  });
export const PEDESTAL = pedestal(MARBLE, BRASS);
export const PEDESTAL_GOLD = pedestal(GOLD, MARBLE);
export const PEDESTAL_EMPTY = pedestal(STONE, STONE);

export const PILLAR = drawSprite(28, 90, (rect, g) => {
  drawBox(g, { x: 14, bottom: 90, radius: 13, height: 5, ...MARBLE });
  drawBox(g, { x: 14, bottom: 83, radius: 9, height: 3, ...BRASS });
  drawBox(g, { x: 14, bottom: 79, radius: 7, height: 58, ...MARBLE });
  for (const x of [9, 12]) rect('#e6dcc8', x, 22, 1, 52);
  for (const x of [16, 19]) rect('#7f7674', x, 22, 1, 52);
  drawBox(g, { x: 14, bottom: 22, radius: 9, height: 3, ...BRASS });
  drawBox(g, { x: 14, bottom: 20, radius: 13, height: 6, ...MARBLE });
});

const LEAVES = [
  [10, 0, 3, 20],
  [4, 4, 4, 13],
  [15, 3, 4, 14],
  [1, 10, 4, 8],
  [18, 10, 4, 8],
  [7, 11, 9, 9],
];
export const PLANT = drawSprite(23, 38, (rect, g) => {
  drawBox(g, {
    x: 11,
    bottom: 38,
    radius: 8,
    height: 11,
    top: '#4a2b22',
    left: '#a65a3e',
    right: '#7a3f30',
  });
  for (const [x, y, width, height] of LEAVES) {
    rect('#1f5347', x, y, width, height);
    rect('#3c8a63', x, y, Math.max(1, width - 2), height - 2);
    rect('#74b878', x, y, 1, height - 4);
  }
});
