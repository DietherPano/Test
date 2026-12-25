// All art is drawn in code at 1x, then the canvas is scaled up by a whole number.

export function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/** Turns rows of characters into a sprite, one pixel per character. Unknown characters are clear. */
export function fromRows(rows, palette) {
  const canvas = makeCanvas(rows[0].length, rows.length);
  const g = canvas.getContext('2d');
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!palette[ch]) return;
      g.fillStyle = palette[ch];
      g.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
}

export function flip(source) {
  const canvas = makeCanvas(source.width, source.height);
  const g = canvas.getContext('2d');
  g.scale(-1, 1);
  g.drawImage(source, -source.width, 0);
  return canvas;
}

/** Builds a sprite with a callback that receives fillRect(color, x, y, width, height). */
export function drawSprite(w, h, paint) {
  const canvas = makeCanvas(w, h);
  const g = canvas.getContext('2d');
  paint((color, x, y, rw, rh) => {
    g.fillStyle = color;
    g.fillRect(x, y, rw, rh);
  }, g);
  return canvas;
}

/** Fills an ellipse in whole pixel rows, so its edge stays blocky. */
export function fillEllipse(g, x, y, radiusX, radiusY) {
  for (let row = -radiusY; row < radiusY; row++) {
    const half = Math.round(radiusX * Math.sqrt(1 - ((row + 0.5) / radiusY) ** 2));
    g.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1);
  }
}

/**
 * Draws a flat picture onto a wall or the side of a box. A slope of 0.5 steps down one pixel for
 * every two to the right, and -0.5 steps up.
 */
export function drawSlanted(g, sprite, x, y, slope) {
  for (let column = 0; column < sprite.width; column++) {
    const top = Math.floor(y + column * slope);
    g.drawImage(sprite, column, 0, 1, sprite.height, x + column, top, 1, sprite.height);
  }
}

/**
 * Draws a box seen from its corner. `bottom` is the y of its nearest corner, and `radius` is half
 * its width.
 */
export function drawBox(g, { x, bottom, radius, height, top, left, right }) {
  for (let column = -radius; column < radius; column++) {
    // How far this column's edge sits above the nearest corner.
    const rise = Math.floor(Math.abs(column + 0.5) / 2);
    const depth = radius - 2 * rise - 1;
    g.fillStyle = column < 0 ? left : right;
    g.fillRect(x + column, bottom - rise - height, 1, height);
    g.fillStyle = top;
    g.fillRect(x + column, bottom - rise - height - depth, 1, depth);
  }
}
