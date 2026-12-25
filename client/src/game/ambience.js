import { fillEllipse } from '../art/canvas.js';
import { SCONCE_HEIGHT } from './lighting.js';
import { toScreen } from './projection.js';

// Small things that move by themselves: flames, and dust in the light.

const MOTES = 26;

function drawFlame(ctx, { x, y }, time, index) {
  const flicker = Math.sin(time * 9 + index * 2.1) + Math.sin(time * 14.3 + index);
  const height = 6 + Math.round(flicker);
  const bottom = y - SCONCE_HEIGHT + 4;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgb(255 150 60 / .09)';
  for (const radius of [22, 15, 9]) {
    fillEllipse(ctx, x, bottom - 3, radius + Math.round(flicker), radius);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#f08a3c';
  ctx.fillRect(x - 2, bottom - height + 2, 4, height - 2);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x - 1, bottom - height, 2, height);
  ctx.fillStyle = '#fff6d8';
  ctx.fillRect(x - 1, bottom - 3, 2, 2);
}

/** Dust drifts over the whole view and wraps around, so it needs no memory of its own. */
function drawDust(ctx, camera, time) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = 'rgb(255 236 190 / .35)';
  for (let mote = 0; mote < MOTES; mote++) {
    const x = (mote * 97 + time * (3 + (mote % 4)) + Math.sin(time + mote) * 4) % width;
    const y = (mote * 53 + height - ((time * (2 + (mote % 3))) % height)) % height;
    ctx.fillRect(camera.x + Math.floor(x), camera.y + Math.floor(y), 1, 1);
  }
}

/** Draws over the lighting. `time` is in seconds. */
export function drawAmbience(ctx, camera, layout, time) {
  layout.sconces.forEach((sconce, index) => {
    drawFlame(ctx, toScreen(sconce.x, sconce.y), time, index);
  });
  drawDust(ctx, camera, time);
}
