import { animate } from './player.js';
import { toScreen } from './projection.js';

export const EMOTE_SECONDS = 2.5;
// Higher catches up faster. This smooths the ten updates a second into steady walking.
const CATCH_UP_RATE = 12;

/** Counts an emote down and removes it when its time is up. */
export function fadeEmote(person, seconds) {
  if (!person.emote) return;
  person.emoteSeconds -= seconds;
  if (person.emoteSeconds <= 0) person.emote = null;
}

export function startEmote(person, emote) {
  person.emote = emote;
  person.emoteSeconds = EMOTE_SECONDS;
}

/** The other people in the hall. Each glides toward the last position the server sent. */
export function createOtherVisitors() {
  const people = new Map();

  function receive({ id, name, x, y, direction, isMoving, look, emote }) {
    const person = people.get(id) ?? { x, y, walkTime: 0, emote: null, emoteSeconds: 0 };
    Object.assign(person, { name, direction, isMoving, look, target: { x, y } });
    if (emote) startEmote(person, emote);
    people.set(id, person);
  }

  return {
    list: () => [...people.values()],
    clear: () => people.clear(),

    /** The signed-in person drawn at this spot on screen, counting their name tag, or null. */
    findNamedAt(screenX, screenY) {
      const isHit = (person) => {
        const { x, y } = toScreen(person.x, person.y);
        return Math.abs(x - screenX) < 9 && screenY > y - 28 && screenY < y + 4;
      };
      return [...people.values()].find((person) => person.name && isHit(person)) ?? null;
    },

    /** Applies news from the server and returns how many others are here. */
    applyUpdate({ visitors, left }) {
      visitors.forEach(receive);
      left.forEach((id) => people.delete(id));
      return people.size;
    },

    update(seconds) {
      const share = Math.min(1, seconds * CATCH_UP_RATE);
      for (const person of people.values()) {
        person.x += (person.target.x - person.x) * share;
        person.y += (person.target.y - person.y) * share;
        animate(person, seconds);
        fadeEmote(person, seconds);
      }
    },
  };
}
