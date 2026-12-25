import { fillEllipse } from '../art/canvas.js';
import { catSprite } from '../art/cat.js';
import { toScreen } from './projection.js';

export function isCatAt(cat, screenX, screenY) {
  const { x, y } = toScreen(cat.x, cat.y);
  return Math.abs(screenX - x) < 10 && screenY > y - 14 && screenY < y + 4;
}

export function drawCat(ctx, cat) {
  const { x, y } = toScreen(cat.x, cat.y);
  const sprite = catSprite(cat.side, cat.frame);
  ctx.fillStyle = 'rgb(20 10 30 / .35)';
  fillEllipse(ctx, x, y, 7, 3);
  ctx.drawImage(sprite, Math.round(x) - sprite.width / 2, Math.round(y) + 1 - sprite.height);
}
