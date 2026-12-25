import { drawSprite } from '../art/canvas.js';
import { FRAMES, FRAME_BORDER, PICTURE, languageCard } from '../art/frames.js';
import { tierOf, trophyFor } from '../art/trophies.js';
import { screenshotAddress } from '../projects.js';

/** Shrinks a picture to fill the frame, cutting off what sticks out. */
function shrink(image) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const scale = Math.max(PICTURE.width / width, PICTURE.height / height);
  return drawSprite(PICTURE.width, PICTURE.height, (_rect, g) => {
    g.imageSmoothingQuality = 'high';
    const x = (PICTURE.width - width * scale) / 2;
    // Pages and apps have their title at the top, so keep that.
    const y = Math.min(0, (PICTURE.height - height * scale) / 4);
    g.drawImage(image, x, y, width * scale, height * scale);
  });
}

/** Draws what stands on a plinth: a project's main picture, framed, and its trophy. */
export function createExhibits() {
  const pictures = new Map(); // small ones, by address. Null until loaded

  function load(address) {
    pictures.set(address, null);
    const image = new Image();
    image.addEventListener('load', () => pictures.set(address, shrink(image)));
    image.src = address;
  }

  function findPicture({ id, screenshotIds }) {
    if (screenshotIds.length === 0) return null;
    const address = screenshotAddress(id, screenshotIds[0]);
    if (!pictures.has(address)) load(address);
    return pictures.get(address);
  }

  /** `x` is its middle and `y` the top of the plinth. Pictures load when first drawn. */
  return function drawExhibit(ctx, project, x, y, bob) {
    const frame = FRAMES[tierOf(project.likes)];
    const left = x - frame.width / 2;
    const top = y - frame.height;
    ctx.drawImage(frame, left, top);
    const picture = findPicture(project) ?? languageCard(project);
    ctx.drawImage(picture, left + FRAME_BORDER, top + FRAME_BORDER);
    ctx.drawImage(trophyFor(project), x + 9, y - 9 + bob);
  };
}
