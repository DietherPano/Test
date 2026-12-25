import { toScreen } from './projection.js';

const STEPS_PER_SECOND = 8;
const MIN_TURN = 0.001;

export function createPlayer(x, y, look) {
  return {
    x,
    y,
    look,
    direction: 'down-right',
    isMoving: false,
    walkTime: 0,
    emote: null,
    emoteSeconds: 0,
  };
}

/** Turns someone to face where they are going, keeping either half if it does not change. */
function face(player, dx, dy) {
  player.isMoving = true;
  const { x, y } = toScreen(dx, dy);
  let [vertical, horizontal] = player.direction.split('-');
  if (Math.abs(y) > MIN_TURN) vertical = y < 0 ? 'up' : 'down';
  if (Math.abs(x) > MIN_TURN) horizontal = x < 0 ? 'left' : 'right';
  player.direction = `${vertical}-${horizontal}`;
}

/** Moves in a direction, sliding along anything solid. */
export function walk(player, { dx, dy }, distance, isBlocked) {
  const length = Math.hypot(dx, dy);
  const stepX = (dx / length) * distance;
  const stepY = (dy / length) * distance;
  if (stepX && !isBlocked(player.x + stepX, player.y)) player.x += stepX;
  if (stepY && !isBlocked(player.x, player.y + stepY)) player.y += stepY;
  face(player, dx, dy);
}

/** Moves along a list of points, removing each one as it is reached. */
export function followPath(player, path, distance) {
  let remaining = distance;
  while (remaining > 0 && path.length > 0) {
    const [next] = path;
    const dx = next.x - player.x;
    const dy = next.y - player.y;
    const gap = Math.hypot(dx, dy);
    if (gap > 0) face(player, dx, dy);
    if (gap > remaining) {
      player.x += (dx / gap) * remaining;
      player.y += (dy / gap) * remaining;
      return;
    }
    player.x = next.x;
    player.y = next.y;
    remaining -= gap;
    path.shift();
  }
}

export function animate(player, seconds) {
  player.walkTime = player.isMoving ? player.walkTime + seconds * STEPS_PER_SECOND : 0;
}
