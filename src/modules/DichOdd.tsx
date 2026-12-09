import { useMemo } from 'react';
import { DirectionPad, DIRS, type Dir } from '../components/Optotypes';
import { StimPanel } from '../components/StimPanel';
import { geo } from '../lib/adaptive';
import { round } from '../lib/color';
import { useStim } from '../lib/palette';
import { pick, randInt, shuffle } from '../lib/random';
import type { Eye } from '../lib/types';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 20;
const ROT: Record<Dir, number> = { right: 0, down: 90, left: 180, up: 270 };

function DichOddModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const { channels, limits } = useStim();
  const size = Math.round(geo(level, MAX, 56, 16) * limits.sizeScale);
  const spacing = round(geo(level, MAX, 1.2, 0.3), 2);
  const grid = level < 7 ? 3 : level < 14 ? 4 : 5;
  const trial = useMemo(() => {
    const n = grid * grid;
    // Half the symbols go to each eye, so the task needs information from both eyes.
    const eyes: Eye[] = shuffle(Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 'right' : 'left') as Eye));
    const common = pick(DIRS);
    const odd = pick(DIRS.filter((d) => d !== common));
    const oddIndex = randInt(n);
    return { eyes, common, odd, oddIndex };
  }, [trialId, grid]);
  if (!channels) return <p>Dichoptic settings missing.</p>;
  const oddEye = trial.eyes[trial.oddIndex];
  const stim = { sizePx: size, contrastPct: channels.contrast[oddEye], spacing, detail: `odd symbol seen by ${oddEye} eye` };
  const gap = Math.round(size * spacing);
  const total = grid * size + (grid - 1) * gap;
  return (
    <>
      <StimPanel>
        <svg width={total} height={total} viewBox={`0 0 ${total} ${total}`} role="img" aria-label="Grid of E symbols split between the eyes" style={{ isolation: 'isolate' }}>
          {trial.eyes.map((eye, i) => {
            const x = (i % grid) * (size + gap);
            const y = Math.floor(i / grid) * (size + gap);
            const dir = i === trial.oddIndex ? trial.odd : trial.common;
            const u = size / 5;
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${ROT[dir]} ${size / 2} ${size / 2})`} fill={channels.color(eye)} style={{ mixBlendMode: 'screen' }}>
                <rect x={0} y={0} width={u} height={size} />
                <rect x={0} y={0} width={size} height={u} />
                <rect x={0} y={2 * u} width={size} height={u} />
                <rect x={0} y={4 * u} width={size} height={u} />
              </g>
            );
          })}
        </svg>
      </StimPanel>
      <DirectionPad
        label="One E faces a different way. Which way does the odd one face?"
        disabled={disabled}
        onPick={(d) => onAnswer(d === trial.odd, stim)}
        onSkip={() => onAnswer(null, stim)}
      />
    </>
  );
}

export const dichOdd: ModuleDef = {
  id: 'dichOdd',
  name: 'Split-view odd symbol',
  short: 'Find the odd E when half the Es go to each eye.',
  instructions:
    'Wear your red-cyan glasses over your usual glasses, both eyes open. Half of the Es are visible only to your right eye and half only to your left eye. Find the one E facing a different way. It can be in either eye’s half, so you need both eyes.',
  adapts: 'Symbol size, spacing and grid size',
  maxLevel: MAX,
  Component: DichOddModule,
};
