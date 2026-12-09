import { useMemo } from 'react';
import { TumblingE, DirectionPad, DIRS, type Dir } from '../components/Optotypes';
import { geo } from '../lib/adaptive';
import { pick } from '../lib/random';
import { usePalette } from '../lib/palette';
import { StimPanel } from '../components/StimPanel';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 24;
export function eSize(level: number) {
  return Math.round(geo(level, MAX, 140, 10));
}

function TumblingEModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const dir = useMemo<Dir>(() => pick(DIRS), [trialId]);
  const pal = usePalette();
  const size = Math.round(eSize(level) * pal.limits.sizeScale);
  const stim = { sizePx: size, contrastPct: 100, spacing: null };
  return (
    <>
      <StimPanel>
        <TumblingE dir={dir} size={size} color={pal.ink(100)} />
      </StimPanel>
      <DirectionPad
        label="Which way do the bars of the E point?"
        disabled={disabled}
        onPick={(d) => onAnswer(d === dir, stim)}
        onSkip={() => onAnswer(null, stim)}
      />
    </>
  );
}

export const tumblingE: ModuleDef = {
  id: 'tumblingE',
  name: 'Tumbling E',
  short: 'Say which way the E is facing.',
  instructions:
    'An E appears facing up, down, left or right. Tap the arrow that matches the direction its bars point. If you cannot see it clearly, tap "Can\'t see clearly" rather than guessing.',
  adapts: 'Symbol size',
  maxLevel: MAX,
  Component: TumblingEModule,
};
