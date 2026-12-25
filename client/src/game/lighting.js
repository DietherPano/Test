import { drawSprite, fillEllipse, makeCanvas } from '../art/canvas.js';
import { TILE, WALL_ROWS, centerOf, slotTile } from './layout.js';
import { toScreen } from './projection.js';

// Several faint rings blend into a soft edge.
const RINGS = [1, 0.86, 0.72, 0.58, 0.44];
const WALL_LAMP_COLUMNS = [5, 10.5, 16];
const LAMP_HEIGHT = 42;
/** How far above the floor the flames of the wall lamps are. */
export const SCONCE_HEIGHT = 52;

const lights = new Map();

/** A soft round light, painted once for each size. */
function lightOf(radius) {
  if (!lights.has(radius)) {
    const sprite = drawSprite(2 * radius, 2 * Math.ceil(radius * 0.6), (_rect, g) => {
      g.fillStyle = 'rgb(0 0 0 / .27)';
      for (const ring of RINGS) {
        const height = Math.round(radius * ring * 0.6);
        fillEllipse(g, radius, g.canvas.height / 2, Math.round(radius * ring), height);
      }
    });
    lights.set(radius, sprite);
  }
  return lights.get(radius);
}

/** Darkens the hall except around people, the wall lamps and each project. */
export function createLighting() {
  const shade = makeCanvas(1, 1);
  const g = shade.getContext('2d');

  function cutLight(camera, mapX, mapY, radius, height = 0) {
    const light = lightOf(radius);
    const { x, y } = toScreen(mapX, mapY);
    const left = Math.round(x) - radius - camera.x;
    const top = Math.round(y - height) - light.height / 2 - camera.y;
    const isAway = left > shade.width || top > shade.height;
    if (!isAway && left > -light.width && top > -light.height) g.drawImage(light, left, top);
  }

  return {
    draw(ctx, camera, { layout, player, others, projects, daylight }) {
      const { width, height } = ctx.canvas;
      // Setting the size also clears the canvas and its state.
      shade.width = width;
      shade.height = height;
      g.fillStyle = daylight.shade;
      g.fillRect(0, 0, width, height);
      g.globalCompositeOperation = 'destination-out';

      cutLight(camera, player.x, player.y, 64, 8);
      for (const person of others) cutLight(camera, person.x, person.y, 40, 8);
      for (const column of WALL_LAMP_COLUMNS) {
        cutLight(camera, column * TILE, WALL_ROWS * TILE, 80, LAMP_HEIGHT);
      }
      for (const sconce of layout.sconces)
        cutLight(camera, sconce.x, sconce.y, 72, SCONCE_HEIGHT - 12);
      if (layout.showcase) {
        cutLight(camera, centerOf(layout.showcase.x), centerOf(layout.showcase.y), 72, 14);
      }
      for (const { step } of layout.doors) cutLight(camera, step.x, step.y, 56, 20);
      for (const slot of projects.keys()) {
        const tile = slotTile(slot);
        cutLight(camera, centerOf(tile.x), centerOf(tile.y), 56, 12);
      }
      ctx.drawImage(shade, camera.x, camera.y);
    },
  };
}
