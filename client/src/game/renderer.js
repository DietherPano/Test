import { propSprite } from '../art/decor.js';
import { drawLabel } from '../art/label.js';
import { ROOM_THEMES } from '../art/room-themes.js';
import { drawAmbience } from './ambience.js';
import { drawCat } from './cat.js';
import { createExhibits } from './exhibits.js';
import { centerOf, slotTile } from './layout.js';
import { createLighting } from './lighting.js';
import { drawOverhead, drawPerson } from './people.js';
import { toScreen } from './projection.js';
import { createRoomPictures } from './room-pictures.js';
import { drawShowcase, drawShowcaseLight } from './showcase.js';
import {
  drawFreeStand,
  drawGlow,
  drawPlaque,
  drawPrompt,
  drawShadow,
  drawStand,
  tileToScreen,
} from './stands.js';

// How far something can be outside the view and still show, such as the top of a pillar.
const EDGE = { side: 60, above: 40, below: 100 };

/** Keeps the target in the middle, without showing far past the edge of the hall. */
function scrollTo(target, view, start, size) {
  if (size <= view) return Math.round(start + (size - view) / 2);
  return Math.round(Math.max(start, Math.min(start + size - view, target - view / 2)));
}

export function createRenderer(canvas, { signal }) {
  const ctx = canvas.getContext('2d');
  const lighting = createLighting();
  const drawExhibit = createExhibits();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const camera = { x: 0, y: 0 };
  let scale = 1; // page pixels per canvas pixel
  const getRoomPicture = createRoomPictures();

  function resize() {
    // Not innerWidth: on phones that grows to fit an oversized canvas after rotating.
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const wide = Math.min(width / 420, height / 250);
    const tall = Math.min(width / 190, height / 300);
    scale = Math.max(2, Math.round(Math.max(wide, tall)));
    canvas.width = Math.ceil(width / scale);
    canvas.height = Math.ceil(height / scale);
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.style.height = `${canvas.height * scale}px`;
  }

  function isInView(tile) {
    const { x, y } = tileToScreen(tile);
    const isBeside = x < camera.x - EDGE.side || x > camera.x + canvas.width + EDGE.side;
    return !isBeside && y > camera.y - EDGE.above && y < camera.y + canvas.height + EDGE.below;
  }

  /** The stands in view, as `{ slot, tile, project }`. A free stand has no project. */
  const findStands = ({ layout, projects }) =>
    Array.from({ length: layout.slots }, (_, slot) => ({
      slot,
      tile: slotTile(slot),
      project: projects.get(slot),
    })).filter(({ tile }) => isInView(tile));

  function drawDoorName({ to, step }) {
    const { x, y } = toScreen(step.x, step.y);
    const style = { color: '#ffd98a', background: '#2a1b22', border: '#d79b45', padding: 2 };
    drawLabel(ctx, ROOM_THEMES[to].door, x, y - 56, style);
  }

  function drawProp(prop, player, roomId) {
    const sprite = propSprite(prop.type, roomId);
    const { x, y } = tileToScreen(prop);
    const top = y + 7 - sprite.height;
    const feet = toScreen(player.x, player.y);
    const isHidingPlayer =
      feet.y < y && feet.y > top + 4 && Math.abs(feet.x - x) < sprite.width / 2 + 4;
    ctx.globalAlpha = isHidingPlayer ? 0.5 : 1;
    ctx.drawImage(sprite, x - Math.floor(sprite.width / 2), top);
    ctx.globalAlpha = 1;
  }

  /** Draws things from far to near, so you can walk behind them. */
  function drawStanding(scene, stands, props, time) {
    const { id: roomId, layout, projectOfTheWeek, player, others, cat } = scene;
    const things = [...others, player].map((person) => ({
      depth: person.x + person.y,
      draw: () => drawPerson(ctx, person),
    }));
    if (cat) things.push({ depth: cat.x + cat.y, draw: () => drawCat(ctx, cat) });
    const depthOf = (tile) => centerOf(tile.x) + centerOf(tile.y);
    const bobAt = (offset) => Math.round(Math.sin(time * 2 + offset) * 1.2);
    for (const { slot, tile, project } of stands) {
      const draw = project
        ? () => drawStand(ctx, tile, project, bobAt(slot), drawExhibit)
        : () => drawFreeStand(ctx, tile);
      things.push({ depth: depthOf(tile), draw });
    }
    if (layout.showcase) {
      const draw = () => drawShowcase(ctx, projectOfTheWeek, bobAt(0), drawExhibit);
      things.push({ depth: depthOf(layout.showcase), draw });
    }
    for (const prop of props) {
      things.push({ depth: depthOf(prop), draw: () => drawProp(prop, player, roomId) });
    }
    things.sort((a, b) => a.depth - b.depth).forEach((thing) => thing.draw());
  }

  /** Everything on the floor, with its shadows and signs. */
  function drawThings(scene, time) {
    const { showcase } = scene.layout;
    const stands = findStands(scene);
    const taken = stands.filter(({ project }) => project);
    const props = scene.layout.props.filter(isInView);
    for (const tile of [...stands.map((stand) => stand.tile), ...props]) drawShadow(ctx, tile);
    if (showcase) drawShadow(ctx, showcase);
    for (const { tile, project } of taken) drawGlow(ctx, tile, project);
    drawStanding(scene, stands, props, time);
    for (const { tile, project } of taken) {
      const { x, y } = tileToScreen(tile);
      drawPlaque(ctx, x, y + 13, project);
    }
  }

  function drawPrompts({ layout, projects, activeSlot, isAtShowcase }) {
    if (isAtShowcase) drawPrompt(ctx, layout.showcase, 'VIEW', touch.matches);
    if (activeSlot === null) return;
    const action = projects.has(activeSlot) ? 'VIEW' : 'CLAIM';
    drawPrompt(ctx, slotTile(activeSlot), action, touch.matches);
  }

  addEventListener('resize', resize, { signal });
  resize();

  return {
    /** Converts a position on the canvas to a position in the whole picture. */
    toScene: (x, y) => ({ x: x + camera.x, y: y + camera.y }),

    /** The box around a stand and the prompt above it, in page pixels. */
    standToPage(tile) {
      const { x, y } = tileToScreen(tile);
      const left = (x - 22 - camera.x) * scale;
      return { left, right: left + 44 * scale, top: (y - 63 - camera.y) * scale };
    },
    toPageX: (position) => (toScreen(position.x, position.y).x - camera.x) * scale,

    render(scene, now) {
      const time = reducedMotion.matches ? 0 : now;
      const { layout, player, others, hearts } = scene;
      const room = getRoomPicture(scene);
      const target = toScreen(player.x, player.y);
      camera.x = scrollTo(target.x, canvas.width, room.x, room.canvas.width);
      camera.y = scrollTo(target.y - 16, canvas.height, room.y, room.canvas.height);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#15191f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(-camera.x, -camera.y);
      ctx.drawImage(room.canvas, room.x, room.y);
      drawThings(scene, time);
      lighting.draw(ctx, camera, scene);
      drawAmbience(ctx, camera, layout, time);
      if (layout.showcase) drawShowcaseLight(ctx, scene.projectOfTheWeek, time);
      layout.doors.forEach(drawDoorName);
      for (const person of others) drawOverhead(ctx, person, person.name ?? 'Guest');
      drawOverhead(ctx, player, null);
      hearts.draw(ctx);
      drawPrompts(scene);
    },
  };
}
