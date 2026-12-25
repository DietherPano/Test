import { centerOf, tileAt } from './layout.js';
import { findPath } from './pathfinding.js';
import { followPath } from './player.js';

/** Walks someone to a tile, and does something once they are there. */
export function createJourney(player) {
  let path = [];
  let onArrive = null;

  return {
    /** Goes straight to `arrive` if there is no way, so that a click never does nothing. */
    start(tile, isSolid, arrive = null) {
      const tiles = findPath(tileAt(player.x, player.y), tile, isSolid);
      path = tiles.map(({ x, y }) => ({ x: centerOf(x), y: centerOf(y) }));
      onArrive = arrive;
    },
    stop() {
      path = [];
      onArrive = null;
    },
    advance: (distance) => followPath(player, path, distance),
    finishIfThere() {
      if (!onArrive || path.length > 0) return;
      const arrive = onArrive;
      onArrive = null;
      player.direction = 'up-right';
      arrive();
    },
  };
}
