import { useState } from 'react';
import { StopWarning } from './Safety';
import type { DichopticProtocol, IntegrationProtocol, MonocularProtocol, TrainingMode } from '../lib/types';

const BINOCULAR_ITEMS = [
  'I am wearing my usual prescribed glasses or contact lenses.',
  'Both eyes are open. No patch, filter or covering on either eye.',
  'The room is comfortably lit and the phone is at a comfortable reading distance (about 40 cm).',
  'Screen brightness is comfortable and I am not using night-shift or colour filters, if possible.',
];

function itemsFor(mode: TrainingMode, p?: MonocularProtocol | DichopticProtocol | IntegrationProtocol): string[] {
  const light = 'The room is comfortably lit and the phone is at a comfortable distance (about 40 cm).';
  if (mode === 'binocular' || !p) return BINOCULAR_ITEMS;
  const corr = p.opticalCorrection ? `I am wearing: ${p.opticalCorrection}.` : 'I am wearing my usual prescribed glasses or contact lenses.';
  const other = p.trainedEye === 'right' ? 'left' : 'right';
  if (mode === 'monocular') {
    const m = p as MonocularProtocol;
    return [corr, `My ${other.toUpperCase()} eye is fully covered (${m.occlusionMethod}). Only my ${p.trainedEye} eye can see the screen.`, light];
  }
  const g = p as DichopticProtocol;
  return [
    corr,
    `Red-cyan glasses are on over my glasses, with the RED lens over my ${g.redLensEye.toUpperCase()} eye.`,
    'Both eyes are open and nothing is covering either eye.',
    'Night Shift and True Tone are off, and brightness is comfortable.',
    light,
  ];
}

interface Props {
  title: string;
  minutes: number;
  trainingMode: TrainingMode;
  protocol?: MonocularProtocol | DichopticProtocol | IntegrationProtocol;
  onStart: () => void;
  onCancel: () => void;
}

export function PreSession({ title, minutes, trainingMode, protocol, onStart, onCancel }: Props) {
  const ITEMS = itemsFor(trainingMode, protocol);
  const [ticks, setTicks] = useState<boolean[]>(ITEMS.map(() => false));
  const [wellToday, setWellToday] = useState<'yes' | 'no' | null>(null);
  const ready = ticks.every(Boolean) && wellToday === 'yes' && minutes > 0;
  return (
    <div className="screen">
      <div className="card">
        <h2>Before you start</h2>
        <p className="muted">
          {title} · up to {minutes} min
        </p>
        {ITEMS.map((t, i) => (
          <label key={i} className="toggle-row">
            <input
              type="checkbox"
              checked={ticks[i]}
              onChange={(e) => setTicks(ticks.map((v, j) => (j === i ? e.target.checked : v)))}
            />
            <span>{t}</span>
          </label>
        ))}
        <fieldset className="rating">
          <legend>Do you have double vision, eye pain, or any new change in your vision right now?</legend>
          <div className="seg">
            <button type="button" className={'seg-btn' + (wellToday === 'no' ? ' on hi' : '')} onClick={() => setWellToday('no')}>
              Yes, I do
            </button>
            <button type="button" className={'seg-btn' + (wellToday === 'yes' ? ' on' : '')} onClick={() => setWellToday('yes')}>
              No
            </button>
          </div>
        </fieldset>
        {wellToday === 'no' && (
          <div className="warn-box">
            Please do not train today. Contact your eye clinician about these symptoms. If they started suddenly or are
            severe, seek urgent medical care.
          </div>
        )}
        {minutes <= 0 && <div className="info-box">You've reached today's maximum time for this mode. Come back tomorrow.</div>}
        <StopWarning />
        <div className="row-btns">
          <button className="btn btn-primary big" disabled={!ready} onClick={onStart}>
            Start session
          </button>
          <button className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
