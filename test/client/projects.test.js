import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findFreeSlot } from '../../client/src/projects.js';

test('finds a pedestal for a new project', () => {
  const taken = [
    { room: 'main', slot: 0 },
    { room: 'main', slot: 1 },
    { room: 'web', slot: 2 },
  ];
  const hall = { rooms: { main: 4, web: 4 }, projects: taken };
  assert.equal(findFreeSlot(hall, 'main', 3), 3, 'the nearby one if it is free');
  assert.equal(findFreeSlot(hall, 'main', 1), 2, 'otherwise the first free one');
  assert.equal(findFreeSlot(hall, 'main'), 2);
  assert.equal(findFreeSlot(hall, 'web'), 0, 'other rooms do not matter');
  assert.equal(findFreeSlot({ rooms: {}, projects: [] }, 'main'), null, 'still loading');
});
