// What each hairstyle adds to the short hair in visitor.js, seen from the front and the back.
// `top` is the row where it starts. The letters are explained in visitor.js.

const BUN = {
  top: 0,
  rows: [
    '........oooo........',
    '.......ohiiho.......',
    '.......ohhhho.......',
    '.......oHhhHo.......',
    '........cccc........',
  ],
};
const SPIKES = {
  top: 1,
  rows: [
    '......o....o........',
    '.....oho..oho..o....',
    '...o.ohho.ohhooho...',
    '..ohoohhhohhhhhho...',
    '..ohhhhhhiihhhhhho..',
    '...ohhhhiihhhhhhho..',
  ],
};
const CURLS = [
  '......ooo..ooo......',
  '...oooiihoohhhooo...',
  '..ohhhiihhhhhhhhho..',
  '.ohhhihhhhhhhhhhhho.',
  '.ohhhhhhhhhhhhhhhho.',
  '.oHhhhhhhhhhhhhhhho.',
  'ohhhhhhhhhhhhhhhhhho',
  'ohHhhhhhhhhhhhhhhhho',
];

const CURLS_UNDER_HAT = {
  top: 8,
  rows: [
    '.oo..............oo.',
    'ohH..............Hho',
    'ohH..............Hho',
    'oHH..............HHo',
    '.oHH............HHo.',
    '..oo............oo..',
  ],
};

/** `underHat` replaces a style that is too wide for hats. */
export const HAIRSTYLES = {
  short: {},
  long: {
    front: {
      top: 13,
      rows: [
        '..ohH...........ho..',
        '..ohHH.........Hho..',
        '..ohhH.........Hho..',
        '..ohhH.........Hho..',
        '..ohhHo.......oHho..',
        '...ohHo.......oHo...',
        '....oo.........o....',
      ],
    },
    back: {
      top: 11,
      rows: [
        '...............hh...',
        '...............hh...',
        '..ohHhhhhhhhhhhhho..',
        '..ohHhhhhhhhhhhhho..',
        '..ohHHhhhhhhhhhhho..',
        '..ohHHhhhhhhhhhhho..',
        '..ohHHhhhhhhhhhHho..',
        '...oHHhhhhhhhhHHo...',
        '....oooHHHHHHooo....',
      ],
    },
  },
  ponytail: {
    front: {
      top: 9,
      rows: [
        '.oo.................',
        'ohho................',
        'ohho................',
        'ohho................',
        'ohHo................',
        'ohHo................',
        '.oHo................',
        '.oHo................',
        '..o.................',
      ],
    },
    back: {
      top: 9,
      rows: [
        '.......occo.........',
        '......oihhho........',
        '......ohhhho........',
        '......ohhhho........',
        '......ohhhHo........',
        '......ohhhHo........',
        '......ohhhHo........',
        '......ohhhHo........',
        '.......ohHo.........',
        '........oo..........',
      ],
    },
  },
  bun: { front: BUN, back: BUN },
  spiky: { front: SPIKES, back: SPIKES },
  curly: {
    underHat: CURLS_UNDER_HAT,
    front: {
      top: 1,
      rows: [
        ...CURLS,
        'ohH..............Hho',
        'ohH..............Hho',
        'oHH..............HHo',
        '.oHH............HHo.',
        '..oo............oo..',
      ],
    },
    back: {
      top: 1,
      rows: [
        ...CURLS,
        'ohH..............Hho',
        'ohH..............Hho',
        'oHHhhhhhhhhhhhhhhHHo',
        '.oHHhhhhhhhhhhhhHHo.',
        '..oo............oo..',
      ],
    },
  },
};
