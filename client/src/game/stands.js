import { fillEllipse } from '../art/canvas.js';
import { drawText, fitText } from '../art/font.js';
import { PEDESTAL_EMPTY, PEDESTAL_HEIGHT, PLINTH, PLINTH_HEIGHT } from '../art/furniture.js';
import { drawLabel } from '../art/label.js';
import { TIERS, tierOf } from '../art/trophies.js';
import { centerOf } from './layout.js';
import { toScreen } from './projection.js';

const INK = '#2a1b22';
const PAPER = '#fbeecb';
const ROSE = '#ff9a94';
const NAME_WIDTH = 56;
/** How far above the floor the letters of the sign over a stand are. */
const PROMPT_HEIGHT = 56;

/** Where the middle of a tile is on screen. */
export const tileToScreen = (tile) => toScreen(centerOf(tile.x), centerOf(tile.y));

/** Soft shadows, so that things stand on the floor instead of floating over it. */
export function drawShadow(ctx, tile) {
  const { x, y } = tileToScreen(tile);
  ctx.fillStyle = 'rgb(24 10 32 / .2)';
  fillEllipse(ctx, x + 3, y + 2, 23, 11);
  fillEllipse(ctx, x + 2, y + 1, 19, 9);
}

export function drawGlow(ctx, tile, project) {
  const { x, y } = tileToScreen(tile);
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = TIERS[tierOf(project.likes)].glow;
  fillEllipse(ctx, x, y, 38, 19);
  fillEllipse(ctx, x, y, 28, 14);
  ctx.globalAlpha = 1;
}

export function drawFreeStand(ctx, tile) {
  const { x, y } = tileToScreen(tile);
  ctx.drawImage(PEDESTAL_EMPTY, x - 16, y + 8 - PEDESTAL_EMPTY.height);
  drawText(ctx, '+', x - 1, y - PEDESTAL_HEIGHT - 2, '#d5ded6');
}

/** `bob` moves the trophy up and down. */
export function drawStand(ctx, tile, project, bob, drawExhibit) {
  const { x, y } = tileToScreen(tile);
  ctx.drawImage(PLINTH, x - 16, y + 8 - PLINTH.height);
  drawExhibit(ctx, project, x, y - PLINTH_HEIGHT, bob);
}

/** A sign with the project's name and its likes. */
export function drawPlaque(ctx, x, y, project) {
  const name = fitText(project.repo ?? project.owner, NAME_WIDTH);
  const likes = project.likes > 0 ? ` ♥${project.likes}` : '';
  const style = { color: ROSE, background: INK, border: '#d79b45', padding: 2 };
  const left = drawLabel(ctx, name + likes, x, y, style);
  drawText(ctx, name, left, y, PAPER);
}

/** Says how to use the stand beside the visitor. */
export function drawPrompt(ctx, tile, action, isTouch) {
  const { x, y } = tileToScreen(tile);
  const style = { color: INK, background: PAPER, border: INK, padding: 3 };
  drawLabel(ctx, isTouch ? `TAP TO ${action}` : `E  ${action}`, x, y - PROMPT_HEIGHT, style);
}

/** Whether that sign covers this spot on screen. It looks like a button, so it works like one. */
export function isPromptAt(tile, screenX, screenY) {
  const { x, y } = tileToScreen(tile);
  const top = y - PROMPT_HEIGHT;
  return Math.abs(screenX - x) < 34 && screenY > top - 6 && screenY < top + 11;
}
