import { fromRows } from '../art/canvas.js';
import { toScreen } from './projection.js';

const HEART = fromRows(['.h.h.', 'hwhhh', 'hhhhh', '.hhh.', '..h..'], {
  h: '#ef7d78',
  w: '#ffe0d8',
});
const LIFE_SECONDS = 1.6;
const RISE = 34;

/** Hearts that float up when something is liked. */
export function createHearts() {
  let hearts = [];

  return {
    /** Lets `count` hearts go from `height` above a position on the map. */
    burst(position, height, count) {
      const { x, y: foot } = toScreen(position.x, position.y);
      const y = foot - height;
      for (let i = 0; i < count; i++) {
        hearts.push({
          x: x + (Math.random() - 0.5) * 22,
          y,
          age: -i * 0.12,
          sway: Math.random() * 6,
        });
      }
    },
    update(seconds) {
      for (const heart of hearts) heart.age += seconds;
      hearts = hearts.filter((heart) => heart.age < LIFE_SECONDS);
    },
    draw(ctx) {
      for (const { x, y, age, sway } of hearts) {
        if (age < 0) continue;
        const share = age / LIFE_SECONDS;
        ctx.globalAlpha = 1 - share ** 3;
        const drift = Math.sin(age * 5 + sway) * 3;
        ctx.drawImage(HEART, Math.round(x + drift) - 2, Math.round(y - RISE * share));
      }
      ctx.globalAlpha = 1;
    },
  };
}
