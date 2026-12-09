import { useMemo, useState } from 'react';
import { channelsFor } from '../lib/palette';
import { shuffle } from '../lib/random';
import type { DichopticProtocol, Eye, IntegrationProtocol } from '../lib/types';

const WORDS = ['SUN', 'MAP', 'CUP', 'BOX', 'PEN', 'HAT', 'KEY', 'BUS', 'OWL', 'JAR'];

/**
 * Channel-leakage safeguard. One word is drawn for each eye's filter channel at that eye's protocol contrast.
 * The user closes one eye at a time and reports what the open eye sees. The session only starts if each eye
 * sees its own word and not the other one.
 */
export function GlassesCheck({ protocol, onPass, onCancel }: { protocol: DichopticProtocol | IntegrationProtocol; onPass: () => void; onCancel: () => void }) {
  const ch = channelsFor(protocol);
  const [attempt, setAttempt] = useState(0);
  const words = useMemo(() => {
    const [r, l] = shuffle(WORDS);
    return { right: r, left: l, order: Math.random() < 0.5 ? (['right', 'left'] as Eye[]) : (['left', 'right'] as Eye[]) };
  }, [attempt]);
  const [step, setStep] = useState<Eye>('right');
  const [failed, setFailed] = useState(false);
  const [rightOk, setRightOk] = useState(false);
  const options = [words.right, words.left, 'Both words', 'Neither'];

  const answer = (o: string) => {
    const ok = o === words[step as Eye];
    if (step === 'right') {
      setRightOk(ok);
      setStep('left');
    } else if (ok && rightOk) onPass();
    else setFailed(true);
  };

  if (failed) {
    return (
      <div className="card danger-card">
        <h2>Glasses check not passed</h2>
        <p>Each eye should see only its own word. If one eye saw both words, the filters are letting light through to the wrong eye, and the session can't run properly.</p>
        <ul>
          <li>Check the red lens is over your <strong>{protocol.redLensEye}</strong> eye, as your clinician specified.</li>
          <li>Turn off Night Shift and True Tone, and try a slightly lower screen brightness.</li>
          <li>Make sure the glasses sit flat and cover each eye fully.</li>
          <li>If it keeps failing, these glasses may not suit this screen. Ask your clinician.</li>
        </ul>
        <div className="row-btns">
          <button className="btn btn-primary" onClick={() => { setFailed(false); setStep('right'); setRightOk(false); setAttempt((a) => a + 1); }}>
            Try again
          </button>
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    );
  }

  const closed = step === 'right' ? 'LEFT' : 'RIGHT';
  return (
    <div className="card">
      <h2>Glasses check ({step === 'right' ? '1' : '2'} of 2)</h2>
      <p>
        Red-cyan glasses on over your usual glasses. <strong>Close or cover your {closed} eye.</strong> Which word can your{' '}
        {step.toUpperCase()} eye see?
      </p>
      <div className="stim-panel glasses-panel" style={{ background: '#000', minHeight: 140 }}>
        {words.order.map((eye) => (
          <span key={eye} data-eye={eye} style={{ color: ch.color(eye), mixBlendMode: 'screen' }}>
            {words[eye]}
          </span>
        ))}
      </div>
      <div className="choice-col">
        {options.map((o) => (
          <button key={o} className="btn btn-choice" onClick={() => answer(o)}>
            {o}
          </button>
        ))}
      </div>
      <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
    </div>
  );
}

const FUSION_OPTIONS = [
  { id: 'fused', label: 'A complete grid: up-down and side-to-side lines together' },
  { id: 'trained-only', label: 'Only one set of lines' },
  { id: 'alternating', label: 'The lines keep switching between the two sets' },
  { id: 'double', label: 'Things look doubled (double vision)' },
];

/** Subjective fusion check: vertical lines to one eye, horizontal lines to the other. Recorded, not scored. */
export function FusionCheck({ protocol, onDone }: { protocol: IntegrationProtocol; onDone: (report: string, doubleVision: boolean) => void }) {
  const ch = channelsFor(protocol);
  const lines = Array.from({ length: 5 }, (_, i) => 20 + i * 15);
  return (
    <div className="card">
      <h2>Fusion check</h2>
      <p>Both eyes open, red-cyan glasses on. Look at the centre dot for a few seconds. What do you see?</p>
      <div className="stim-panel" style={{ background: '#000', minHeight: 0 }}>
        <svg width="200" height="200" viewBox="0 0 100 100" style={{ isolation: 'isolate' }} aria-label="Line pattern">
          {lines.map((x) => (
            <rect key={'v' + x} x={x - 1.5} y={14} width={3} height={72} fill={ch.color(ch.trainedEye)} style={{ mixBlendMode: 'screen' }} />
          ))}
          {lines.map((y) => (
            <rect key={'h' + y} x={14} y={y - 1.5} width={72} height={3} fill={ch.color(ch.fellowEye)} style={{ mixBlendMode: 'screen' }} />
          ))}
          <circle cx={50} cy={50} r={3} fill="#fff" />
        </svg>
      </div>
      <div className="choice-col">
        {FUSION_OPTIONS.map((o) => (
          <button key={o.id} className={'btn btn-choice' + (o.id === 'double' ? ' danger' : '')} onClick={() => onDone(o.id, o.id === 'double')}>
            {o.label}
          </button>
        ))}
      </div>
      <p className="muted">This is a practice observation for your records, not a clinical test.</p>
    </div>
  );
}
