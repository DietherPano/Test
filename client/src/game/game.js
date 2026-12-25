import { createRandomLook } from '../../../shared/character.js';
import { DEFAULT_ROOM } from '../../../shared/rooms.js';
import { daylightAt } from '../art/daylight.js';
import { catAt } from './cat-walk.js';
import { isCatAt } from './cat.js';
import { createCelebration } from './celebration.js';
import { createInput } from './input.js';
import { createJourney } from './journey.js';
import { CARPET_COLUMN, centerOf, pickArrival, slotTile, tileAt } from './layout.js';
import { createOtherVisitors, fadeEmote, startEmote } from './other-visitors.js';
import { animate, createPlayer, walk } from './player.js';
import { toMap, toMapDirection } from './projection.js';
import { createRenderer } from './renderer.js';
import { createRooms } from './rooms.js';
import { isPromptAt } from './stands.js';

const WALK_SPEED = 84; // pixels per second
const REACH = 27;
const MAX_FRAME_SECONDS = 0.05;

/**
 * Runs the walkable hall. These callbacks tell the page what happens:
 * - `onVisitSlot({ room, slot })` when the visitor uses a stand
 * - `onVisitShowcase()` when they look at the project of the week
 * - `onVisitPerson(login)` when they click someone who is signed in
 * - `onEnterRoom(room)` when they arrive in another room
 * - `onNearProject({ project, stand, visitorX })` on every frame at a stand, and otherwise with null
 * - `onSound(name)` when something makes a sound
 */
