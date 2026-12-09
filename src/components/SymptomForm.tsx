import { useState } from 'react';
import type { SymptomEntry } from '../lib/types';

type Ratings = Pick<SymptomEntry, 'eyeStrain' | 'headache' | 'blurredVision' | 'doubleVision'>;
export type SymptomInput = Omit<SymptomEntry, 'id' | 'at' | 'context' | 'sessionId'>;

const ROWS: { key: keyof Ratings; label: string }[] = [
  { key: 'eyeStrain', label: 'Eye strain or tired eyes' },
  { key: 'headache', label: 'Headache' },
  { key: 'blurredVision', label: 'Blurred vision' },
  { key: 'doubleVision', label: 'Double vision' },
];
const LEVELS = ['None', 'Mild', 'Moderate', 'Severe'];

interface Props {
  title: string;
  intro?: string;
  submitLabel: string;
  onSubmit: (s: SymptomInput) => void;
  onSkip?: () => void;
  skipLabel?: string;
}

export function SymptomForm({ title, intro, submitLabel, onSubmit, onSkip, skipLabel = 'Skip' }: Props) {
  const [r, setR] = useState<Ratings>({ eyeStrain: 0, headache: 0, blurredVision: 0, doubleVision: 0 });
  const [pain, setPain] = useState(false);
  const [change, setChange] = useState(false);
  const [notes, setNotes] = useState('');
  return (
    <form
      className="card symptom-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...r, pain, newVisualChange: change, notes: notes.trim() });
      }}
    >
      <h2>{title}</h2>
      {intro && <p className="muted">{intro}</p>}
      {ROWS.map((row) => (
        <fieldset key={row.key} className="rating">
          <legend>{row.label}</legend>
          <div className="seg">
            {LEVELS.map((l, i) => (
              <button
                type="button"
                key={l}
                className={'seg-btn' + (r[row.key] === i ? ' on' : '') + (i >= 2 ? ' hi' : '')}
                aria-pressed={r[row.key] === i}
                onClick={() => setR({ ...r, [row.key]: i })}
              >
                {l}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <label className="toggle-row">
        <input type="checkbox" checked={pain} onChange={(e) => setPain(e.target.checked)} />
        <span>Eye pain</span>
      </label>
      <label className="toggle-row">
        <input type="checkbox" checked={change} onChange={(e) => setChange(e.target.checked)} />
        <span>A new or unusual change in my vision</span>
      </label>
      <label className="field">
        <span>Notes (optional)</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="row-btns">
        <button type="submit" className="btn btn-primary big">
          {submitLabel}
        </button>
        {onSkip && (
          <button type="button" className="btn btn-ghost" onClick={onSkip}>
            {skipLabel}
          </button>
        )}
      </div>
    </form>
  );
}
