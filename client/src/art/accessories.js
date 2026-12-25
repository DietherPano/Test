// Hats and glasses, drawn over a character's head. The letters are explained in visitor.js.
// `top` is the row where a picture starts.

const CAP = [
  '.......oooooo.......',
  '.....oocccccdoo.....',
  '....occllcccccdo....',
  '...occlcccccccddo...',
  '..occccccccccccddo..',
];
const BEANIE = {
  top: 1,
  rows: [
    '........owwo........',
    '.......owwwwo.......',
    '......oowwwwoo......',
    '.....occcccccco.....',
    '....occllcccccdo....',
    '...occlcccccccddo...',
    '..oddcddcddcddcddo..',
    '..oddcddcddcddcddo..',
  ],
};
const CROWN = {
  top: 1,
  rows: [
    '.....o...oo...o.....',
    '....ogo.oggo.ogo....',
    '....oggoggggoggo....',
    '....oggrggggrggo....',
    '....oGGGGGGGGGGo....',
  ],
};
const WIZARD = {
  top: 0,
  rows: [
    '..........oo........',
    '.........occo.......',
    '........occdo.......',
    '.......occcddo......',
    '......occlccddo.....',
    '.....occlccccddo....',
    '.....oggggggggGo....',
    '.ooocccccccccccdooo.',
    'occccccccccccddddddo',
    '.oooo..........oooo.',
  ],
};
const HEADPHONES = {
  top: 3,
  rows: [
    '......oooooooo......',
    '....ooddddddddoo....',
    '...oddo......oddo...',
    '..oddo........oddo..',
    '..odo..........odo..',
    '.odo............odo.',
    '.oooo..........oooo.',
    '.occo..........odco.',
    '.occo..........odco.',
    '.occo..........odco.',
    '..oo............oo..',
  ],
};

/** `hides` is how many rows of hair, from the top, disappear under the hat. */
export const HATS = {
  none: { hides: 0 },
  cap: {
    hides: 7,
    front: { top: 3, rows: [...CAP, '..oddddddccccccccco.', '........ooooooooooo.'] },
    back: { top: 3, rows: [...CAP, '..oddddddddddddddo..'] },
  },
  beanie: { hides: 7, front: BEANIE, back: BEANIE },
  crown: { hides: 4, front: CROWN, back: CROWN },
  wizard: { hides: 7, front: WIZARD, back: WIZARD },
  headphones: { hides: 0, front: HEADPHONES, back: HEADPHONES },
};

export const GLASSES = {
  none: {},
  round: {
    front: {
      top: 10,
      rows: [
        '.......ffff.ffff....',
        '....ffff..fff..f....',
        '.......f..f.f..f....',
        '.......f..f.f..f....',
        '.......ffff.ffff....',
      ],
    },
  },
  shades: {
    front: {
      top: 11,
      rows: ['....kkkkkkkkkkkkk...', '.......kzkk.kzkk....', '........kk...kk.....'],
    },
  },
};
