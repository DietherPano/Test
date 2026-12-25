import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findFreeSlot } from '../../client/src/projects.js';

test('finds a pedestal for a new project', () => {
  const hall = { slots: 4, projects: [{ slot: 0 }, { slot: 1 }] };
  assert.equal(findFreeSlot(hall, 3), 3, 'the nearby one if it is free');
  assert.equal(findFreeSlot(hall, 1), 2, 'otherwise the first free one');
  assert.equal(findFreeSlot(hall, null), 2);
  assert.equal(findFreeSlot({ slots: 0, projects: [] }, null), null, 'still loading');
});
