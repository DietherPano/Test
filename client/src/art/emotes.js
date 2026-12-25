import { fromRows } from './canvas.js';

const COLORS = { r: '#d9434f', p: '#ffb3ad', s: '#e8a86c', d: '#8a4f33', y: '#e0a02c' };

export const EMOTE_SPRITES = {
  heart: fromRows(
    [
      '.rr...rr.',
      'rpprrrrrr',
      'rprrrrrrr',
      'rrrrrrrrr',
      '.rrrrrrr.',
      '..rrrrr..',
      '...rrr...',
      '....r....',
    ],
    COLORS,
  ),
  wave: fromRows(
    [
      '...d.d...',
      '.dsdsdsd.',
      '.dsdsdsd.',
      '.dsdsdsdd',
      '.dssssdsd',
      '.dssssssd',
      '..dssssd.',
      '...dddd..',
    ],
    COLORS,
  ),
  clap: fromRows(
    [
      'y...y...y',
      '.y..y..y.',
      '...d.d...',
      '..dsdsd..',
      '.dssdssd.',
      '.dssdssd.',
      '.dssdssd.',
      '..dd.dd..',
    ],
    COLORS,
  ),
};
