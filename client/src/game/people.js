import { fillEllipse } from '../art/canvas.js';
import { EMOTE_SPRITES } from '../art/emotes.js';
import { drawLabel } from '../art/label.js';
import { visitorSprites } from '../art/visitor.js';
import { toScreen } from './projection.js';

const INK = '#2a1b22';
const PAPER = '#fbeecb';
const WALK_CYCLE = [1, 0, 2, 0];
const HEAD_HEIGHT = 32;

export function drawPerson(ctx, person) {
  const { x, y } = toScreen(person.x, person.y);
  const frame = person.isMoving ? WALK_CYCLE[Math.floor(person.walkTime) % 4] : 0;
  ctx.fillStyle = 'rgb(20 10 30 / .4)';
  fillEllipse(ctx, x, y, 7, 3);
  const sprite = visitorSprites(person.look)[person.direction][frame];
  // Every step is a small hop.
  const hop = frame === 0 ? 0 : 1;
  ctx.drawImage(sprite, Math.round(x) - 10, Math.round(y) - 22 - hop);
}

/** Name tags and emotes go over the lighting, so they stay readable in the dark. */
export function drawOverhead(ctx, person, name) {
  const feet = toScreen(person.x, person.y);
  const x = Math.round(feet.x);
  let y = Math.round(feet.y) - HEAD_HEIGHT;
  if (name) {
    drawLabel(ctx, name, x, y, { color: PAPER, background: INK, border: '#45575c', padding: 1 });
    y -= 4;
  }
  if (!person.emote) return;
  const top = y - 9;
  ctx.fillStyle = INK;
  ctx.fillRect(x - 8, top - 4, 16, 15);
  ctx.fillStyle = PAPER;
  ctx.fillRect(x - 7, top - 3, 14, 13);
  ctx.drawImage(EMOTE_SPRITES[person.emote], x - 5, top);
}
