import { drawBox, drawSlanted, drawSprite, fillEllipse } from './canvas.js';
import { PILLAR, PLANT } from './furniture.js';

const SCREEN = '#142033';

/** Paints dots onto the left side of a box: [color, x, y, width, height] each. */
function paintSide(g, width, height, x, y, marks) {
  const side = drawSprite(width, height, (rect) => marks.forEach((mark) => rect(...mark)));
  drawSlanted(g, side, x, y, 0.5);
}

const ARCADE = drawSprite(26, 50, (_rect, g) => {
  drawBox(g, {
    x: 13,
    bottom: 50,
    radius: 12,
    height: 4,
    top: '#3a2a52',
    left: '#2c2040',
    right: '#1f172e',
  });
  drawBox(g, {
    x: 13,
    bottom: 46,
    radius: 11,
    height: 32,
    top: '#9a5fc0',
    left: '#7a45a0',
    right: '#4d2c6c',
  });
  paintSide(g, 9, 4, 3, 11, [
    ['#ffd76a', 0, 0, 9, 4],
    ['#e2585e', 1, 1, 7, 2],
  ]);
  paintSide(g, 9, 11, 3, 17, [
    [SCREEN, 0, 0, 9, 11],
    ['#7fe08a', 2, 2, 2, 2],
    ['#7fe08a', 6, 2, 2, 2],
    ['#f3cf5a', 4, 5, 1, 2],
    ['#6fd3f0', 3, 8, 3, 1],
  ]);
  paintSide(g, 9, 4, 3, 30, [
    ['#241a34', 0, 0, 9, 4],
    ['#e2585e', 1, 1, 2, 2],
    ['#6fd3f0', 5, 1, 1, 1],
    ['#ffd76a', 7, 1, 1, 1],
  ]);
});

const ROBOT = drawSprite(26, 48, (rect, g) => {
  const metal = { top: '#dbe6ea', left: '#a9bcc6', right: '#6d808f' };
  drawBox(g, {
    x: 13,
    bottom: 48,
    radius: 11,
    height: 5,
    top: '#5f6f7d',
    left: '#4a5866',
    right: '#36414d',
  });
  drawBox(g, { x: 13, bottom: 41, radius: 7, height: 12, ...metal });
  drawBox(g, { x: 13, bottom: 27, radius: 9, height: 11, ...metal });
  paintSide(g, 7, 6, 5, 16, [
    [SCREEN, 0, 0, 7, 6],
    ['#7ff0d0', 1, 1, 2, 3],
    ['#7ff0d0', 4, 1, 2, 3],
  ]);
  paintSide(g, 4, 4, 7, 32, [
    ['#e2585e', 0, 0, 2, 2],
    ['#ffd76a', 3, 0, 1, 2],
  ]);
  rect('#6d808f', 12, 3, 2, 6);
  rect('#7ff0d0', 11, 0, 4, 4);
  rect('#e6fff6', 11, 0, 2, 2);
});

const GLOBE = drawSprite(26, 46, (rect, g) => {
  drawBox(g, {
    x: 13,
    bottom: 46,
    radius: 10,
    height: 5,
    top: '#a5714e',
    left: '#7d5040',
    right: '#543329',
  });
  rect('#d79b45', 12, 28, 3, 12);
  g.fillStyle = '#d79b45';
  fillEllipse(g, 13, 17, 13, 13);
  g.fillStyle = '#2c5f9a';
  fillEllipse(g, 13, 17, 12, 12);
  g.fillStyle = '#3f83bd';
  fillEllipse(g, 11, 15, 9, 9);
  for (const land of [
    [6, 9, 6, 3],
    [5, 12, 5, 3],
    [8, 15, 3, 5],
    [15, 10, 6, 4],
    [16, 14, 4, 6],
    [11, 23, 5, 2],
  ]) {
    rect('#5fae6a', ...land);
  }
  rect('#bfe6f5', 7, 8, 3, 1);
});

const PHONE = drawSprite(26, 54, (rect, g) => {
  drawBox(g, {
    x: 13,
    bottom: 54,
    radius: 11,
    height: 4,
    top: '#a5714e',
    left: '#7d5040',
    right: '#543329',
  });
  drawBox(g, {
    x: 13,
    bottom: 48,
    radius: 9,
    height: 36,
    top: '#596273',
    left: '#2b3140',
    right: '#1c202c',
  });
  const icons = ['#e2585e', '#ffd76a', '#6fd3f0', '#7fe08a', '#b98ae0', '#f0a868'];
  paintSide(g, 7, 29, 5, 14, [
    ['#3f6fae', 0, 0, 7, 29],
    ['#5f93cc', 0, 0, 7, 9],
    ['#fff6e4', 2, 3, 3, 2],
    ...icons.map((color, i) => [color, 1 + (i % 2) * 3, 11 + Math.floor(i / 2) * 5, 2, 3]),
  ]);
  rect('#596273', 9, 47, 1, 1);
});

const DECOR = { main: PLANT, web: GLOBE, games: ARCADE, ai: ROBOT, mobile: PHONE };

/** The sprite for one of the layout's props. A room's "decor" suits its theme. */
export function propSprite(type, roomId) {
  if (type === 'decor') return DECOR[roomId];
  return type === 'pillar' ? PILLAR : PLANT;
}
