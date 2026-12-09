import { useState } from 'react';
import { SafetyText } from './About';

const CHECKS = [
  'I understand VisionLab offers experimental exercises. It is not a medical device, not a diagnosis, and not a clinically validated treatment, and it does not promise any improvement in vision.',
  'I will wear my prescribed glasses or contact lenses, use the eye-specific modes (one eye, dichoptic, binocular) only in the way agreed with my eye doctor, and follow my doctor\u2019s advice over anything in this app.',
  'I will stop immediately if I get double vision, eye pain, a worsening headache or any new change in my vision, and seek clinical advice.',
];

export function Consent({ onAccept }: { onAccept: () => void }) {
  const [ticks, setTicks] = useState(CHECKS.map(() => false));
  return (
    <div className="screen">
      <div className="brand-hero">
        <img src="./icons/icon-192.png" alt="" width={64} height={64} />
        <h1>VisionLab</h1>
        <p>Personal visual exercises and progress log</p>
      </div>
      <div className="card">
        <h2>Please read before using</h2>
        <SafetyText />
        {CHECKS.map((c, i) => (
          <label key={i} className="toggle-row">
            <input type="checkbox" checked={ticks[i]} onChange={(e) => setTicks(ticks.map((v, j) => (j === i ? e.target.checked : v)))} />
            <span>{c}</span>
          </label>
        ))}
        <button className="btn btn-primary big" disabled={!ticks.every(Boolean)} onClick={onAccept}>
          I agree, continue
        </button>
      </div>
    </div>
  );
}
