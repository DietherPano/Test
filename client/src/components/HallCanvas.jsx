import { useEffect, useRef } from 'react';
import { createGame } from '../game/game.js';

/** Runs the game on a canvas. The game draws itself, so React never re-renders the hall. */
export function HallCanvas({ onReady, onVisitSlot, onVisitPerson, onEnterRoom }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const game = createGame(canvasRef.current, { onVisitSlot, onVisitPerson, onEnterRoom });
    onReady(game);
    return () => {
      onReady(null);
      game.destroy();
    };
  }, [onReady, onVisitSlot, onVisitPerson, onEnterRoom]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="A walkable museum hall. Every project is also listed in the directory."
    />
  );
}
