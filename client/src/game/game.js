import { createRandomLook } from '../../../shared/character.js';
import { DEFAULT_ROOM } from '../../../shared/rooms.js';
import { createInput } from './input.js';
import { CARPET_COLUMN, centerOf, slotTile, tileAt } from './layout.js';
import { createOtherVisitors, fadeEmote, startEmote } from './other-visitors.js';
import { findPath } from './pathfinding.js';
import { animate, createPlayer, followPath, walk } from './player.js';
import { toMap, toMapDirection } from './projection.js';
import { createRenderer } from './renderer.js';
import { createRooms } from './rooms.js';

const WALK_SPEED = 84; // pixels per second
const REACH = 27;
const START_ROW = 8; // between the plaques of the project of the week and the first pillar
const MAX_FRAME_SECONDS = 0.05;

/**
 * Runs the walkable hall. `onVisitSlot({ room, slot })` fires when the visitor uses a pedestal,
 * `onVisitShowcase()` when they look at the project of the week, `onVisitPerson(login)` when they click someone who is signed in, and `onEnterRoom(room)` when
 * they arrive in another room.
 */
export function createGame(canvas, { onVisitSlot, onVisitShowcase, onVisitPerson, onEnterRoom }) {
  const listeners = new AbortController();
  const { signal } = listeners;
  // Spread arrivals over the carpet, so people do not appear on top of each other.
  const startColumn = CARPET_COLUMN - 1 + Math.floor(Math.random() * 3);
  const player = createPlayer(centerOf(startColumn), centerOf(START_ROW), createRandomLook());
  const others = createOtherVisitors();
  const renderer = createRenderer(canvas, { signal });
  const rooms = createRooms();
  let roomId = DEFAULT_ROOM;
  let room = null; // the current one, once loaded
  let path = [];
  let onArrive = null; // what to do at the end of the path
  let isPaused = false;

  const findNearbySlot = () => room?.layout.findSlotNear(player, REACH) ?? null;

  const isAtShowcase = () => room?.layout.isShowcaseNear(player, REACH) ?? false;

  function stopWalking() {
    path = [];
    onArrive = null;
  }

  function walkToTile(tile) {
    onArrive = null;
    path = findPath(tileAt(player.x, player.y), tile, room.layout.isSolid).map(({ x, y }) => ({
      x: centerOf(x),
      y: centerOf(y),
    }));
  }

  /** Puts the visitor at the door they would have come through. */
  function enterRoom(id) {
    const { doors } = rooms.get(id).layout;
    const door = doors.find(({ to }) => to === roomId) ?? doors[0];
    roomId = id;
    room = rooms.get(id);
    stopWalking();
    input.release();
    Object.assign(player, door.arrival);
    onEnterRoom(id);
  }

  function walkToSlot({ room: id, slot }) {
    if (id !== roomId) enterRoom(id);
    const { x, y } = slotTile(slot);
    walkToTile({ x, y: y + 1 });
    onArrive = () => onVisitSlot({ room: id, slot });
  }

  function walkToShowcase() {
    const { x, y } = room.layout.showcase;
    walkToTile({ x, y: y + 1 });
    onArrive = onVisitShowcase;
  }

  const input = createInput(canvas, {
    signal,
    isPaused: () => isPaused,
    onWalk: stopWalking,
    onUse() {
      const slot = findNearbySlot();
      if (slot !== null) onVisitSlot({ room: roomId, slot });
      else if (isAtShowcase()) onVisitShowcase();
    },
    onPoint(canvasX, canvasY) {
      if (!room) return;
      const { x, y } = renderer.toScene(canvasX, canvasY);
      const person = others.findNamedAt(roomId, x, y);
      if (person) {
        onVisitPerson(person.name);
        return;
      }
      if (room.layout.isShowcaseAt(x, y)) {
        walkToShowcase();
        return;
      }
      const slot = room.layout.findSlotAt(x, y);
      if (slot !== null) {
        walkToSlot({ room: roomId, slot });
        return;
      }
      const spot = toMap(x, y);
      walkToTile(room.layout.findDoorAt(x, y)?.tiles[0] ?? tileAt(spot.x, spot.y));
    },
  });

  function setHall(hall) {
    const oldLayout = room?.layout;
    rooms.setHall(hall);
    room = rooms.get(roomId);
    if (!room || room.layout === oldLayout) return;
    const { layout } = room;
    stopWalking();
    // The room gets shorter when its last project is removed.
    player.y = Math.min(player.y, centerOf(layout.rows - 2));
    if (layout.isBlocked(player.x, player.y)) player.x = centerOf(CARPET_COLUMN);
  }

  function update(seconds) {
    others.update(seconds);
    fadeEmote(player, seconds);
    player.isMoving = false;
    if (isPaused) {
      input.release();
      return;
    }
    const direction = toMapDirection(input.getDirection());
    const distance = WALK_SPEED * seconds;
    if (direction.dx || direction.dy) walk(player, direction, distance, room.layout.isBlocked);
    else followPath(player, path, distance);
    animate(player, seconds);

    const door = room.layout.findDoorOn(tileAt(player.x, player.y));
    if (door) {
      enterRoom(door.to);
      return;
    }
    if (onArrive && path.length === 0) {
      const arrive = onArrive;
      onArrive = null;
      player.direction = 'up-right';
      arrive();
    }
  }

  let frame;
  let lastFrame = performance.now();
  function tick(now) {
    const seconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, now - lastFrame) / 1000);
    lastFrame = now;
    if (room) {
      update(seconds);
      const scene = {
        ...room,
        player,
        others: others.list(roomId),
        activeSlot: isPaused ? null : findNearbySlot(),
        isAtShowcase: !isPaused && isAtShowcase(),
      };
      renderer.render(scene, now / 1000);
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);

  return {
    setHall,
    walkToSlot,
    findNearbySlot,
    getRoom: () => roomId,
    updateOthers: others.applyUpdate,
    clearOthers: others.clear,
    showEmote: (emote) => startEmote(player, emote),
    setLook(look) {
      player.look = look;
    },
    setPaused(value) {
      isPaused = value;
    },
    /** What other visitors need to know about us. */
    getPlayerState: () => ({
      room: roomId,
      x: Math.round(player.x),
      y: Math.round(player.y),
      direction: player.direction,
      isMoving: player.isMoving,
      look: player.look,
    }),
    destroy() {
      listeners.abort();
      cancelAnimationFrame(frame);
    },
  };
}
