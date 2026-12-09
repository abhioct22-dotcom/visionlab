import { useMemo } from 'react';
import { SkipButton } from '../components/Optotypes';
import { StimPanel } from '../components/StimPanel';
import { geo } from '../lib/adaptive';
import { useStim } from '../lib/palette';
import { pick, shuffle } from '../lib/random';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 20;
type Part = 'round' | 'flat' | 'point';
const PARTS: Part[] = ['round', 'flat', 'point'];

/** Path for the top (y 0..50) or bottom (y 50..100) half of a 100x100 shape. */
function half(part: Part, top: boolean): string {
  if (top) {
    if (part === 'round') return 'M0,50 A50,50 0 0 1 100,50 Z';
    if (part === 'flat') return 'M0,50 L0,4 L100,4 L100,50 Z';
    return 'M0,50 L50,0 L100,50 Z';
  }
  if (part === 'round') return 'M0,50 A50,50 0 0 0 100,50 Z';
  if (part === 'flat') return 'M0,50 L0,96 L100,96 L100,50 Z';
  return 'M0,50 L50,100 L100,50 Z';
}

const NAMES: Record<Part, string> = { round: 'round', flat: 'flat', point: 'pointed' };

function Shape({ top, bottom, size, topColor, bottomColor, blend = true }: { top: Part; bottom: Part; size: number; topColor: string; bottomColor: string; blend?: boolean }) {
  const st = blend ? { mixBlendMode: 'screen' as const } : undefined;
  return (
    <svg width={size} height={size} viewBox="-2 -2 104 104" style={{ isolation: 'isolate' }} aria-hidden="true">
      <path d={half(top, true)} fill={topColor} style={st} />
      <path d={half(bottom, false)} fill={bottomColor} style={st} />
    </svg>
  );
}

function DichObjectModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const { channels, limits } = useStim();
  const size = Math.round(geo(level, MAX, 160, 28) * limits.sizeScale);
  const trial = useMemo(() => {
    const top = pick(PARTS);
    const bottom = pick(PARTS);
    const topToTrained = Math.random() < 0.5;
    // Distractors share one half with the answer, so neither eye's half alone is enough.
    const sameTop = { top, bottom: pick(PARTS.filter((p) => p !== bottom)) };
    const sameBottom = { top: pick(PARTS.filter((p) => p !== top)), bottom };
    const others = PARTS.flatMap((t) => PARTS.map((b) => ({ top: t, bottom: b }))).filter(
      (o) => !(o.top === top && o.bottom === bottom) && !(o.top === sameTop.top && o.bottom === sameTop.bottom) && !(o.top === sameBottom.top && o.bottom === sameBottom.bottom),
    );
    const options = shuffle([{ top, bottom }, sameTop, sameBottom, pick(others)]);
    return { top, bottom, topToTrained, options };
  }, [trialId]);
  if (!channels) return <p>Dichoptic settings missing.</p>;
  const topEye = trial.topToTrained ? channels.trainedEye : channels.fellowEye;
  const bottomEye = trial.topToTrained ? channels.fellowEye : channels.trainedEye;
  const stim = { sizePx: size, contrastPct: channels.contrast[channels.trainedEye], spacing: null, detail: `top half to ${topEye} eye` };
  return (
    <>
      <StimPanel>
        <Shape top={trial.top} bottom={trial.bottom} size={size} topColor={channels.color(topEye)} bottomColor={channels.color(bottomEye)} />
      </StimPanel>
      <div className="pad">
        <p className="pad-label">Which whole shape is it? (Top half goes to one eye, bottom half to the other.)</p>
        <div className="choice-row four">
          {trial.options.map((o, i) => (
            <button
              key={i}
              className="pad-btn shape-btn"
              disabled={disabled}
              aria-label={`${NAMES[o.top]} top, ${NAMES[o.bottom]} bottom`}
              onClick={() => onAnswer(o.top === trial.top && o.bottom === trial.bottom, stim)}
            >
              <Shape top={o.top} bottom={o.bottom} size={44} topColor="currentColor" bottomColor="currentColor" blend={false} />
            </button>
          ))}
        </div>
        <SkipButton disabled={disabled} onSkip={() => onAnswer(null, stim)} />
      </div>
    </>
  );
}

export const dichObject: ModuleDef = {
  id: 'dichObject',
  name: 'Two-half objects',
  short: 'Put together a shape whose halves go to different eyes.',
  instructions:
    'Wear your red-cyan glasses over your usual glasses, both eyes open. The top half of a shape is shown to one eye and the bottom half to the other. Pick the whole shape. The wrong answers share one half with the right one, so you need to see both halves.',
  adapts: 'Shape size',
  maxLevel: MAX,
  Component: DichObjectModule,
};
