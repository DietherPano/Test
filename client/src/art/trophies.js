import { fromRows } from './canvas.js';

// One shape for each tier. Left halves, mirrored when drawn. "3" is the highlight and only stays on the left.
const SHAPES = [
  [
    '......1',
    '.....12',
    '.....12',
    '....122',
    '1111223',
    '.122232',
    '..12322',
    '...1222',
    '..12222',
    '..12221',
    '.12211.',
    '.111...',
  ],
  [
    '...1111',
    '..12322',
    '.123222',
    '1232222',
    '1111111',
    '1223222',
    '.122322',
    '..12232',
    '...1222',
    '....122',
    '.....12',
    '......1',
  ],
  [
    '.111111',
    '1122322',
    '1.12322',
    '1.12322',
    '11.1232',
    '...1222',
    '....122',
    '.....12',
    '.....12',
    '....112',
    '...1222',
    '...1111',
  ],
];
export const TIERS = [
  {
    name: 'Bronze',
    likes: 0,
    colors: { 1: '#6e3a26', 2: '#b96b3c', 3: '#eeb07a' },
    glow: '#f0a868',
  },
  {
    name: 'Silver',
    likes: 3,
    colors: { 1: '#4f5f73', 2: '#a3b4c2', 3: '#f4fafa' },
    glow: '#c4dcec',
  },
  {
    name: 'Gold',
    likes: 10,
    colors: { 1: '#94591a', 2: '#edb53c', 3: '#fff0a8' },
    glow: '#ffd76a',
  },
];
export const tierOf = (likes) => TIERS.findLastIndex((t) => likes >= t.likes);

const TROPHIES = TIERS.map((tier, index) =>
  fromRows(
    SHAPES[index].map((row) => row + [...row].reverse().join('').replaceAll('3', '2')),
    tier.colors,
  ),
);

export const trophyFor = ({ likes }) => TROPHIES[tierOf(likes)];
