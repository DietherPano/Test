import { flip, fromRows } from './canvas.js';

const COLORS = {
  o: '#2a1b2c',
  a: '#e0924a',
  b: '#b8672f',
  w: '#fff0dc',
  k: '#2a1b2c',
  p: '#e07a70',
};
const SITTING = [
  '.......o.o..',
  '......oaoao.',
  '......oaaao.',
  '......okako.',
  '......oapwo.',
  '.....oaaao..',
  '....obaaao..',
  '...oaabwwo..',
  '.o.obaawwo..',
  'oaooaabwwo..',
  'obaobaawwo..',
  '.ooooooooo..',
];
const BODY = [
  '...........o.o..',
  '.o........oaoao.',
  'oao.......oaaao.',
  'obo.......okako.',
  'oao.ooooooaapwo.',
  '.oaaabaabaaaoo..',
  '..oabaabaaaao...',
  '..oaaaaaawwwo...',
];
const WALKING = [
  ['..oao.oo.oao....', '..oo......oo....'],
  ['...oao..oao.....', '...oo...oo......'],
];
const facing = (rows) => {
  const right = fromRows(rows, COLORS);
  return { right, left: flip(right) };
};
const sitting = facing(SITTING);
const walking = WALKING.map((legs) => facing([...BODY, ...legs]));

/** The cat's picture. `side` is 'left' or 'right', and `frame` is null while it sits. */
export const catSprite = (side, frame) => (frame === null ? sitting : walking[frame % 2])[side];
