import { drawText, textWidth } from './font.js';

/**
 * Draws text on a small bordered sign, with `x` in its middle and `y` at the top of the letters. Returns where
 * they start.
 */
export function drawLabel(g, text, x, y, { color, background, border, padding }) {
  const width = textWidth(text);
  const left = x - Math.floor(width / 2);
  g.fillStyle = border;
  g.fillRect(left - 4, y - padding - 1, width + 8, 7 + padding * 2);
  g.fillStyle = background;
  g.fillRect(left - 3, y - padding, width + 6, 5 + padding * 2);
  drawText(g, text, left, y, color);
  return left;
}
