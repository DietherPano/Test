/** Remembers how many likes each project had. */
export function createLikeWatcher() {
  let known = new Map();

  /** Returns the projects that gained likes since the last call. New projects do not count. */
  return function findNewlyLiked(projects) {
    const liked = projects.filter(({ id, likes }) => known.has(id) && likes > known.get(id));
    known = new Map(projects.map(({ id, likes }) => [id, likes]));
    return liked;
  };
}
