import { drawText } from '../art/font.js';
import { PEDESTAL_GOLD, PEDESTAL_HEIGHT, PLINTH_GOLD, PLINTH_HEIGHT } from '../art/furniture.js';
import { drawLabel } from '../art/label.js';
import { SHOWCASE, centerOf } from './layout.js';
import { toScreen } from './projection.js';
import { drawPlaque } from './stands.js';

// Draws the project of the week. It stands at the same place in the hall whatever wins.

const { x, y } = toScreen(centerOf(SHOWCASE.x), centerOf(SHOWCASE.y));
const TOP = y - PEDESTAL_HEIGHT;
const TITLE = 'PROJECT OF THE WEEK';
const INK = '#2a1b22';
const GOLD = '#ffd98a';
const SPARKLES = 5;

/** Its stand and picture, or a question mark while there is none. */
export function drawShowcase(ctx, project, bob, drawExhibit) {
  if (project) {
    ctx.drawImage(PLINTH_GOLD, x - 16, y + 8 - PLINTH_GOLD.height);
    drawExhibit(ctx, project, x, y - PLINTH_HEIGHT, bob);
    return;
  }
  ctx.drawImage(PEDESTAL_GOLD, x - 16, y + 8 - PEDESTAL_GOLD.height);
  drawText(ctx, '?', x - 1, TOP - 3, INK);
}

/**
 * A beam of light with sparkles, and the plaques. These go over the lighting. `time` is in
 * seconds, and stays the same for people who want no motion.
 */
export function drawShowcaseLight(ctx, project, time) {
  if (project) {
    ctx.fillStyle = 'rgb(255 226 140 / .13)';
    for (let row = 0; row < 52; row++) {
      const half = 12 + Math.floor(row / 4);
      ctx.fillRect(x - half, y - 58 + row, half * 2, 1);
    }
    ctx.fillStyle = '#fff3c4';
    for (let sparkle = 0; sparkle < SPARKLES; sparkle++) {
      const turn = time * 0.8 + (sparkle / SPARKLES) * Math.PI * 2;
      const height = TOP - 8 + Math.round(Math.sin(turn * 2 + sparkle) * 7);
      ctx.fillRect(x + Math.round(Math.cos(turn) * 22), height, 1, 1);
    }
  }
  const style = { background: INK, border: '#d79b45', padding: 2 };
  drawLabel(ctx, TITLE, x, y + 13, { ...style, color: GOLD });
  if (project) drawPlaque(ctx, x, y + 23, project);
}
