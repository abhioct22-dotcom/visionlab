import { useMemo } from 'react';
import { TumblingE, DirectionPad, DIRS, SkipButton, type Dir } from '../components/Optotypes';
import { geo } from '../lib/adaptive';
import { round } from '../lib/color';
import { pick, randInt, shuffle } from '../lib/random';
import { usePalette } from '../lib/palette';
import { StimPanel } from '../components/StimPanel';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 24;
/** Sloan-style letter set (rendered in the system sans-serif font, not the Sloan typeface). */
const LETTERS = ['C', 'D', 'H', 'K', 'N', 'O', 'R', 'S', 'V', 'Z'];

export function crowdParams(level: number) {
  return {
    size: Math.round(geo(level, MAX, 56, 14)),
    /** Edge-to-edge gap as a multiple of symbol size. */
    spacing: round(geo(level, MAX, 1.5, 0.2), 2),
    grid: level < 8 ? 3 : level < 16 ? 4 : 5,
  };
}

function OddOneOut({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const pal = usePalette();
  const base = crowdParams(level);
  const { grid } = base;
  const size = Math.round(base.size * pal.limits.sizeScale);
  const spacing = Math.max(base.spacing, pal.limits.minSpacing);
  const trial = useMemo(() => {
    const common = pick(DIRS);
    const odd = pick(DIRS.filter((d) => d !== common));
    const oddIndex = randInt(grid * grid);
    return { common, odd, oddIndex };
  }, [trialId, grid]);
  const stim = { sizePx: size, contrastPct: 100, spacing, detail: `${grid}x${grid} odd-symbol` };
  const gap = Math.round(size * spacing);
  return (
    <>
      <StimPanel>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${grid}, ${size}px)`, gap }} aria-label="Grid of E symbols">
          {Array.from({ length: grid * grid }, (_, i) => (
            <TumblingE key={i} size={size} color={pal.ink(100)} dir={i === trial.oddIndex ? trial.odd : trial.common} />
          ))}
        </div>
      </StimPanel>
      <DirectionPad
        label="One E faces a different way. Which way does that odd one face?"
        disabled={disabled}
        onPick={(d: Dir) => onAnswer(d === trial.odd, stim)}
        onSkip={() => onAnswer(null, stim)}
      />
    </>
  );
}

function FlankedLetter({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const pal = usePalette();
  const base = crowdParams(level);
  const size = Math.round(base.size * pal.limits.sizeScale);
  const spacing = Math.max(base.spacing, pal.limits.minSpacing);
  const trial = useMemo(() => {
    const row = shuffle(LETTERS).slice(0, 5);
    const target = row[2];
    const options = shuffle([target, ...shuffle(LETTERS.filter((l) => l !== target)).slice(0, 3)]);
    return { row, target, options };
  }, [trialId]);
  const stim = { sizePx: size, contrastPct: 100, spacing, detail: 'flanked letter' };
  return (
    <>
      <StimPanel>
        <div className="letter-row" style={{ fontSize: size, gap: Math.round(size * spacing), color: pal.ink(100) }} aria-label="Row of five letters">
          {trial.row.map((l, i) => (
            <span key={i} className="sloan">
              {l}
            </span>
          ))}
        </div>
      </StimPanel>
      <div className="pad">
        <p className="pad-label">What is the middle letter?</p>
        <div className="choice-row four">
          {trial.options.map((o) => (
            <button key={o} className="pad-btn" disabled={disabled} onClick={() => onAnswer(o === trial.target, stim)}>
              {o}
            </button>
          ))}
        </div>
        <SkipButton disabled={disabled} onSkip={() => onAnswer(null, stim)} />
      </div>
    </>
  );
}

function CrowdingModule(props: ModuleProps) {
  return props.trialId % 2 === 0 ? <OddOneOut {...props} /> : <FlankedLetter {...props} />;
}

export const crowding: ModuleDef = {
  id: 'crowding',
  name: 'Crowding & odd symbol',
  short: 'Pick out symbols packed closely together.',
  instructions:
    'Trials alternate between two tasks: (1) a grid of Es where one faces a different way, tell which way the odd one faces; (2) a row of five letters, name the middle one. Symbols get smaller and closer together as you succeed.',
  adapts: 'Symbol size and spacing',
  maxLevel: MAX,
  Component: CrowdingModule,
};
