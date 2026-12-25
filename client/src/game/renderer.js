import { fillEllipse } from '../art/canvas.js';
import { EMOTE_SPRITES } from '../art/emotes.js';
import { drawText, drawTextOnSide, fitText, textWidth } from '../art/font.js';
import {
  PEDESTAL,
  PEDESTAL_EMPTY,
  PEDESTAL_FACE,
  PEDESTAL_HEIGHT,
  PILLAR,
  PLANT,
} from '../art/furniture.js';
import { drawLabel } from '../art/label.js';
import { ROOM_THEMES } from '../art/room-themes.js';
import { paintRoom } from '../art/room.js';
import { TIERS, tierOf, trophyFor } from '../art/trophies.js';
import { visitorSprites } from '../art/visitor.js';
import { FLOOR, TILE, centerOf, slotTile } from './layout.js';
import { createLighting } from './lighting.js';
import { toScreen } from './projection.js';
import { drawShowcase, drawShowcaseLight, drawShowcasePrompt } from './showcase.js';

const INK = '#2a1b22';
const PAPER = '#fbeecb';
const PROP_SPRITES = { pillar: PILLAR, plant: PLANT };
const WALK_CYCLE = [1, 0, 2, 0];
const PLAQUE_TEXT_WIDTH = 56;

/** Where the middle of a tile is on screen. */
const tileToScreen = (tile) => toScreen(centerOf(tile.x), centerOf(tile.y));

/** Keeps the target in the middle, without showing far past the edge of the hall. */
function scrollTo(target, view, start, size) {
  if (size <= view) return Math.round(start + (size - view) / 2);
  return Math.round(Math.max(start, Math.min(start + size - view, target - view / 2)));
}

