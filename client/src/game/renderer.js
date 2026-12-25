import { fillEllipse } from '../art/canvas.js';
import { EMOTE_SPRITES } from '../art/emotes.js';
import { drawText, fitText, textWidth } from '../art/font.js';
import { PEDESTAL, PEDESTAL_EMPTY, PILLAR, PLANT } from '../art/furniture.js';
import { paintRoom } from '../art/room.js';
import { TIERS, tierOf, trophyFor } from '../art/trophies.js';
import { visitorSprites } from '../art/visitor.js';
import { TILE, WALL_ROWS, centerOf, slotTile } from './layout.js';
import { createLighting } from './lighting.js';

const INK = '#2a1b22';
const PAPER = '#fbeecb';
const PROP_SPRITES = { pillar: PILLAR, plant: PLANT };
const WALK_CYCLE = [1, 0, 2, 0];
const PLAQUE_TEXT_WIDTH = 56;

/** Keeps the target in the middle, without showing past the edge of the hall. */
function scrollTo(target, view, world) {
  if (world <= view) return Math.round((world - view) / 2);
  return Math.round(Math.max(0, Math.min(world - view, target - view / 2)));
}

export function createRenderer(canvas, { signal }) {
  const ctx = canvas.getContext('2d');
  const lighting = createLighting();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const camera = { x: 0, y: 0 };
  let room = null;
  let paintedLayout = null;

  function resize() {
    // Not innerWidth: on phones that grows to fit an oversized canvas after rotating.
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    // Fit the hall's width, but on tall phone screens zoom in and scroll sideways instead.
    const fit = Math.min(width / 330, height / 190);
    const tall = Math.min(width / 130, height / 260);
    const scale = Math.max(2, Math.round(Math.max(fit, tall)));
    canvas.width = Math.ceil(width / scale);
    canvas.height = Math.ceil(height / scale);
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.style.height = `${canvas.height * scale}px`;
  }

  function drawLabel(text, x, y, { color, background, border, padding }) {
    const width = textWidth(text);
    const left = x - Math.floor(width / 2);
    ctx.fillStyle = border;
    ctx.fillRect(left - 4, y - padding - 1, width + 8, 7 + padding * 2);
    ctx.fillStyle = background;
    ctx.fillRect(left - 3, y - padding, width + 6, 5 + padding * 2);
    drawText(ctx, text, left, y, color);
  }

  function drawFloorMarkings(slot, project) {
    const tile = slotTile(slot);
    const x = centerOf(tile.x);
    const y = centerOf(tile.y) + 5;
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = TIERS[tierOf(project.likes)].glow;
    fillEllipse(ctx, x, y, 28, 15);
    fillEllipse(ctx, x, y, 20, 10);
    ctx.globalAlpha = 1;
    const name = fitText(project.repo ?? project.owner, PLAQUE_TEXT_WIDTH);
    const style = { color: PAPER, background: INK, border: '#d79b45', padding: 2 };
    drawLabel(name, x, (tile.y + 1) * TILE + 4, style);
  }

  function drawPedestal(slot, project, time) {
    const tile = slotTile(slot);
    const x = centerOf(tile.x);
    const base = (tile.y + 1) * TILE;
    ctx.drawImage(project ? PEDESTAL : PEDESTAL_EMPTY, x - 10, base - 26);
    if (!project) {
      drawText(ctx, '+', x - 1, base - 24, '#d5ded6');
      return;
    }
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(time * 2 + slot) * 1.2);
    ctx.fillStyle = 'rgb(60 40 40 / .35)';
    fillEllipse(ctx, x, base - 22, 5, 2);
    ctx.drawImage(trophyFor(project), x - 7, base - 38 + bob);
    const likes = String(project.likes);
    drawText(ctx, likes, x - Math.floor(textWidth(likes) / 2), base - 12, '#4a3a3c');
  }

  function drawProp(prop, player) {
    const sprite = PROP_SPRITES[prop.type];
    const x = centerOf(prop.x);
    const base = (prop.y + 1) * TILE;
    const top = base - sprite.height;
    const isHidingPlayer =
      player.y < base && player.y > top + 4 && Math.abs(player.x - x) < sprite.width / 2 + 4;
    ctx.globalAlpha = isHidingPlayer ? 0.55 : 1;
    ctx.drawImage(sprite, x - sprite.width / 2, top);
    ctx.globalAlpha = 1;
  }

  function drawPerson(person) {
    const frame = person.isMoving ? WALK_CYCLE[Math.floor(person.walkTime) % 4] : 0;
    ctx.fillStyle = 'rgb(20 10 20 / .4)';
    fillEllipse(ctx, person.x, person.y + 2, 6, 2);
    const sprite = visitorSprites(person.look)[person.direction][frame];
    ctx.drawImage(sprite, Math.round(person.x) - 6, Math.round(person.y) - 13);
  }

  /** Name tags and emotes go over the lighting, so they stay readable in the dark. */
  function drawOverhead(person, name) {
    const x = Math.round(person.x);
    let y = Math.round(person.y) - 22;
    if (name) {
      drawLabel(name, x, y, { color: PAPER, background: INK, border: '#45575c', padding: 1 });
      y -= 4;
    }
    if (!person.emote) return;
    const top = y - 9;
    ctx.fillStyle = INK;
    ctx.fillRect(x - 8, top - 4, 16, 15);
    ctx.fillStyle = PAPER;
    ctx.fillRect(x - 7, top - 3, 14, 13);
    ctx.drawImage(EMOTE_SPRITES[person.emote], x - 5, top);
  }

  /** Draws things in order of where they touch the floor, so you can walk behind them. */
  function drawStanding({ layout, projects, player, others }, time) {
    const things = [...others, player].map((person) => ({
      base: person.y + 3,
      draw: () => drawPerson(person),
    }));
    for (let slot = 0; slot < layout.slots; slot++) {
      const base = (slotTile(slot).y + 1) * TILE;
      things.push({ base, draw: () => drawPedestal(slot, projects.get(slot), time) });
    }
    for (const prop of layout.props) {
      things.push({ base: (prop.y + 1) * TILE, draw: () => drawProp(prop, player) });
    }
    things.sort((a, b) => a.base - b.base).forEach((thing) => thing.draw());
  }

  function drawPrompt(slot, isTaken) {
    const tile = slotTile(slot);
    const style = { color: INK, background: PAPER, border: INK, padding: 3 };
    const y = tile.y * TILE - (isTaken ? 36 : 22);
    drawLabel(isTaken ? 'E  VIEW' : 'E  CLAIM', centerOf(tile.x), y, style);
  }

  addEventListener('resize', resize, { signal });
  resize();

  return {
    /** Converts a position on the canvas to a position in the hall. */
    toWorld: (x, y) => ({ x: x + camera.x, y: y + camera.y }),

    render(scene, time) {
      const { layout, projects, player, others, activeSlot } = scene;
      if (layout !== paintedLayout) {
        const { width, height } = layout;
        room = paintRoom({ width, height, tile: TILE, wall: WALL_ROWS * TILE });
        paintedLayout = layout;
      }
      camera.x = scrollTo(player.x, canvas.width, layout.width);
      camera.y = scrollTo(player.y - 10, canvas.height, layout.height);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#15191f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(-camera.x, -camera.y);
      ctx.drawImage(room, 0, 0);
      projects.forEach((project, slot) => drawFloorMarkings(slot, project));
      drawStanding(scene, time);
      lighting.draw(ctx, camera, scene);
      for (const person of others) drawOverhead(person, person.name ?? 'Guest');
      drawOverhead(player, null);
      if (activeSlot !== null) drawPrompt(activeSlot, projects.has(activeSlot));
    },
  };
}
