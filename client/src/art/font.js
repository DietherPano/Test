// A 3x5 bitmap font. Each glyph is five rows of pixels.
const GLYPHS = {
  A: '010 101 111 101 101',
  B: '110 101 110 101 110',
  C: '011 100 100 100 011',
  D: '110 101 101 101 110',
  E: '111 100 110 100 111',
  F: '111 100 110 100 100',
  G: '011 100 101 101 011',
  H: '101 101 111 101 101',
  I: '111 010 010 010 111',
  J: '001 001 001 101 010',
  K: '101 101 110 101 101',
  L: '100 100 100 100 111',
  M: '10001 11011 10101 10001 10001',
  N: '1001 1101 1011 1001 1001',
  O: '010 101 101 101 010',
  P: '110 101 110 100 100',
  Q: '010 101 101 110 011',
  R: '110 101 110 101 101',
  S: '111 100 111 001 111',
  T: '111 010 010 010 010',
  U: '101 101 101 101 111',
  V: '101 101 101 101 010',
  W: '10001 10001 10101 11011 10001',
  X: '101 101 010 101 101',
  Y: '101 101 010 010 010',
  Z: '111 001 010 100 111',
  0: '111 101 101 101 111',
  1: '010 110 010 010 111',
  2: '110 001 010 100 111',
  3: '110 001 010 001 110',
  4: '101 101 111 001 001',
  5: '111 100 110 001 110',
  6: '011 100 111 101 111',
  7: '111 001 010 010 010',
  8: '111 101 111 101 111',
  9: '111 101 111 001 110',
  '-': '000 000 111 000 000',
  _: '000 000 000 000 111',
  '.': '0 0 0 0 1',
  '+': '000 010 111 010 000',
  '?': '110 001 010 000 010',
  '/': '001 001 010 100 100',
  '♥': '01010 11111 11111 01110 00100',
  '#': '101 111 101 111 101',
  ' ': '00 00 00 00 00',
};
const glyph = (ch) => (GLYPHS[ch] ?? GLYPHS['?']).split(' ');

export const textWidth = (text) =>
  [...text.toUpperCase()].reduce((w, ch) => w + glyph(ch)[0].length + 1, -1);

export function drawText(g, text, x, y, color, size = 1) {
  g.fillStyle = color;
  for (const ch of text.toUpperCase()) {
    const rows = glyph(ch);
    rows.forEach((row, dy) =>
      [...row].forEach((bit, dx) => {
        if (bit === '1') g.fillRect(x + dx * size, y + dy * size, size, size);
      }),
    );
    x += (rows[0].length + 1) * size;
  }
}

export function fitText(text, max) {
  if (textWidth(text) <= max) return text;
  while (text && textWidth(`${text}..`) > max) text = text.slice(0, -1);
  return `${text}..`;
}

/** Draws text on the left side of a box. Letters stay upright, so that small ones are readable. */
export function drawTextOnSide(g, text, x, y, color) {
  let left = x;
  for (const ch of text) {
    drawText(g, ch, left, Math.floor(y + (left - x) / 2), color);
    left += textWidth(ch) + 1;
  }
}
