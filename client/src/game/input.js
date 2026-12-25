const DIRECTIONS = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

function isUseKey(event) {
  // Enter on a focused button must press that button, not the pedestal.
  return event.code === 'KeyE' || (event.code === 'Enter' && event.target === document.body);
}

/** Listens for keys and clicks until `signal` aborts. `onPoint` receives a position in canvas pixels. */
export function createInput(canvas, { isPaused, onWalk, onUse, onPoint, signal }) {
  const held = new Set();

  addEventListener(
    'keydown',
    (event) => {
      if (isPaused() || event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = DIRECTIONS[event.code];
      if (direction) {
        event.preventDefault();
        // Someone still holding a key after a door or a dialog has to press it again.
        if (event.repeat) return;
        held.add(direction);
        onWalk();
      } else if (!event.repeat && isUseKey(event)) {
        event.preventDefault();
        onUse();
      }
    },
    { signal },
  );
  addEventListener('keyup', (event) => held.delete(DIRECTIONS[event.code]), { signal });
  addEventListener('blur', () => held.clear(), { signal });
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      const ratio = canvas.width / canvas.clientWidth;
      onPoint(event.clientX * ratio, event.clientY * ratio);
    },
    { signal },
  );

  return {
    release: () => held.clear(),
    getDirection: () => ({
      dx: held.has('right') - held.has('left'),
      dy: held.has('down') - held.has('up'),
    }),
  };
}
