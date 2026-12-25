import { isLook } from '../../shared/character.js';
import { DIRECTIONS, EMOTES } from '../../shared/live-protocol.js';
import { isRoom } from '../../shared/rooms.js';

const MAX_COORDINATE = 100_000;
const isCoordinate = (value) => Number.isFinite(value) && value >= 0 && value <= MAX_COORDINATE;

/** Copies only the known fields, or returns null if any is wrong. */
function readState(value) {
  const { room, x, y, direction, isMoving, look } = value ?? {};
  const isValid =
    isRoom(room) &&
    isCoordinate(x) &&
    isCoordinate(y) &&
    DIRECTIONS.includes(direction) &&
    typeof isMoving === 'boolean' &&
    isLook(look);
  if (!isValid) return null;
  const { hair, skin, outfit } = look;
  return { room, x, y, direction, isMoving, look: { hair, skin, outfit } };
}

/** Tracks who is in the hall and what changed since the last update. Knows nothing of sockets. */
export function createVisitorRoom() {
  const visitors = new Map();
  const emotes = new Map();
  const changed = new Set();
  const left = new Set();

  return {
    has: (id) => visitors.has(id),
    list: () => [...visitors.values()],

    /** Adds or moves a visitor. A null name means a guest. Returns false for bad input. */
    setState(id, name, input) {
      const state = readState(input);
      if (!state) return false;
      visitors.set(id, { id, name, ...state });
      changed.add(id);
      return true;
    },

    emote(id, emote) {
      if (!visitors.has(id) || !EMOTES.includes(emote)) return;
      emotes.set(id, emote);
      changed.add(id);
    },

    leave(id) {
      if (visitors.delete(id)) left.add(id);
      changed.delete(id);
      emotes.delete(id);
    },

    /** Returns what changed and starts over, or null if nothing did. */
    takeUpdate() {
      if (changed.size === 0 && left.size === 0) return null;
      const update = {
        visitors: [...changed].map((id) => ({ ...visitors.get(id), emote: emotes.get(id) })),
        left: [...left],
      };
      changed.clear();
      emotes.clear();
      left.clear();
      return update;
    },
  };
}
