import { fillEllipse, makeCanvas } from '../art/canvas.js';
import { TILE, WALL_ROWS, centerOf, slotTile } from './layout.js';
import { toScreen } from './projection.js';

// Several faint rings blend into a soft edge.
const RINGS = [1, 0.86, 0.72, 0.58, 0.44];
const WALL_LAMP_COLUMNS = [5, 10.5, 16];
const LAMP_HEIGHT = 42;
/** How far above the floor the flames of the wall lamps are. */
export const SCONCE_HEIGHT = 52;

/** Darkens the hall except around people, the wall lamps and each project. */
export function createLighting() {
  const shade = makeCanvas(1, 1);
  const g = shade.getContext('2d');

  function cutLight(mapX, mapY, radius, height = 0) {
    const { x, y } = toScreen(mapX, mapY);
    for (const ring of RINGS) {
      fillEllipse(g, x, y - height, Math.round(radius * ring), Math.round(radius * ring * 0.6));
    }
  }

  return {
    draw(ctx, camera, { layout, player, others, projects }) {
      const { width, height } = ctx.canvas;
      // Setting the size also clears the canvas and its state.
      shade.width = width;
      shade.height = height;
      g.fillStyle = 'rgb(22 14 48 / .46)';
      g.fillRect(0, 0, width, height);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = 'rgb(0 0 0 / .27)';
      g.translate(-camera.x, -camera.y);

      cutLight(player.x, player.y, 64, 8);
      for (const person of others) cutLight(person.x, person.y, 40, 8);
      for (const column of WALL_LAMP_COLUMNS) {
        cutLight(column * TILE, WALL_ROWS * TILE, 80, LAMP_HEIGHT);
      }
      for (const sconce of layout.sconces) cutLight(sconce.x, sconce.y, 72, SCONCE_HEIGHT - 12);
      if (layout.showcase) {
        cutLight(centerOf(layout.showcase.x), centerOf(layout.showcase.y), 72, 14);
      }
      for (const { step } of layout.doors) cutLight(step.x, step.y, 56, 20);
      for (const slot of projects.keys()) {
        const tile = slotTile(slot);
        cutLight(centerOf(tile.x), centerOf(tile.y), 56, 12);
      }
      ctx.drawImage(shade, camera.x, camera.y);
    },
  };
}
