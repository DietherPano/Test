import { drawSprite } from './canvas.js';

const pedestal = (top, face, shade, edge) =>
  drawSprite(20, 26, (rect) => {
    rect(edge, 1, 0, 18, 9);
    rect(top, 2, 1, 16, 7);
    rect(shade, 3, 9, 14, 13);
    rect(face, 3, 9, 11, 13);
    rect(edge, 3, 9, 14, 1);
    rect(edge, 1, 21, 18, 5);
    rect(face, 2, 22, 16, 3);
    rect(shade, 14, 22, 4, 3);
  });
export const PEDESTAL = pedestal('#f3e9d3', '#cfc3ac', '#a3988c', '#5b5560');
export const PEDESTAL_EMPTY = pedestal('#8c9a96', '#6f7d7c', '#586567', '#36414a');

export const PILLAR = drawSprite(16, 58, (rect) => {
  rect('#4b5560', 0, 0, 16, 7);
  rect('#dcd3c0', 1, 1, 14, 4);
  rect('#a89f95', 1, 5, 14, 1);
  rect('#c9bfae', 3, 7, 10, 43);
  rect('#ece3cf', 4, 7, 2, 43);
  rect('#a89f95', 8, 7, 1, 43);
  rect('#8a8486', 11, 7, 2, 43);
  rect('#4b5560', 0, 49, 16, 9);
  rect('#dcd3c0', 1, 50, 14, 4);
  rect('#a89f95', 1, 54, 14, 3);
});

export const PLANT = drawSprite(18, 30, (rect) => {
  rect('#7a3f30', 4, 18, 10, 11);
  rect('#a65a3e', 5, 19, 6, 9);
  rect('#c47850', 3, 17, 12, 3);
  for (const [x, y, w, h] of [
    [8, 1, 3, 17],
    [3, 5, 4, 9],
    [12, 4, 4, 10],
    [0, 9, 4, 6],
    [14, 9, 4, 6],
    [5, 10, 9, 8],
  ]) {
    rect('#1f5347', x, y, w, h);
    rect('#3c8a63', x, y, Math.max(1, w - 2), h - 2);
    rect('#74b878', x, y, 1, h - 4);
  }
});
