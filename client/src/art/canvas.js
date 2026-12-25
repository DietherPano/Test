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
