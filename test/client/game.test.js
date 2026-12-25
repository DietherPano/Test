import assert from 'node:assert/strict';
import { test } from 'node:test';
import { centerOf, createLayout, slotTile } from '../../client/src/game/layout.js';
import { EMOTE_SECONDS, createOtherVisitors } from '../../client/src/game/other-visitors.js';
import { findPath } from '../../client/src/game/pathfinding.js';
import { toMap, toMapDirection, toScreen } from '../../client/src/game/projection.js';
import { createPlayer, followPath, walk } from '../../client/src/game/player.js';

const layout = createLayout(12);

test('every pedestal can be reached from the entrance', () => {
  for (let slot = 0; slot < layout.slots; slot++) {
    const { x, y } = slotTile(slot);
    assert.ok(
      findPath({ x: 10, y: 5 }, { x, y: y + 1 }, layout.isSolid).length > 0,
      `slot ${slot}`,
    );
  }
});

test('there is no path into a wall', () => {
  assert.deepEqual(findPath({ x: 10, y: 5 }, { x: 0, y: 0 }, layout.isSolid), []);
});

// Standing exactly on a waypoint during a very short frame once froze the page.
test('a waypoint underfoot is cleared even on a tiny step', () => {
  const player = createPlayer(8, 8);
  const path = [
    { x: 8, y: 8 },
    { x: 24, y: 8 },
  ];
  followPath(player, path, 0.25);
  assert.equal(path.length, 1);
  assert.equal(player.x, 8.25);
  assert.equal(player.direction, 'down-right');
});

test('walking stops at the wall', () => {
  const player = createPlayer(centerOf(1), centerOf(5));
  for (let i = 0; i < 100; i++) walk(player, { dx: -1, dy: 0 }, 1, layout.isBlocked);
  assert.ok(player.x >= centerOf(1) - 4 && !layout.isBlocked(player.x, player.y));
});

test('other visitors glide to their new position, and leave', () => {
  const others = createOtherVisitors();
  const visitor = {
    id: 'a',
    name: 'ada',
    x: 0,
    y: 0,
    direction: 'down-right',
    isMoving: true,
    look: {},
  };
  assert.equal(others.applyUpdate({ visitors: [visitor], left: [] }), 1);
  others.applyUpdate({ visitors: [{ ...visitor, x: 10 }], left: [] });
  const [person] = others.list();
  assert.equal(person.x, 0);
  others.update(0.016);
  assert.ok(person.x > 0 && person.x < 10);
  for (let i = 0; i < 100; i++) others.update(0.016);
  assert.ok(Math.abs(person.x - 10) < 0.01);
  assert.equal(others.applyUpdate({ visitors: [], left: ['a'] }), 0);
});

test('an emote shows for a while, then goes away', () => {
  const others = createOtherVisitors();
  const visitor = {
    id: 'a',
    name: null,
    x: 0,
    y: 0,
    direction: 'up-left',
    isMoving: false,
    look: {},
  };
  others.applyUpdate({ visitors: [{ ...visitor, emote: 'wave' }], left: [] });
  others.applyUpdate({ visitors: [visitor], left: [] });
  assert.equal(others.list()[0].emote, 'wave', 'moving does not cancel it');
  others.update(EMOTE_SECONDS + 0.1);
  assert.equal(others.list()[0].emote, null);
});

test('the view maps to screen and back, so clicks land where they look', () => {
  const spot = toScreen(100, 40);
  assert.deepEqual(toMap(spot.x, spot.y), { x: 100, y: 40 });
});

test('arrow keys move in that direction on screen', () => {
  const keys = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  for (const [name, [dx, dy]] of Object.entries(keys)) {
    const map = toMapDirection({ dx, dy });
    const moved = toScreen(map.dx, map.dy);
    assert.deepEqual([Math.sign(moved.x), Math.sign(moved.y)], [dx, dy], name);
  }
});

test('people keep facing the same side when they walk straight up or down', () => {
  const player = createPlayer(centerOf(10), centerOf(8));
  walk(player, toMapDirection({ dx: -1, dy: 0 }), 1, layout.isBlocked);
  assert.equal(player.direction, 'down-left');
  walk(player, toMapDirection({ dx: 0, dy: -1 }), 1, layout.isBlocked);
  assert.equal(player.direction, 'up-left');
});

test('each pedestal can be clicked where it is drawn', () => {
  for (let slot = 0; slot < layout.slots; slot++) {
    const tile = slotTile(slot);
    const { x, y } = toScreen(centerOf(tile.x), centerOf(tile.y));
    assert.equal(layout.findSlotAt(x, y - 20), slot);
  }
});