export function createRenderer(canvas, { signal }) {
  const ctx = canvas.getContext('2d');
  const lighting = createLighting();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const camera = { x: 0, y: 0 };
  const pictures = new WeakMap(); // { canvas, x, y } of the empty room, by layout

  function resize() {
    // Not innerWidth: on phones that grows to fit an oversized canvas after rotating.
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const wide = Math.min(width / 420, height / 250);
    const tall = Math.min(width / 190, height / 300);
    const scale = Math.max(2, Math.round(Math.max(wide, tall)));
    canvas.width = Math.ceil(width / scale);
    canvas.height = Math.ceil(height / scale);
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.style.height = `${canvas.height * scale}px`;
  }

  function paintLayout(layout, roomId) {
    const doors = layout.doors.map(({ to, wall, tile }) => ({
      to,
      wall,
      offset: tile * TILE - (wall === 'back' ? FLOOR.x : FLOOR.y),
    }));
    const painted = paintRoom({
      width: layout.width - 2 * FLOOR.x,
      length: layout.height - FLOOR.x - FLOOR.y,
      doors,
      theme: ROOM_THEMES[roomId],
    });
    const corner = toScreen(FLOOR.x, FLOOR.y);
    return {
      canvas: painted.canvas,
      x: corner.x - painted.corner.x,
      y: corner.y - painted.corner.y,
    };
  }

  function drawDoorName({ to, step }) {
    const { x, y } = toScreen(step.x, step.y);
    const style = { color: '#ffd98a', background: INK, border: '#d79b45', padding: 2 };
    drawLabel(ctx, ROOM_THEMES[to].door, x, y - 56, style);
  }

  function drawGlow(slot, project) {
    const { x, y } = tileToScreen(slotTile(slot));
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = TIERS[tierOf(project.likes)].glow;
    fillEllipse(ctx, x, y, 38, 19);
    fillEllipse(ctx, x, y, 28, 14);
    ctx.globalAlpha = 1;
  }

  function drawPlaque(slot, project) {
    const { x, y } = tileToScreen(slotTile(slot));
    const name = fitText(project.repo ?? project.owner, PLAQUE_TEXT_WIDTH);
    drawLabel(ctx, name, x, y + 13, {
      color: PAPER,
      background: INK,
      border: '#d79b45',
      padding: 2,
    });
  }

  function drawPedestal(slot, project, time) {
    const { x, y } = tileToScreen(slotTile(slot));
    const sprite = project ? PEDESTAL : PEDESTAL_EMPTY;
    const left = x - 16;
    const top = y + 8 - sprite.height;
    ctx.drawImage(sprite, left, top);
    if (!project) {
      drawText(ctx, '+', x - 1, y - PEDESTAL_HEIGHT - 2, '#d5ded6');
      return;
    }
    const bob = Math.round(Math.sin(time * 2 + slot) * 1.2);
    ctx.fillStyle = 'rgb(60 40 40 / .35)';
    fillEllipse(ctx, x, y - PEDESTAL_HEIGHT, 6, 3);
    ctx.drawImage(trophyFor(project), x - 7, y - PEDESTAL_HEIGHT - 14 + bob);

    const likes = String(project.likes);
    const inset = Math.floor((PEDESTAL_FACE.width - textWidth(likes)) / 2);
    const faceX = left + PEDESTAL_FACE.x + inset;
    drawTextOnSide(ctx, likes, faceX, top + PEDESTAL_FACE.y + inset / 2, '#4a3a3c');
  }

  function drawProp(prop, player) {
    const sprite = PROP_SPRITES[prop.type];
    const { x, y } = tileToScreen(prop);
    const top = y + 7 - sprite.height;
    const feet = toScreen(player.x, player.y);
    const isHidingPlayer =
      feet.y < y && feet.y > top + 4 && Math.abs(feet.x - x) < sprite.width / 2 + 4;
    ctx.globalAlpha = isHidingPlayer ? 0.5 : 1;
    ctx.drawImage(sprite, x - Math.floor(sprite.width / 2), top);
    ctx.globalAlpha = 1;
  }

  function drawPerson(person) {
    const { x, y } = toScreen(person.x, person.y);
    const frame = person.isMoving ? WALK_CYCLE[Math.floor(person.walkTime) % 4] : 0;
    ctx.fillStyle = 'rgb(20 10 20 / .4)';
    fillEllipse(ctx, x, y, 7, 3);
    const sprite = visitorSprites(person.look)[person.direction][frame];
    ctx.drawImage(sprite, Math.round(x) - 6, Math.round(y) - 15);
  }

  /** Name tags and emotes go over the lighting, so they stay readable in the dark. */
  function drawOverhead(person, name) {
    const feet = toScreen(person.x, person.y);
    const x = Math.round(feet.x);
    let y = Math.round(feet.y) - 24;
    if (name) {
      drawLabel(ctx, name, x, y, { color: PAPER, background: INK, border: '#45575c', padding: 1 });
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

  /** Draws things from far to near, so you can walk behind them. */
  function drawStanding({ layout, projects, projectOfTheWeek, player, others }, time) {
    const things = [...others, player].map((person) => ({
      depth: person.x + person.y,
      draw: () => drawPerson(person),
    }));
    const depthOf = (tile) => centerOf(tile.x) + centerOf(tile.y);
    for (let slot = 0; slot < layout.slots; slot++) {
      const draw = () => drawPedestal(slot, projects.get(slot), time);
      things.push({ depth: depthOf(slotTile(slot)), draw });
    }
    if (layout.showcase) {
      const draw = () => drawShowcase(ctx, projectOfTheWeek, time);
      things.push({ depth: depthOf(layout.showcase), draw });
    }
    for (const prop of layout.props) {
      things.push({ depth: depthOf(prop), draw: () => drawProp(prop, player) });
    }
    things.sort((a, b) => a.depth - b.depth).forEach((thing) => thing.draw());
  }

  function drawPrompt(slot, isTaken) {
    const { x, y } = tileToScreen(slotTile(slot));
    const style = { color: INK, background: PAPER, border: INK, padding: 3 };
    drawLabel(ctx, isTaken ? 'E  VIEW' : 'E  CLAIM', x, y - (isTaken ? 56 : 48), style);
  }

  addEventListener('resize', resize, { signal });
  resize();

  return {
    /** Converts a position on the canvas to a position in the whole picture. */
    toScene: (x, y) => ({ x: x + camera.x, y: y + camera.y }),

    render(scene, now) {
      const time = reducedMotion.matches ? 0 : now;
      const { id: roomId, layout, projects, player, others, activeSlot } = scene;
      if (!pictures.has(layout)) pictures.set(layout, paintLayout(layout, roomId));
      const room = pictures.get(layout);
      const target = toScreen(player.x, player.y);
      camera.x = scrollTo(target.x, canvas.width, room.x, room.canvas.width);
      camera.y = scrollTo(target.y - 16, canvas.height, room.y, room.canvas.height);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#15191f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(-camera.x, -camera.y);
      ctx.drawImage(room.canvas, room.x, room.y);
      projects.forEach((project, slot) => drawGlow(slot, project));
      drawStanding(scene, time);
      projects.forEach((project, slot) => drawPlaque(slot, project));
      lighting.draw(ctx, camera, scene);
      if (layout.showcase) drawShowcaseLight(ctx, scene.projectOfTheWeek, time);
      layout.doors.forEach(drawDoorName);
      for (const person of others) drawOverhead(person, person.name ?? 'Guest');
      drawOverhead(player, null);
      if (scene.isAtShowcase) drawShowcasePrompt(ctx);
      if (activeSlot !== null) drawPrompt(activeSlot, projects.has(activeSlot));
    },
  };
}
