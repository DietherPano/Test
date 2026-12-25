import {
  MAX_SCREENSHOTS,
  MAX_SCREENSHOT_BYTES,
  MAX_SCREENSHOT_SIDE,
  SCREENSHOT_TYPE,
} from '../../shared/screenshots.js';

// Tried in order until the file is small enough.
const QUALITIES = [0.85, 0.65, 0.4];

const encode = (canvas, quality) =>
  new Promise((resolve) => {
    canvas.toBlob(resolve, SCREENSHOT_TYPE, quality);
  });

async function openPicture(file) {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error('That file is not a picture this browser can open. Try a PNG or JPEG.');
  }
}

/**
 * Turns any picture into a JPEG within the limits. Drawing it again also leaves behind hidden
 * details, such as where a photo was taken.
 */
async function prepareScreenshot(file) {
  const picture = await openPicture(file);
  const scale = Math.min(1, MAX_SCREENSHOT_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const g = canvas.getContext('2d');
  // JPEG has no transparency, and would show it as black.
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();

  for (const quality of QUALITIES) {
    const image = await encode(canvas, quality);
    if (image && image.size <= MAX_SCREENSHOT_BYTES) return image;
  }
  throw new Error('That picture is too large. Try a smaller one.');
}

/** Prepares several pictures, one at a time to spare the memory of phones. */
export async function prepareScreenshots(files, freeCount) {
  if (files.length > freeCount) {
    throw new Error(`A project can have up to ${MAX_SCREENSHOTS} pictures. Choose fewer.`);
  }
  const images = [];
  for (const file of files) images.push(await prepareScreenshot(file));
  return images;
}
