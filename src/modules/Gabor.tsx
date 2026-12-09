import { useMemo } from 'react';
import { HiDpiCanvas } from '../components/HiDpiCanvas';
import { SkipButton } from '../components/Optotypes';
import { geo } from '../lib/adaptive';
import { drawGrating, MID_GREY_CSS } from '../lib/gabor';
import { round } from '../lib/color';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 20;
const PATCH = 220;
const CONTRAST = 0.8;

export function gaborTilt(level: number) {
  return round(geo(level, MAX, 20, 1.5), 1);
}

function GaborModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const tilt = gaborTilt(level);
  const sign = useMemo(() => (Math.random() < 0.5 ? -1 : 1), [trialId]);
  const stim = { sizePx: PATCH, contrastPct: CONTRAST * 100, spacing: null, detail: `tilt ${tilt}°` };
  return (
    <>
      <div className="stim-panel" style={{ background: MID_GREY_CSS }}>
        <HiDpiCanvas
          width={PATCH}
          height={PATCH}
          label="Striped Gabor patch"
          deps={[trialId, tilt, sign]}
          draw={(ctx, dpr) => {
            ctx.fillStyle = MID_GREY_CSS;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            drawGrating(ctx, 0, 0, Math.round(PATCH * dpr), { tiltDeg: sign * tilt, contrast: CONTRAST, cycles: 7, gaussian: true });
          }}
        />
      </div>
      <div className="pad">
        <p className="pad-label">Are the stripes tilted left or right of vertical?</p>
        <div className="choice-row">
          <button className="pad-btn wide" disabled={disabled} onClick={() => onAnswer(sign < 0, stim)}>
            ⟍ Left
          </button>
          <button className="pad-btn wide" disabled={disabled} onClick={() => onAnswer(sign > 0, stim)}>
            Right ⟋
          </button>
        </div>
        <SkipButton disabled={disabled} onSkip={() => onAnswer(null, stim)} />
      </div>
    </>
  );
}

export const gabor: ModuleDef = {
  id: 'gabor',
  name: 'Gabor orientation',
  short: 'Judge which way soft stripes are tilted.',
  instructions:
    'A soft-edged striped patch appears. Decide whether the stripes lean to the left (top tilted left) or to the right of straight up. The tilt gets smaller as you succeed.',
  adapts: 'Tilt angle',
  maxLevel: MAX,
  Component: GaborModule,
};
