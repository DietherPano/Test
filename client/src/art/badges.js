import { fillEllipse, fromRows, makeCanvas } from './canvas.js';

const SIZE = 16;
const LOCKED = { rim: '#36414a', face: '#4b5962', symbol: '#6f7d7c' };

const BADGES = {
  'on-display': {
    colors: { rim: '#6e3a26', face: '#d98a55', symbol: '#fff0d0' },
    symbol: ['.#####.', '..###..', '..###..', '..###..', '..###..', '.#####.', '#######'],
  },
  curator: {
    colors: { rim: '#1f5347', face: '#4fa57a', symbol: '#f2ffe0' },
    symbol: ['...#...', '..###..', '...#...', '.......', '.#...#.', '###.###', '.#...#.'],
  },
  'first-fan': {
    colors: { rim: '#7d2b3d', face: '#d85c66', symbol: '#ffe3dc' },
    symbol: ['.......', '.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  },
  'crowd-favorite': {
    colors: { rim: '#94591a', face: '#edb53c', symbol: '#5e2f10' },
    symbol: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
  },
  supporter: {
    colors: { rim: '#3a4b8c', face: '#6f8be0', symbol: '#f4f8ff' },
    symbol: ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'],
  },
  'grand-tour': {
    colors: { rim: '#4a2f73', face: '#9470c9', symbol: '#ffe9a8' },
    symbol: ['.#.....', '.####..', '.######', '.####..', '.#.....', '.#.....', '###....'],
  },
};

function buildBadge({ symbol }, { rim, face, symbol: symbolColor }) {
  const canvas = makeCanvas(SIZE, SIZE);
  const g = canvas.getContext('2d');
  g.fillStyle = rim;
  fillEllipse(g, SIZE / 2, SIZE / 2, 8, 8);
  g.fillStyle = face;
  fillEllipse(g, SIZE / 2, SIZE / 2, 6, 6);
  g.drawImage(fromRows(symbol, { '#': symbolColor }), 5, 5);
  return canvas;
}

export const BADGE_SPRITES = Object.fromEntries(
  Object.entries(BADGES).map(([id, badge]) => [
    id,
    { earned: buildBadge(badge, badge.colors), locked: buildBadge(badge, LOCKED) },
  ]),
);
