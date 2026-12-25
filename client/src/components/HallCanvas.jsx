import { useEffect, useRef } from 'react';
import { createGame } from '../game/game.js';

/** Runs the game on a canvas. The game draws itself, so React never re-renders the hall. */
export function HallCanvas({ onReady, onVisitSlot, onVisitShowcase, onVisitPerson, onEnterRoom }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const game = createGame(canvasRef.current, {
      onVisitSlot,
      onVisitShowcase,
      onVisitPerson,
      onEnterRoom,
    });
    onReady(game);
    return () => {
      onReady(null);
      game.destroy();
    };
  }, [onReady, onVisitSlot, onVisitShowcase, onVisitPerson, onEnterRoom]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="A walkable museum hall. Every project is also listed in the directory."
    />
  );
}
