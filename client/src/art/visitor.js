import { LOOK_OPTIONS } from '../../../shared/character.js';
import { flip, fromRows } from './canvas.js';

const LEGS = [
  ['..pppppppp..', '..ppp..ppp..', '..bbb..bbb..'],
  ['..pppppppp..', '..ppp..bbb..', '..bbb.......'],
  ['..pppppppp..', '..bbb..ppp..', '.......bbb..'],
];
const SIDE_LEGS = [
  ['...pppppp...', '....pppp....', '....bbbb....'],
  ['...pppppp...', '..ppp..ppp..', '..bb....bbb.'],
  ['...pppppp...', '....ppppp...', '...bb.bbb...'],
];
const TORSO = ['..cccwwccc..', '.cccccccccc.', '.cdccccccdc.', '.sdccccccds.', '..dddddddd..'];
const FRONT = [
  '...hhhhhh...',
  '..hhhhhhhh..',
  '.hhhhhhhhhh.',
  '.hhsssssshh.',
  '.hssessessh.',
  '.hssessessh.',
  '..ssssssss..',
  '...ssssss...',
  ...TORSO,
];
const BACK = [
  '...hhhhhh...',
  '..hhhhhhhh..',
  '.hhhhhhhhhh.',
  '.hhhhhhhhhh.',
  '.hhhhhhhhhh.',
  '.hhhhhhhhhh.',
  '..hhhhhhhh..',
  '...hhhhhh...',
  '..cccccccc..',
  ...TORSO.slice(1),
];
const SIDE = [
  '...hhhhhh...',
  '..hhhhhhhh..',
  '..hhhhhhhh..',
  '..hhhsssss..',
  '..hhhssess..',
  '..hhsssess..',
  '...ssssss...',
  '....ssss....',
  '...cccccc...',
  '...cccccc...',
  '...ccddcc...',
  '...ccddcc...',
  '...dssddd...',
];
const FIXED_COLORS = { e: '#2a1b22', w: '#f0e6d0', p: '#343a52', b: '#1d1f2c' };
const cache = new Map();

function buildSprites({ hair, skin, outfit }) {
  const [h] = LOOK_OPTIONS.hair[hair];
  const [s] = LOOK_OPTIONS.skin[skin];
  const [c, d] = LOOK_OPTIONS.outfit[outfit];
  const palette = { ...FIXED_COLORS, h, s, c, d };
  const frames = (body, legs) => legs.map((leg) => fromRows([...body, ...leg], palette));
  const right = frames(SIDE, SIDE_LEGS);
  return { down: frames(FRONT, LEGS), up: frames(BACK, LEGS), right, left: right.map(flip) };
}

/** Walking frames for a look, by direction. The first frame is standing still. */
export function visitorSprites(look) {
  const key = `${look.hair}/${look.skin}/${look.outfit}`;
  if (!cache.has(key)) cache.set(key, buildSprites(look));
  return cache.get(key);
}
