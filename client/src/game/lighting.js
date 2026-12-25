import { fillEllipse, makeCanvas } from '../art/canvas.js';
import { TILE, centerOf, slotTile } from './layout.js';

const RINGS = [1, 0.75, 0.5];
const WALL_LAMPS = [6, 10.5, 15];

/** Darkens the hall except around the visitor, the wall lamps and each project. */
export function createLighting() {
  const shade = makeCanvas(1, 1);
  const g = shade.getContext('2d');

  function cutLight(x, y, radius) {
    for (const ring of RINGS) {
      fillEllipse(g, x, y, Math.round(radius * ring), Math.round(radius * ring * 0.7));
    }
  }

  return {
    draw(ctx, camera, { player, projects }) {
      const { width, height } = ctx.canvas;
      // Setting the size also clears the canvas and its state.
      shade.width = width;
      shade.height = height;
      g.fillStyle = 'rgb(16 14 40 / .5)';
      g.fillRect(0, 0, width, height);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = 'rgb(0 0 0 / .4)';
      g.translate(-camera.x, -camera.y);

      cutLight(player.x, player.y - 8, 52);
      for (const column of WALL_LAMPS) cutLight(column * TILE, 26, 60);
      for (const slot of projects.keys()) {
        const tile = slotTile(slot);
        cutLight(centerOf(tile.x), centerOf(tile.y), 44);
      }
      ctx.drawImage(shade, camera.x, camera.y);
    },
  };
}
