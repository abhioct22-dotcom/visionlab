import { useMemo } from 'react';
import { HiDpiCanvas } from '../components/HiDpiCanvas';
import { SkipButton } from '../components/Optotypes';
import { StimPanel } from '../components/StimPanel';
import { geo } from '../lib/adaptive';
import { useStim, type Channels } from '../lib/palette';
import { randInt } from '../lib/random';
import type { Eye } from '../lib/types';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 16;
const DOT = 2; // CSS px per random dot
const QUADS = ['Top left', 'Top right', 'Bottom left', 'Bottom right'] as const;

/** Disparity in CSS px for a level, between the clinician's max (easiest) and min (hardest). */
export function disparityPx(level: number, maxPx: number, minPx: number) {
  return Math.max(DOT, Math.round(geo(level, MAX, Math.max(maxPx, minPx), Math.max(DOT, Math.min(maxPx, minPx)))));
}

function makeStereogram(n: number, quad: number, shift: number) {
  const base = Array.from({ length: n * n }, () => (Math.random() < 0.5 ? 1 : 0));
  const shifted = [...base];
  const t = Math.floor(n / 3);
  const qx = quad % 2 === 0 ? Math.floor(n / 4) - Math.floor(t / 2) : Math.floor((3 * n) / 4) - Math.floor(t / 2);
  const qy = quad < 2 ? Math.floor(n / 4) - Math.floor(t / 2) : Math.floor((3 * n) / 4) - Math.floor(t / 2);
  for (let y = qy; y < qy + t; y++) {
    for (let x = qx - shift; x < qx + t; x++) {
      if (x < 0 || x >= n) continue;
      // Copy the target region shifted left; refill the uncovered strip with fresh dots.
      shifted[y * n + x] = x < qx + t - shift ? base[y * n + x + shift] : Math.random() < 0.5 ? 1 : 0;
    }
  }
  return { a: base, b: shifted };
}

function drawRds(ctx: CanvasRenderingContext2D, dpr: number, n: number, images: Record<Eye, number[]>, ch: Channels) {
  const px = DOT * dpr;
  const size = Math.round(n * px);
  const img = ctx.createImageData(size, size);
  const redEye = ch.redLensEye;
  const cyanEye: Eye = redEye === 'right' ? 'left' : 'right';
  const rv = ch.level(redEye);
  const cv = ch.level(cyanEye);
  for (let y = 0; y < size; y++) {
    const cy = Math.min(n - 1, Math.floor(y / px));
    for (let x = 0; x < size; x++) {
      const cx = Math.min(n - 1, Math.floor(x / px));
      const i = (y * size + x) * 4;
      const k = cy * n + cx;
      img.data[i] = images[redEye][k] ? rv : 0;
      img.data[i + 1] = images[cyanEye][k] ? cv : 0;
      img.data[i + 2] = images[cyanEye][k] ? cv : 0;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function StereoModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const { channels, disparity } = useStim();
  const side = Math.min(window.innerWidth - 56, 300);
  const n = Math.floor(side / DOT);
  const d = disparityPx(level, disparity?.maxPx ?? 12, disparity?.minPx ?? 2);
  const shift = Math.max(1, Math.round(d / DOT));
  const trial = useMemo(() => {
    const quad = randInt(4);
    return { quad, ...makeStereogram(n, quad, shift) };
  }, [trialId, n, shift]);
  if (!channels) return <p>Settings missing.</p>;
  const images: Record<Eye, number[]> = channels.trainedEye === 'right' ? { right: trial.b, left: trial.a } : { left: trial.b, right: trial.a };
  const stim = { sizePx: shift * DOT, contrastPct: channels.contrast[channels.trainedEye], spacing: null, detail: `disparity ${shift * DOT} px (uncalibrated)` };
  return (
    <>
      <StimPanel style={{ minHeight: 0 }}>
        <HiDpiCanvas width={n * DOT} height={n * DOT} label="Random-dot pattern" deps={[trialId, channels]} draw={(ctx, dpr) => drawRds(ctx, dpr, n, images, channels)} />
      </StimPanel>
      <div className="pad">
        <p className="pad-label">Where does a square seem to float in front of or behind the dots?</p>
        <div className="quad-grid">
          {QUADS.map((q, i) => (
            <button key={q} className="pad-btn wide" disabled={disabled} onClick={() => onAnswer(i === trial.quad, stim)}>
              {q}
            </button>
          ))}
        </div>
        <SkipButton disabled={disabled} onSkip={() => onAnswer(null, stim)} />
      </div>
    </>
  );
}

export const stereoRds: ModuleDef = {
  id: 'stereoRds',
  name: 'Random-dot depth',
  short: 'Find a hidden square that only appears in depth.',
  instructions:
    'Wear your red-cyan glasses over your usual glasses, both eyes open. The square is invisible to either eye alone and only appears when the two eyes’ images combine. Tap where it floats. The depth difference shrinks as you succeed, within the range your clinician set. This is practice, not a stereoacuity measurement.',
  adapts: 'Depth (disparity)',
  maxLevel: MAX,
  Component: StereoModule,
};
