const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const keyOf = ({ x, y }) => `${x},${y}`;

function traceBack(tile, cameFrom) {
  const path = [];
  for (let step = tile; step; step = cameFrom.get(keyOf(step))) path.unshift(step);
  return path;
}

/** Breadth-first search. Returns the tiles from start to goal, or [] if there is no way. */
export function findPath(start, goal, isSolid) {
  if (isSolid(goal)) return [];
  const cameFrom = new Map([[keyOf(start), null]]);
  const queue = [start];
  for (const tile of queue) {
    if (keyOf(tile) === keyOf(goal)) return traceBack(tile, cameFrom);
    for (const [dx, dy] of NEIGHBOURS) {
      const next = { x: tile.x + dx, y: tile.y + dy };
      if (isSolid(next) || cameFrom.has(keyOf(next))) continue;
      cameFrom.set(keyOf(next), tile);
      queue.push(next);
    }
  }
  return [];
}
