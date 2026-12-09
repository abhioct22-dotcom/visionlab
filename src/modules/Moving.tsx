import { useEffect, useMemo, useRef, useState } from 'react';
import { DirectionPad, DIRS, type Dir } from '../components/Optotypes';
import { geo } from '../lib/adaptive';
import { round } from '../lib/color';
import { pick } from '../lib/random';
import { usePalette } from '../lib/palette';
import { StimPanel } from '../components/StimPanel';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 20;
const VISIBLE_MS = 4000;

export function movingParams(level: number) {
  return { size: Math.round(geo(level, MAX, 72, 22)), speed: Math.round(geo(level, MAX, 40, 300)) };
}

/** Draws an E (5x5 grid) on canvas, matching the SVG optotype geometry. */
function drawE(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, dir: Dir, ink: string) {
  const rot = { right: 0, down: 90, left: 180, up: 270 }[dir];
  const u = s / 5;
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.translate(-s / 2, -s / 2);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, u, s);
  ctx.fillRect(0, 0, s, u);
  ctx.fillRect(0, 2 * u, s, u);
  ctx.fillRect(0, 4 * u, s, u);
  ctx.restore();
}

function MovingModule({ level, trialId, disabled, reduceMotion, onAnswer }: ModuleProps) {
  const pal = usePalette();
  const { speed } = movingParams(level);
  const size = Math.min(200, Math.round(movingParams(level).size * pal.limits.sizeScale));
  const ink = pal.ink(100);
  const ref = useRef<HTMLCanvasElement>(null);
  const [hidden, setHidden] = useState(false);
  const width = Math.min(window.innerWidth - 40, 440);
  const height = 260;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const trial = useMemo(() => {
    const angle = Math.random() * Math.PI * 2;
    return { dir: pick(DIRS), vx: Math.cos(angle), vy: Math.sin(angle) };
  }, [trialId]);
  const effectiveSpeed = reduceMotion ? Math.min(speed, 40) : speed;
  const stim = { sizePx: size, contrastPct: 100, spacing: null, detail: `speed ${round(effectiveSpeed, 0)} px/s` };

  useEffect(() => {
    setHidden(false);
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    let x = width / 2 - size / 2;
    let y = height / 2 - size / 2;
    let vx = trial.vx * effectiveSpeed;
    let vy = trial.vy * effectiveSpeed;
    let last = performance.now();
    const start = last;
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      x += vx * dt;
      y += vy * dt;
      if (x < 0) { x = 0; vx = Math.abs(vx); }
      if (x > width - size) { x = width - size; vx = -Math.abs(vx); }
      if (y < 0) { y = 0; vy = Math.abs(vy); }
      if (y > height - size) { y = height - size; vy = -Math.abs(vy); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);
      if (now - start < VISIBLE_MS) {
        drawE(ctx, x, y, size, trial.dir, ink);
        raf = requestAnimationFrame(frame);
      } else {
        setHidden(true);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [trialId, size, effectiveSpeed, width, dpr, trial, ink, pal.bg]);

  return (
    <>
      <StimPanel className="moving">
        <canvas
          ref={ref}
          width={Math.round(width * dpr)}
          height={Math.round(height * dpr)}
          style={{ width, height, display: 'block' }}
          role="img"
          aria-label="Moving E symbol"
        />
        {hidden && <div className="stim-note">Target gone. Answer if you saw it.</div>}
      </StimPanel>
      <DirectionPad
        label="Which way does the moving E face?"
        disabled={disabled}
        onPick={(d) => onAnswer(d === trial.dir, stim)}
        onSkip={() => onAnswer(null, stim)}
      />
    </>
  );
}

export const moving: ModuleDef = {
  id: 'moving',
  name: 'Moving target',
  short: 'Identify an E while it moves.',
  instructions:
    'An E glides around the box for 4 seconds. Follow it and tap the direction it faces. It gets smaller and faster as you succeed. If motion is uncomfortable, turn on "Reduce motion" in Settings or skip this exercise.',
  adapts: 'Symbol size and speed',
  maxLevel: MAX,
  Component: MovingModule,
};
