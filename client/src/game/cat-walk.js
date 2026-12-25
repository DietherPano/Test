import { centerOf } from './layout.js';
import { toScreen } from './projection.js';

// The museum cat. Where it is depends only on the time, so everyone sees it in the same place
// without the server having to know about it.

/** Tiles in the main hall, between the rows of stands. Each is in line with the next. */
export const CAT_ROUTE = [
  { x: 9, y: 7 },
  { x: 9, y: 11 },
  { x: 4, y: 11 },
  { x: 12, y: 11 },
  { x: 12, y: 7 },
  { x: 17, y: 7 },
];
const SPEED = 26; // map pixels per second
const REST_SECONDS = 9;
const STEPS_PER_SECOND = 6;

const legs = CAT_ROUTE.map((tile, index) => {
  const next = CAT_ROUTE[(index + 1) % CAT_ROUTE.length];
  const from = { x: centerOf(tile.x), y: centerOf(tile.y) };
  const dx = centerOf(next.x) - from.x;
  const dy = centerOf(next.y) - from.y;
  return { from, dx, dy, seconds: Math.hypot(dx, dy) / SPEED };
});
const lapSeconds = legs.reduce((sum, { seconds }) => sum + REST_SECONDS + seconds, 0);

/** Where the cat is on the map at a time in seconds, and whether it is walking. */
export function catAt(seconds) {
  let left = seconds % lapSeconds;
  let leg = legs[0];
  for (leg of legs) {
    if (left < REST_SECONDS + leg.seconds) break;
    left -= REST_SECONDS + leg.seconds;
  }
  const isWalking = left > REST_SECONDS;
  const share = isWalking ? (left - REST_SECONDS) / leg.seconds : 0;
  return {
    x: leg.from.x + leg.dx * share,
    y: leg.from.y + leg.dy * share,
    side: toScreen(leg.dx, leg.dy).x < 0 ? 'left' : 'right',
    frame: isWalking ? Math.floor(left * STEPS_PER_SECOND) : null,
  };
}
