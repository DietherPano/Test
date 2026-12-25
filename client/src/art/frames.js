import { drawSprite } from './canvas.js';
import { drawText, fitText, textWidth } from './font.js';
import { TIERS } from './trophies.js';

/** The part of a frame that shows the picture. */
export const PICTURE = { width: 32, height: 20 };
const BORDER = 2;

/** One frame for each trophy, in its metal. */
export const FRAMES = TIERS.map(({ colors }) =>
  drawSprite(PICTURE.width + 2 * BORDER, PICTURE.height + 2 * BORDER, (rect, g) => {
    const { width, height } = g.canvas;
    rect(colors[1], 0, 0, width, height);
    rect(colors[2], 0, 0, width - 1, height - 1);
    rect(colors[3], 0, 0, width - 1, 1);
    rect(colors[3], 0, 0, 1, height - 1);
    rect(colors[1], BORDER - 1, BORDER - 1, PICTURE.width + 1, PICTURE.height + 1);
    rect('#2a1b22', BORDER, BORDER, PICTURE.width, PICTURE.height);
  }),
);
export const FRAME_BORDER = BORDER;

const LANGUAGES = {
  JavaScript: { name: 'JS', color: '#e8c53a', ink: '#2a1b22' },
  TypeScript: { name: 'TS', color: '#3178c6' },
  Python: { name: 'PY', color: '#3b6f9e' },
  HTML: { name: 'HTML', color: '#d0502f' },
  CSS: { name: 'CSS', color: '#6d4aa0' },
  Java: { name: 'JAVA', color: '#a5662a' },
  'C#': { name: 'C#', color: '#2f8a3a' },
  'C++': { name: 'C++', color: '#c44a78' },
  C: { name: 'C', color: '#666f78' },
  PHP: { name: 'PHP', color: '#5a659c' },
  Ruby: { name: 'RUBY', color: '#8c2730' },
  Go: { name: 'GO', color: '#1d92ae' },
  Rust: { name: 'RUST', color: '#a4593a' },
  Kotlin: { name: 'KT', color: '#8a5fd6' },
  Swift: { name: 'SWIFT', color: '#d9603a' },
  Dart: { name: 'DART', color: '#1c8a8a' },
  Vue: { name: 'VUE', color: '#3a9a6c' },
  Shell: { name: 'SH', color: '#4d8a35' },
};
const OTHER_COLOR = '#4a6670';

const cards = new Map();

/** What hangs in the frame of a project without pictures: its language in that language's color. */
export function languageCard({ repo, language }) {
  const label = language ?? (repo ? 'CODE' : 'HELLO');
  if (!cards.has(label)) cards.set(label, paintCard(label));
  return cards.get(label);
}

function paintCard(label) {
  const { name, color, ink } = { name: label, color: OTHER_COLOR, ...LANGUAGES[label] };
  return drawSprite(PICTURE.width, PICTURE.height, (rect, g) => {
    rect(color, 0, 0, PICTURE.width, PICTURE.height);
    rect('rgb(255 255 255 / .16)', 0, 0, PICTURE.width, 3);
    rect('rgb(20 10 30 / .22)', 0, PICTURE.height - 3, PICTURE.width, 3);
    const size = textWidth(name) * 2 <= PICTURE.width - 4 ? 2 : 1;
    const text = fitText(name, (PICTURE.width - 4) / size);
    const left = Math.round((PICTURE.width - textWidth(text) * size) / 2);
    drawText(g, text, left, Math.round((PICTURE.height - 5 * size) / 2), ink ?? '#fff6e0', size);
  });
}
