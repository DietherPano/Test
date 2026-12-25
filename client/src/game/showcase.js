import { fillEllipse } from '../art/canvas.js';
import { drawText, fitText } from '../art/font.js';
import { PEDESTAL_GOLD, PEDESTAL_HEIGHT } from '../art/furniture.js';
import { drawLabel } from '../art/label.js';
import { trophyFor } from '../art/trophies.js';
import { SHOWCASE, centerOf } from './layout.js';
import { toScreen } from './projection.js';

// Draws the project of the week. It stands at the same place in the hall whatever wins.

const { x, y } = toScreen(centerOf(SHOWCASE.x), centerOf(SHOWCASE.y));
const TOP = y - PEDESTAL_HEIGHT;
const TITLE = 'PROJECT OF THE WEEK';
const INK = '#2a1b22';
const GOLD = '#ffd98a';
const NAME_WIDTH = 76;
const SPARKLES = 5;

/** The pedestal and trophy. `time` is in seconds, and stays the same for people who want no motion. */
export function drawShowcase(ctx, project, time) {
  ctx.drawImage(PEDESTAL_GOLD, x - 16, y + 8 - PEDESTAL_GOLD.height);
  if (!project) {
    drawText(ctx, '?', x - 1, TOP - 3, INK);
    return;
  }
  ctx.fillStyle = 'rgb(90 50 20 / .4)';
  fillEllipse(ctx, x, TOP, 6, 3);
  ctx.drawImage(trophyFor(project), x - 7, TOP - 14 + Math.round(Math.sin(time * 2) * 1.2));
}

/** A beam of light with sparkles, and the plaques. These go over the lighting. */
export function drawShowcaseLight(ctx, project, time) {
  if (project) {
    ctx.fillStyle = 'rgb(255 226 140 / .13)';
    for (let row = 0; row < 52; row++) {
      const half = 6 + Math.floor(row / 4);
      ctx.fillRect(x - half, y - 58 + row, half * 2, 1);
    }
    ctx.fillStyle = '#fff3c4';
    for (let sparkle = 0; sparkle < SPARKLES; sparkle++) {
      const turn = time * 0.8 + (sparkle / SPARKLES) * Math.PI * 2;
      const height = TOP - 8 + Math.round(Math.sin(turn * 2 + sparkle) * 7);
      ctx.fillRect(x + Math.round(Math.cos(turn) * 14), height, 1, 1);
    }
  }
  const style = { background: INK, border: '#d79b45', padding: 2 };
  drawLabel(ctx, TITLE, x, y + 13, { ...style, color: GOLD });
  if (!project) return;
  const name = fitText(project.repo ?? project.owner, NAME_WIDTH);
  drawLabel(ctx, name, x, y + 23, { ...style, color: '#fbeecb' });
}

export function drawShowcasePrompt(ctx) {
  drawLabel(ctx, 'E  VIEW', x, y - 56, {
    color: INK,
    background: '#fbeecb',
    border: INK,
    padding: 3,
  });
}
