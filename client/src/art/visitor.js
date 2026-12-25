import { LOOK_OPTIONS } from '../../../shared/character.js';
import { GLASSES, HATS } from './accessories.js';
import { flip, fromRows, makeCanvas } from './canvas.js';
import { darken, lighten } from './color.js';
import { HAIRSTYLES } from './hairstyles.js';

// Chibi proportions: the head is over half of the height, on a small body with stubby legs.
// Both views are turned slightly to the right, and flipped to face left.
// o outline, h hair, H its shade, i its shine, s skin, S its shade, r blush, e eye, w white,
// c outfit, d its shade, l its shine, p trousers, b shoes, g gold, G its shade, f frame of glasses,
// k dark lens, z its shine
const HAIR = [
  '....oooooooo....',
  '..oohhhhhhhhoo..',
  '.ohhhiiiihhhhho.',
  '.ohhiihhhhhhhho.',
  'ohhhhhhhhhhhhhho',
];
const FACE = [
  'ohhhhhhhhshhhhho',
  'ohHhhhsshsssshho',
  'ohHhsseessseesso',
  'ohHssswessswesso',
  '.oHsrreessseero.',
  '..oHSsssssssSo..',
  '...ooSSSSSSoo...',
];
const BACK_OF_HEAD = [
  'ohhhhhhhhhhhhhho',
  'ohHhhhhhhhhhhhho',
  'ohHhhhhhhhhhhsso',
  'ohHhhhhhhhhhhsso',
  '.oHHhhhhhhhhhso.',
  '..oHHhhhhhhHHo..',
  '...ooHHHHHHoo...',
];
const COLLAR = '...occcwwccco...';
const NAPE = '...occcccccco...';
const BODY = ['..ocdccccccdco..', '..osdccccccdso..', '...oddddddddo...', '...oppppppppo...'];
const LEGS = [
  ['...opppoopppo...', '...obbboobbbo...', '....ooo..ooo....'],
  ['...opppoobbbo...', '...obbbo.ooo....', '....ooo.........'],
  ['...obbboopppo...', '....ooo.obbbo...', '.........ooo....'],
];
const FRONT = [...HAIR, ...FACE, COLLAR, ...BODY];
const BACK = [...HAIR, ...BACK_OF_HEAD, NAPE, ...BODY];
const FIXED_COLORS = {
  o: '#2a1b2c',
  e: '#2a1b2c',
  w: '#fff6e4',
  p: '#3d4566',
  b: '#6b4436',
  r: '#e07a70',
  g: '#f3c65a',
  G: '#b9792f',
  f: '#4a5a94',
  k: '#262a40',
  z: '#8fa6d8',
};
/** The size of a character, with space around the body for hair and hats. */
const SIZE = { width: 20, height: 24 };
const BODY_X = 2;
const BODY_Y = 4;
const cache = new Map();

function createPalette({ hair, skin, outfit }) {
  const [h] = LOOK_OPTIONS.hair[hair];
  const [s] = LOOK_OPTIONS.skin[skin];
  const [c, d] = LOOK_OPTIONS.outfit[outfit];
  return {
    ...FIXED_COLORS,
    h,
    H: darken(h, 0.3),
    i: lighten(h, 0.35),
    s,
    S: darken(s, 0.2),
    c,
    d,
    l: lighten(c, 0.35),
  };
}

/** Draws the character from one side: the body, then the hair, glasses and hat over it. */
function drawView(side, rows, look, palette) {
  const canvas = makeCanvas(SIZE.width, SIZE.height);
  const g = canvas.getContext('2d');
  const drawLayer = (layer) => {
    if (layer) g.drawImage(fromRows(layer.rows, palette), 0, layer.top);
  };
  const hat = HATS[look.hat];
  const hairstyle = HAIRSTYLES[look.hairstyle];
  g.drawImage(fromRows(rows, palette), BODY_X, BODY_Y);
  drawLayer((hat.hides > 0 && hairstyle.underHat) || hairstyle[side]);
  g.clearRect(0, 0, SIZE.width, hat.hides);
  drawLayer(GLASSES[look.glasses][side]);
  drawLayer(hat[side]);
  return canvas;
}

function buildSprites(look) {
  const palette = createPalette(look);
  const front = LEGS.map((legs) => drawView('front', [...FRONT, ...legs], look, palette));
  const back = LEGS.map((legs) => drawView('back', [...BACK, ...legs], look, palette));
  return {
    'down-right': front,
    'down-left': front.map(flip),
    'up-right': back,
    'up-left': back.map(flip),
  };
}

/** Walking frames for a look, by direction. The first frame is standing still. */
export function visitorSprites(look) {
  const { hair, skin, outfit, hairstyle, hat, glasses } = look;
  const key = [hair, skin, outfit, hairstyle, hat, glasses].join('/');
  if (!cache.has(key)) cache.set(key, buildSprites(look));
  return cache.get(key);
}
