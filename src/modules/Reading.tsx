import { useEffect, useMemo, useRef, useState } from 'react';
import { geo, lerp } from '../lib/adaptive';
import { round } from '../lib/color';
import { shuffle } from '../lib/random';
import { PASSAGES } from './passages';
import { usePalette } from '../lib/palette';
import { StimPanel } from '../components/StimPanel';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 22;
const SIZE_PHASE = 16;

export function readingParams(level: number) {
  if (level <= SIZE_PHASE) return { fontPx: round(geo(level, SIZE_PHASE, 26, 11), 1), contrast: 100 };
  return { fontPx: 11, contrast: round(lerp(level - SIZE_PHASE, MAX - SIZE_PHASE, 100, 40), 0) };
}

// A shuffled order per app launch so passages rotate before repeating.
const ORDER = shuffle(PASSAGES.map((_, i) => i));
let cursor = 0;

function ReadingModule({ level, trialId, disabled, onAnswer }: ModuleProps) {
  const pal = usePalette();
  const base = readingParams(level);
  const fontPx = Math.round(base.fontPx * pal.limits.sizeScale * 10) / 10;
  const contrast = Math.max(base.contrast, pal.limits.minContrastPct);
  const passage = useMemo(() => PASSAGES[ORDER[cursor++ % ORDER.length]], [trialId]);
  const options = useMemo(() => shuffle(passage.options), [passage]);
  const [phase, setPhase] = useState<'read' | 'question'>('read');
  const [wpm, setWpm] = useState<number | undefined>();
  const started = useRef(performance.now());
  useEffect(() => {
    setPhase('read');
    setWpm(undefined);
    started.current = performance.now();
  }, [trialId]);

  const words = passage.text.split(/\s+/).length;
  const stim = () => ({ sizePx: fontPx, contrastPct: contrast, spacing: null, detail: `${passage.subject}: ${passage.title}`, wpm });

  if (phase === 'read') {
    return (
      <>
        <StimPanel className="reading">
          <p className="passage-subject">{passage.subject}</p>
          <p className="passage" style={{ fontSize: fontPx, color: pal.ink(contrast) }}>
            {passage.text}
          </p>
        </StimPanel>
        <div className="pad">
          <button
            className="btn btn-primary big"
            disabled={disabled}
            onClick={() => {
              const mins = (performance.now() - started.current) / 60000;
              setWpm(Math.round(words / Math.max(mins, 0.05)));
              setPhase('question');
            }}
          >
            I've finished reading
          </button>
          <button className="btn btn-ghost skip-btn" disabled={disabled} onClick={() => onAnswer(null, stim())}>
            Text too hard to read comfortably
          </button>
        </div>
      </>
    );
  }
  return (
    <div className="pad">
      <p className="pad-label">{passage.question}</p>
      <div className="choice-col">
        {options.map((o) => (
          <button key={o} className="btn btn-choice" disabled={disabled} onClick={() => onAnswer(o === passage.options[0], stim())}>
            {o}
          </button>
        ))}
      </div>
      <button className="btn btn-ghost skip-btn" disabled={disabled} onClick={() => onAnswer(null, stim())}>
        I couldn't read it well enough to answer
      </button>
    </div>
  );
}

export const reading: ModuleDef = {
  id: 'reading',
  name: 'Adaptive reading',
  short: 'Read short passages, then answer one question.',
  instructions:
    'Read a short passage on chemistry, law, psychology or history at your own pace, then answer one question. Text gets smaller, then fainter, as you succeed. Reading speed is recorded but there is no time limit.',
  adapts: 'Font size, then contrast',
  maxLevel: MAX,
  trialsPerBlock: 2,
  Component: ReadingModule,
};
