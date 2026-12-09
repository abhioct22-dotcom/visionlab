import { useEffect, useRef } from 'react';

interface Props {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, dpr: number) => void;
  deps: unknown[];
  label: string;
}

/** Canvas sized in CSS pixels and backed at device-pixel resolution for crisp stimuli. */
export function HiDpiCanvas({ width, height, draw, deps, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    draw(ctx, dpr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, width, height, dpr]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      width={Math.round(width * dpr)}
      height={Math.round(height * dpr)}
      style={{ width, height, display: 'block' }}
    />
  );
}
