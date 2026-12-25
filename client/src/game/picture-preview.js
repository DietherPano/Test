import { screenshotAddress } from '../projects.js';

// Shows a project's first picture beside its stand. It is an ordinary image over the canvas,
// because the canvas has too few pixels to show a picture clearly.

const MARGIN = 8;
// On phones the buttons at the top take the whole width.
const PHONE = { maxWidth: 640, top: 112 };

const clamp = (value, size, limit, start = MARGIN) =>
  Math.max(start, Math.min(limit - size - MARGIN, value));

/**
 * Where to put the card: above the stand or, if there is no room, on the side away from the
 * visitor. Everything is in page pixels, and `stand` is a box. `view.top` is
 * where free space starts.
 */
export function placeCard({ stand, visitorX, card, view }) {
  const middle = (stand.left + stand.right) / 2;
  const top = stand.top - card.height;
  if (top >= (view.top ?? MARGIN)) {
    return { left: clamp(middle - card.width / 2, card.width, view.width), top };
  }
  const left = visitorX > middle ? stand.left - card.width : stand.right;
  return {
    left: clamp(left, card.width, view.width),
    top: clamp(stand.top, card.height, view.height, view.top),
  };
}

/** `card` is an element that holds an image and a caption. */
export function createPicturePreview(card) {
  const [image, caption] = card.children;
  let address = null;

  function setProject({ id, screenshotIds }) {
    const next = screenshotAddress(id, screenshotIds[0]);
    if (next !== address) {
      address = next;
      image.src = next;
    }
    caption.textContent = screenshotIds.length > 1 ? `1 of ${screenshotIds.length}` : '';
  }

  /** Call on every frame, with `{ project, stand, visitorX }`, or null when not at a stand. */
  return function update(target) {
    const hasPicture = Boolean(target?.project.screenshotIds.length);
    if (hasPicture) setProject(target.project);
    const isShown = hasPicture && image.complete && image.naturalWidth > 0;
    card.classList.toggle('is-shown', isShown);
    if (!isShown) return;
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const { left, top } = placeCard({
      ...target,
      card: { width: card.offsetWidth, height: card.offsetHeight },
      view: { width, height, top: width <= PHONE.maxWidth ? PHONE.top : MARGIN },
    });
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  };
}