export function createGame(
  canvas,
  { onVisitSlot, onVisitShowcase, onVisitPerson, onEnterRoom, onNearProject, onSound },
) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const arrival = pickArrival();
  const player = createPlayer(arrival.x, arrival.y, createRandomLook());
  const journey = createJourney(player);
  const others = createOtherVisitors();
  const celebration = createCelebration({ onSound });
  const renderer = createRenderer(canvas, { signal });
  const rooms = createRooms();
  let roomId = DEFAULT_ROOM;
  let room = null; // the current one, once loaded
  let isPaused = false;

  const findNearbySlot = () => room?.layout.findSlotNear(player, REACH) ?? null;
  const isAtShowcase = () => room?.layout.isShowcaseNear(player, REACH) ?? false;
  const findCat = () => (roomId === DEFAULT_ROOM ? catAt(Date.now() / 1000) : null);

  /** The project at the stand beside the visitor, and where it is on the page. */
  function findNearbyProject() {
    const slot = findNearbySlot();
    const isShowcase = slot === null && isAtShowcase();
    const project = isShowcase ? room.projectOfTheWeek : room.projects.get(slot);
    if (!project || isPaused) return null;
    const tile = isShowcase ? room.layout.showcase : slotTile(slot);
    return { project, stand: renderer.standToPage(tile), visitorX: renderer.toPageX(player) };
  }

  /** Puts the visitor at the door they would have come through. */
  function enterRoom(id) {
    const { doors } = rooms.get(id).layout;
    const door = doors.find(({ to }) => to === roomId) ?? doors[0];
    roomId = id;
    room = rooms.get(id);
    journey.stop();
    input.release();
    Object.assign(player, door.arrival);
    onSound('door');
    onEnterRoom(id);
  }

  /** Walks to a stand in any room, and calls `arrive` there. */
  function walkToSlot({ room: id, slot }, arrive = () => onVisitSlot({ room: id, slot })) {
    if (id !== roomId) enterRoom(id);
    const { x, y } = slotTile(slot);
    journey.start({ x, y: y + 1 }, room.layout.isSolid, arrive);
  }

  function walkToShowcase() {
    const { x, y } = room.layout.showcase;
    journey.start({ x, y: y + 1 }, room.layout.isSolid, onVisitShowcase);
  }

  /** Does something with whoever is at this point on screen. Returns whether anyone is. */
  function greetAt({ x, y }) {
    const cat = findCat();
    if (cat && isCatAt(cat, x, y)) {
      celebration.petCat(cat);
      return true;
    }
    const person = others.findNamedAt(roomId, x, y);
    if (person) onVisitPerson(person.name);
    return person !== null;
  }

  function goTo({ x, y }) {
    const { layout } = room;
    const slot = layout.findSlotAt(x, y);
    if (layout.isShowcaseAt(x, y)) walkToShowcase();
    else if (slot !== null) walkToSlot({ room: roomId, slot });
    else {
      const spot = toMap(x, y);
      journey.start(layout.findDoorAt(x, y)?.tiles[0] ?? tileAt(spot.x, spot.y), layout.isSolid);
    }
  }

  /** Opens the stand beside the visitor. */
  function openStand() {
    const slot = findNearbySlot();
    if (slot !== null) onVisitSlot({ room: roomId, slot });
    else if (isAtShowcase()) onVisitShowcase();
  }

  function isOnPrompt({ x, y }) {
    const slot = findNearbySlot();
    if (slot !== null) return isPromptAt(slotTile(slot), x, y);
    return isAtShowcase() && isPromptAt(room.layout.showcase, x, y);
  }

  const input = createInput(canvas, {
    signal,
    isPaused: () => isPaused,
    onWalk: journey.stop,
    onUse: openStand,
    onPoint(canvasX, canvasY) {
      if (!room) return;
      const point = renderer.toScene(canvasX, canvasY);
      if (isOnPrompt(point)) openStand();
      else if (!greetAt(point)) goTo(point);
    },
  });

  function setHall(hall) {
    const oldLayout = room?.layout;
    rooms.setHall(hall);
    celebration.checkLikes(hall.projects, roomId);
    room = rooms.get(roomId);
    if (!room || room.layout === oldLayout) return;
    const { layout } = room;
    journey.stop();
    // The room gets shorter when its last project is removed.
    player.y = Math.min(player.y, centerOf(layout.rows - 2));
    if (layout.isBlocked(player.x, player.y)) player.x = centerOf(CARPET_COLUMN);
  }

  function movePlayer(seconds) {
    const direction = toMapDirection(input.getDirection());
    const distance = WALK_SPEED * seconds;
    if (direction.dx || direction.dy) walk(player, direction, distance, room.layout.isBlocked);
    else journey.advance(distance);
    const step = Math.floor(player.walkTime / 2);
    animate(player, seconds);
    if (Math.floor(player.walkTime / 2) > step) onSound('step');
  }

  function update(seconds) {
    others.update(seconds);
    celebration.hearts.update(seconds);
    fadeEmote(player, seconds);
    player.isMoving = false;
    if (isPaused) {
      input.release();
      return;
    }
    movePlayer(seconds);
    const door = room.layout.findDoorOn(tileAt(player.x, player.y));
    if (door) enterRoom(door.to);
    else journey.finishIfThere();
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
        hearts: celebration.hearts,
        cat: findCat(),
        daylight: daylightAt(new Date().getHours()),
        others: others.list(roomId),
        activeSlot: isPaused ? null : findNearbySlot(),
        isAtShowcase: !isPaused && isAtShowcase(),
      };
      renderer.render(scene, now / 1000);
      onNearProject(findNearbyProject());
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);

  return {
    setHall,
    walkToSlot,
    findNearbySlot,
    /** Puts the visitor in front of a stand at once. The hall must have loaded. */
    placeAt({ room: id, slot }) {
      if (id !== roomId) enterRoom(id);
      const { x, y } = slotTile(slot);
      Object.assign(player, { x: centerOf(x), y: centerOf(y + 1), direction: 'up-right' });
    },
    goToRoom(id) {
      if (id !== roomId) enterRoom(id);
    },
    /** How many people are in each room, counting this visitor: a Map by room. */
    countPeople: () => others.countByRoom(roomId),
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
