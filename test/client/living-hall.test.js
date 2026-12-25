import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daylightAt } from '../../client/src/art/daylight.js';
import { catAt } from '../../client/src/game/cat-walk.js';
import { DOORS } from '../../client/src/game/doors.js';
import { SHOWCASE, createLayout } from '../../client/src/game/layout.js';
import { createLikeWatcher } from '../../client/src/game/like-watcher.js';

test('the cat never walks through anything', () => {
  const layout = createLayout(12, DOORS.main, SHOWCASE);
  for (let seconds = 0; seconds < 200; seconds += 0.1) {
    const { x, y } = catAt(seconds);
    assert.ok(!layout.isBlocked(x, y), `after ${seconds} seconds`);
  }
});

test('the cat never jumps to another place', () => {
  let last = catAt(0);
  for (let seconds = 0.1; seconds < 200; seconds += 0.1) {
    const cat = catAt(seconds);
    assert.ok(Math.hypot(cat.x - last.x, cat.y - last.y) < 4, `after ${seconds} seconds`);
    last = cat;
  }
});

test('the light follows the time of day', () => {
  const names = [0, 4, 5, 8, 16, 17, 20, 23].map((hour) => daylightAt(hour).name);
  assert.deepEqual(names, ['night', 'night', 'dawn', 'day', 'day', 'dusk', 'night', 'night']);
});

test('only new likes on known projects are celebrated', () => {
  const findNewlyLiked = createLikeWatcher();
  const likedIds = (projects) => findNewlyLiked(projects).map(({ id }) => id);

  assert.deepEqual(likedIds([{ id: 1, likes: 5 }]), []);
  assert.deepEqual(
    likedIds([
      { id: 1, likes: 6 },
      { id: 2, likes: 3 },
    ]),
    [1],
  );
  assert.deepEqual(
    likedIds([
      { id: 1, likes: 5 },
      { id: 2, likes: 3 },
    ]),
    [],
  );
});
