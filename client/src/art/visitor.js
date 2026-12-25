import { LOOK_OPTIONS } from '../../../shared/character.js';
import { flip, fromRows } from './canvas.js';

const LEGS = [
  ['..pppppppp..', '..ppp..ppp..', '..bbb..bbb..'],
  ['..pppppppp..', '..ppp..bbb..', '..bbb.......'],
  ['..pppppppp..', '..bbb..ppp..', '.......bbb..'],
];
const TORSO = ['..cccwwccc..', '.cccccccccc.', '.cdccccccdc.', '.sdccccccds.', '..dddddddd..'];
// Both are turned slightly to the right, and flipped to face left.
const FRONT = [
  '...hhhhhh...',
  '..hhhhhhhh..',
  '.hhhhhhhhhh.',
  '.hhhhssssss.',
  '.hhhsssesse.',
  '.hhhsssesse.',
  '..hhssssss..',
  '...hssssss..',
  '..ccccwwcc..',
  ...TORSO.slice(1),
];
const BACK = [
  '...hhhhhh...',
  '..hhhhhhhh..',
  '.hhhhhhhhhh.',
  '.hhhhhhhhhh.',
  '.hhhhhhhhss.',
  '.hhhhhhhhss.',
  '..hhhhhhhs..',
  '...hhhhhh...',
  '..cccccccc..',
  ...TORSO.slice(1),
];
const FIXED_COLORS = { e: '#2a1b22', w: '#f0e6d0', p: '#343a52', b: '#1d1f2c' };
const cache = new Map();

function buildSprites({ hair, skin, outfit }) {
  const [h] = LOOK_OPTIONS.hair[hair];
  const [s] = LOOK_OPTIONS.skin[skin];
  const [c, d] = LOOK_OPTIONS.outfit[outfit];
  const palette = { ...FIXED_COLORS, h, s, c, d };
  const frames = (body) => LEGS.map((legs) => fromRows([...body, ...legs], palette));
  const front = frames(FRONT);
  const back = frames(BACK);
  return {
    'down-right': front,
    'down-left': front.map(flip),
    'up-right': back,
    'up-left': back.map(flip),
  };
}

/** Walking frames for a look, by direction. The first frame is standing still. */
export function visitorSprites(look) {
  const key = `${look.hair}/${look.skin}/${look.outfit}`;
  if (!cache.has(key)) cache.set(key, buildSprites(look));
  return cache.get(key);
}
