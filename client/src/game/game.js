import { createRandomLook } from '../../../shared/character.js';
import { createInput } from './input.js';
import { CARPET_COLUMN, centerOf, createLayout, slotTile, tileAt } from './layout.js';
import { createOtherVisitors, fadeEmote, startEmote } from './other-visitors.js';
import { findPath } from './pathfinding.js';
import { animate, createPlayer, followPath, walk } from './player.js';
import { toMap, toMapDirection } from './projection.js';
import { createRenderer } from './renderer.js';

const WALK_SPEED = 84; // pixels per second
const REACH = 27;
const START_ROW = 5;
const MAX_FRAME_SECONDS = 0.05;

/**
 * Runs the walkable hall. `onVisitSlot(slot)` fires when the visitor uses a pedestal, and
 * `onVisitPerson(login)` when they click someone who is signed in.
 */
export function createGame(canvas, { onVisitSlot, onVisitPerson }) {
  const listeners = new AbortController();
  const { signal } = listeners;
  // Spread arrivals over the carpet, so people do not appear on top of each other.
  const startColumn = CARPET_COLUMN - 1 + Math.floor(Math.random() * 3);
  const player = createPlayer(centerOf(startColumn), centerOf(START_ROW), createRandomLook());
  const others = createOtherVisitors();
  const renderer = createRenderer(canvas, { signal });
  let layout = null;
  let projects = new Map(); // by slot
  let path = [];
  let destinationSlot = null;
  let isPaused = false;

  const findNearbySlot = () => layout?.findSlotNear(player, REACH) ?? null;

  function stopWalking() {
    path = [];
    destinationSlot = null;
  }

  function walkToTile(tile) {
    destinationSlot = null;
    path = findPath(tileAt(player.x, player.y), tile, layout.isSolid).map(({ x, y }) => ({
      x: centerOf(x),
      y: centerOf(y),
    }));
  }

  function walkToSlot(slot) {
    const { x, y } = slotTile(slot);
    walkToTile({ x, y: y + 1 });
    destinationSlot = slot;
  }

  const input = createInput(canvas, {
    signal,
    isPaused: () => isPaused,
    onWalk: stopWalking,
    onUse() {
      const slot = findNearbySlot();
      if (slot !== null) onVisitSlot(slot);
    },
    onPoint(canvasX, canvasY) {
      if (!layout) return;
      const { x, y } = renderer.toScene(canvasX, canvasY);
      const person = others.findNamedAt(x, y);
      if (person) {
        onVisitPerson(person.name);
        return;
      }
      const slot = layout.findSlotAt(x, y);
      if (slot !== null) {
        walkToSlot(slot);
        return;
      }
      const spot = toMap(x, y);
      walkToTile(tileAt(spot.x, spot.y));
    },
  });

  function setHall(hall) {
    projects = new Map(hall.projects.map((project) => [project.slot, project]));
    if (layout?.slots === hall.slots) return;
    layout = createLayout(hall.slots);
    stopWalking();
    // The hall gets shorter when its last project is removed.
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
    if (direction.dx || direction.dy) walk(player, direction, distance, layout.isBlocked);
    else followPath(player, path, distance);
    animate(player, seconds);

    if (destinationSlot !== null && path.length === 0) {
      const slot = destinationSlot;
      destinationSlot = null;
      player.direction = 'up-right';
      onVisitSlot(slot);
    }
  }

  let frame;
  let lastFrame = performance.now();
  function tick(now) {
    const seconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, now - lastFrame) / 1000);
    lastFrame = now;
    if (layout) {
      update(seconds);
      const activeSlot = isPaused ? null : findNearbySlot();
      renderer.render({ layout, projects, player, others: others.list(), activeSlot }, now / 1000);
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);

  return {
    setHall,
    walkToSlot,
    findNearbySlot,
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
