import { createHearts } from './hearts.js';
import { centerOf, slotTile } from './layout.js';
import { createLikeWatcher } from './like-watcher.js';

// Where hearts start, above the floor.
const STAND_HEIGHT = 40;
const CAT_HEIGHT = 14;

/** Hearts for liked projects and for the cat. */
export function createCelebration({ onSound }) {
  const hearts = createHearts();
  const findNewlyLiked = createLikeWatcher();

  return {
    hearts,
    /** Call with all projects whenever they may have changed. */
    checkLikes(projects, roomId) {
      const liked = findNewlyLiked(projects).filter((project) => project.room === roomId);
      for (const { slot } of liked) {
        const tile = slotTile(slot);
        hearts.burst({ x: centerOf(tile.x), y: centerOf(tile.y) }, STAND_HEIGHT, 5);
      }
      if (liked.length > 0) onSound('like');
    },
    petCat(cat) {
      hearts.burst(cat, CAT_HEIGHT, 3);
      onSound('purr');
    },
  };
}
