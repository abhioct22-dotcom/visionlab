import { useMemo } from 'react';
import { LandoltC, DirectionPad, DIRS, type Dir } from '../components/Optotypes';
import { geo, lerp } from '../lib/adaptive';
import { round } from '../lib/color';
import { pick } from '../lib/random';
import { usePalette } from '../lib/palette';
import { StimPanel } from '../components/StimPanel';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 30;
const SIZE_PHASE = 22;

export function cParams(level: number) {
  if (level <= SIZE_PHASE) return { size: Math.round(geo(level, SIZE_PHASE, 140, 16)), contrast: 100 };
  return { size: 16, contrast: round(lerp(level - SIZE_PHASE, MAX - SIZE_PHASE, 100, 30), 0) };
}

function LandoltCModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const dir = useMemo<Dir>(() => pick(DIRS), [trialId]);
  const pal = usePalette();
  const base = cParams(level);
  const size = Math.round(base.size * pal.limits.sizeScale);
  const contrast = Math.max(base.contrast, pal.limits.minContrastPct);
  const stim = { sizePx: size, contrastPct: contrast, spacing: null };
  return (
    <>
      <StimPanel>
        <LandoltC dir={dir} size={size} color={pal.ink(contrast)} />
      </StimPanel>
      <DirectionPad
        label="Where is the gap in the ring?"
        disabled={disabled}
        onPick={(d) => onAnswer(d === dir, stim)}
        onSkip={() => onAnswer(null, stim)}
      />
    </>
  );
}

export const landoltC: ModuleDef = {
  id: 'landoltC',
  name: 'Landolt C',
  short: 'Find the gap in the ring.',
  instructions:
    'A ring with one gap appears. Tap the arrow pointing to the gap. The ring gets smaller as you succeed, then fainter. Tap "Can\'t see clearly" instead of guessing.',
  adapts: 'Ring size, then contrast',
  maxLevel: MAX,
  Component: LandoltCModule,
};
