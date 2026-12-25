import { useEffect, useRef } from 'react';
import { createGame } from '../game/game.js';
import { createPicturePreview } from '../game/picture-preview.js';

/** Runs the game on a canvas. The game draws itself, so React never re-renders the hall. */
export function HallCanvas({
  onReady,
  onVisitSlot,
  onVisitShowcase,
  onVisitPerson,
  onEnterRoom,
  onSound,
}) {
  const canvasRef = useRef(null);
  const previewRef = useRef(null);

  useEffect(() => {
    const game = createGame(canvasRef.current, {
      onVisitSlot,
      onVisitShowcase,
      onVisitPerson,
      onEnterRoom,
      onSound,
      onNearProject: createPicturePreview(previewRef.current),
    });
    onReady(game);
    return () => {
      onReady(null);
      game.destroy();
    };
  }, [onReady, onVisitSlot, onVisitShowcase, onVisitPerson, onEnterRoom, onSound]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-label="A walkable museum hall. Every project is also listed in the directory."
      />
      <div ref={previewRef} className="picture-preview" aria-hidden>
        <img alt="" />
        <span />
      </div>
    </>
  );
}
