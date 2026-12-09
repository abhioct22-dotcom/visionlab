import { useMemo } from 'react';
import { HiDpiCanvas } from '../components/HiDpiCanvas';
import { SkipButton } from '../components/Optotypes';
import { geo } from '../lib/adaptive';
import { drawGrating, MID_GREY_CSS } from '../lib/gabor';
import { round } from '../lib/color';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 20;
const PATCH = 130;
const REF = 0.2;

export function contrastDelta(level: number) {
  return round(geo(level, MAX, 0.6, 0.02) * 100, 1);
}

function ContrastModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const deltaPct = contrastDelta(level);
  const trial = useMemo(() => ({ strongerLeft: Math.random() < 0.5, tilt: Math.random() < 0.5 ? 0 : 90 }), [trialId]);
  const stim = { sizePx: PATCH, contrastPct: deltaPct, spacing: null, detail: `reference ${REF * 100}%, difference ${deltaPct}%` };
  return (
    <>
      <div className="stim-panel" style={{ background: MID_GREY_CSS }}>
        <HiDpiCanvas
          width={PATCH * 2 + 24}
          height={PATCH}
          label="Two striped patches"
          deps={[trialId, deltaPct]}
          draw={(ctx, dpr) => {
            ctx.fillStyle = MID_GREY_CSS;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            const px = Math.round(PATCH * dpr);
            const strong = Math.min(1, REF + deltaPct / 100);
            const left = trial.strongerLeft ? strong : REF;
            const right = trial.strongerLeft ? REF : strong;
            drawGrating(ctx, 0, 0, px, { tiltDeg: trial.tilt, contrast: left, cycles: 5, gaussian: false });
            drawGrating(ctx, Math.round((PATCH + 24) * dpr), 0, px, { tiltDeg: trial.tilt, contrast: right, cycles: 5, gaussian: false });
          }}
        />
      </div>
      <div className="pad">
        <p className="pad-label">Which patch has stronger (darker-and-lighter) stripes?</p>
        <div className="choice-row">
          <button className="pad-btn wide" disabled={disabled} onClick={() => onAnswer(trial.strongerLeft, stim)}>
            ◀ Left
          </button>
          <button className="pad-btn wide" disabled={disabled} onClick={() => onAnswer(!trial.strongerLeft, stim)}>
            Right ▶
          </button>
        </div>
        <SkipButton disabled={disabled} onSkip={() => onAnswer(null, stim)} />
      </div>
    </>
  );
}

export const contrast: ModuleDef = {
  id: 'contrast',
  name: 'Contrast discrimination',
  short: 'Choose the patch with stronger stripes.',
  instructions:
    'Two striped patches appear. Tap the side whose stripes have more contrast. The difference between them shrinks as you succeed. Note: phone screens are not calibrated, so contrast values are nominal.',
  adapts: 'Contrast difference',
  maxLevel: MAX,
  contrastLabel: 'Contrast difference',
  Component: ContrastModule,
};
