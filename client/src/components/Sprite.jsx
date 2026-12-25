import { useEffect, useRef } from 'react';

/** Shows a pixel-art sprite, scaled up by a whole number. Decorative, so it has no label. */
export function Sprite({ sprite, scale }) {
  const canvasRef = useRef(null);
  const { width, height } = sprite;

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sprite, 0, 0);
  }, [sprite, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className="sprite"
      width={width}
      height={height}
      style={{ width: width * scale, height: height * scale }}
      aria-hidden
    />
  );
}
