import { useEffect, useRef } from 'react';
import { getSprite, SpriteKey } from '../game/sprites';

interface SpritePreviewProps {
  sprite: SpriteKey;
  scale?: number;
  flipX?: boolean;
  className?: string;
}

export function SpritePreview({
  sprite,
  scale = 2,
  flipX = false,
  className = '',
}: SpritePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = getSprite(sprite);
    canvas.width = s.w;
    canvas.height = s.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, s.w, s.h);
    ctx.drawImage(flipX ? s.flipped : s.normal, 0, 0);
  }, [sprite, flipX]);

  const s = getSprite(sprite);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: s.w * scale, height: s.h * scale }}
      className={`pixelated inline-block shrink-0 ${className}`}
    />
  );
}
