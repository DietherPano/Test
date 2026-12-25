import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOMS } from '../../shared/rooms.js';
import { DOORS } from '../../client/src/game/doors.js';
import {
  SHOWCASE,
  centerOf,
  createLayout,
  pickArrival,
  slotTile,
  tileAt,
} from '../../client/src/game/layout.js';
import { EMOTE_SECONDS, createOtherVisitors } from '../../client/src/game/other-visitors.js';
import { findPath } from '../../client/src/game/pathfinding.js';
import { toMap, toMapDirection, toScreen } from '../../client/src/game/projection.js';
import { createPlayer, followPath, walk } from '../../client/src/game/player.js';
import { createRooms } from '../../client/src/game/rooms.js';

const layout = createLayout(12, DOORS.main, SHOWCASE);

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
  const player = createPlayer(centerOf(1), centerOf(7));
  for (let i = 0; i < 100; i++) walk(player, { dx: -1, dy: 0 }, 1, layout.isBlocked);
  assert.ok(player.x >= centerOf(1) - 4 && !layout.isBlocked(player.x, player.y));
});

test('other visitors glide to their new position, and leave', () => {
  const others = createOtherVisitors();
  const visitor = {
    id: 'a',
    name: 'ada',
    room: 'main',
    x: 0,
    y: 0,
    direction: 'down-right',
    isMoving: true,
    look: {},
  };
  assert.equal(others.applyUpdate({ visitors: [visitor], left: [] }), 1);
  others.applyUpdate({ visitors: [{ ...visitor, x: 10 }], left: [] });
  const [person] = others.list('main');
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
    room: 'main',
    x: 0,
    y: 0,
    direction: 'up-left',
    isMoving: false,
    look: {},
  };
  others.applyUpdate({ visitors: [{ ...visitor, emote: 'wave' }], left: [] });
  others.applyUpdate({ visitors: [visitor], left: [] });
  assert.equal(others.list('main')[0].emote, 'wave', 'moving does not cancel it');
  others.update(EMOTE_SECONDS + 0.1);
  assert.equal(others.list('main')[0].emote, null);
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

test('doors connect every room to the main hall and back', () => {
  for (const room of Object.keys(ROOMS)) {
    const { doors, isSolid, isBlocked, findDoorOn, findDoorAt } = createLayout(12, DOORS[room]);
    for (const door of doors) {
      assert.ok(
        DOORS[door.to].some(({ to }) => to === room),
        `${door.to} leads back to ${room}`,
      );
      const { x, y } = door.arrival;
      assert.equal(isBlocked(x, y), false, 'there is room to arrive');
      assert.equal(findDoorOn(tileAt(x, y)), null, 'arriving does not lead straight back');
      for (const tile of door.tiles) {
        assert.ok(findPath(tileAt(x, y), tile, isSolid).length > 0);
        assert.equal(findDoorOn(tile), door);
      }
      const step = toScreen(door.step.x, door.step.y);
      assert.equal(findDoorAt(step.x, step.y - 20), door, 'it can be clicked where it is drawn');
    }
  }
  const reachable = DOORS.main.map(({ to }) => to).sort();
  assert.deepEqual(['main', ...reachable].sort(), Object.keys(ROOMS).sort());
});

test('people are only seen in their own room, and appear at once after changing', () => {
  const others = createOtherVisitors();
  const visitor = {
    id: 'a',
    name: 'ada',
    room: 'main',
    x: 0,
    y: 0,
    direction: 'up-left',
    look: {},
  };
  others.applyUpdate({ visitors: [visitor], left: [] });
  assert.equal(others.list('web').length, 0);
  assert.equal(others.applyUpdate({ visitors: [{ ...visitor, room: 'web', x: 50 }], left: [] }), 1);
  assert.equal(others.list('main').length, 0);
  assert.equal(others.list('web')[0].x, 50);
  assert.equal(others.findNamedAt('main', 50, 20), null);
  assert.equal(others.findNamedAt('web', 50, 20).name, 'ada');
});

test('the project of the week can be reached, used and clicked', () => {
  const front = { x: SHOWCASE.x, y: SHOWCASE.y + 1 };
  const spot = { x: centerOf(front.x), y: centerOf(front.y) };
  assert.ok(layout.isSolid(SHOWCASE));
  assert.ok(findPath({ x: 10, y: 6 }, front, layout.isSolid).length > 0);
  assert.ok(layout.isShowcaseNear(spot, 27));
  assert.equal(layout.findSlotNear(spot, 27), null, 'no other pedestal is in reach');
  const { x, y } = toScreen(centerOf(SHOWCASE.x), centerOf(SHOWCASE.y));
  assert.ok(layout.isShowcaseAt(x, y - 20));
  assert.equal(layout.findSlotAt(x, y - 20), null);

  const otherRoom = createLayout(12, DOORS.web);
  assert.equal(otherRoom.isShowcaseNear(spot, 27), false);
  assert.equal(otherRoom.isShowcaseAt(x, y - 20), false);
});

test('the winner stands in the main hall, whichever room it is in', () => {
  const rooms = createRooms();
  const projects = [{ id: 5, room: 'web', slot: 0 }];
  rooms.setHall({ rooms: { main: 12, web: 12 }, projects, projectOfTheWeekId: 5 });
  assert.equal(rooms.get('main').projectOfTheWeek.id, 5);
  assert.equal(rooms.get('main').projects.size, 0);
  rooms.setHall({ rooms: { main: 12, web: 12 }, projects, projectOfTheWeekId: null });
  assert.equal(rooms.get('main').projectOfTheWeek, null);
});

test('the plaques of the project of the week cover no other pedestal or trophy', () => {
  const week = toScreen(centerOf(SHOWCASE.x), centerOf(SHOWCASE.y));
  for (let y = week.y + 10; y < week.y + 32; y++) {
    // The title is wide, and the name below it is narrower.
    const half = y < week.y + 20 ? 46 : 32;
    for (let x = week.x - half; x <= week.x + half; x++) {
      assert.equal(layout.findSlotAt(x, y), null);
    }
  }
});

test('people arrive somewhere they can walk away from', () => {
  for (let i = 0; i < 30; i++) {
    const { x, y } = pickArrival();
    assert.ok(!layout.isBlocked(x, y));
    assert.ok(!layout.isShowcaseNear({ x, y }, 27), 'not already at the project of the week');
  }
});
