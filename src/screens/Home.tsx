import { MODULES } from '../modules';
import { StopWarning, NotMedicalNote } from '../components/Safety';
import { dayKey, minutesByDay, streak } from '../lib/stats';
import type { AppData, ModuleId, ProtocolMode, TrainingMode } from '../lib/types';
import { DICHOPTIC_IDS, INTEGRATION_IDS, MODULE_IDS } from '../lib/types';
import { protocolMinutesLeft, reviewOverdue } from '../lib/protocol';
import { MODE_INFO } from './ProtocolForm';

interface Props {
  data: AppData;
  onStart: (modules: ModuleId[], mode: 'mixed' | 'single', trainingMode?: TrainingMode) => void;
  onSetup: (m: ProtocolMode) => void;
  onOverrideRest: () => void;
  onAbout: () => void;
  onStudy: () => void;
}

export const MODULE_ICON: Record<ModuleId, string> = {
  tumblingE: 'E',
  landoltC: 'C',
  gabor: '≋',
  crowding: 'EƎ',
  contrast: '◐',
  moving: '⇢',
  reading: 'Aa',
  dichOdd: 'E',
  dichObject: '◓',
  dichBlocks: '▦',
  stereoRds: '⁘',
  study: '§',
};
const MODE_ICON: Record<ProtocolMode, string> = { monocular: '◉', dichoptic: '◑', integration: '∞' };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Decorative concentric rings echoing the Landolt C, drawn faintly in the hero. */
function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 200 200" aria-hidden="true">
      {[90, 66, 42].map((r, i) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#ffc84a" strokeWidth={14 - i * 3} strokeDasharray={`${2 * Math.PI * r * 0.9} ${2 * Math.PI * r * 0.1}`} transform={`rotate(${i * 90} 100 100)`} />
      ))}
    </svg>
  );
}

export function Home({ data, onStart, onSetup, onOverrideRest, onAbout, onStudy }: Props) {
  const today = dayKey(new Date());
  const mins = minutesByDay(data.sessions).get(today) ?? 0;
  const resting = data.restDay === today;
  const mixed = data.settings.mixedModules.filter((m) => !(m === 'moving' && data.settings.reduceMotion));
  const goal = data.settings.sessionMinutes;
  const done = mins >= goal;
  return (
    <div className="screen flush">
      <header className="hero">
        <HeroArt />
        <div className="brand">
          <div className="brand-id">
            <img src="./icons/icon-192.png" alt="" width={36} height={36} />
            <div>
              <h1>VisionLab</h1>
              <small>Visual training log</small>
            </div>
          </div>
          <button className="hero-link" onClick={onAbout}>
            Safety
          </button>
        </div>
        <p className="hello">{greeting()}</p>
        <h2>
          {done ? (
            <>
              Today's practice is <em>done</em>. Rest well.
            </>
          ) : (
            <>
              <em>{Math.max(0, Math.round(goal - mins))} minutes</em> of practice left today.
            </>
          )}
        </h2>
      </header>
      <div className="stats" role="group" aria-label="Your practice">
        <div className="stat">
          <b>{Math.round(mins)}</b>
          <span>min today</span>
        </div>
        <div className="stat">
          <b>{streak(data.sessions)}</b>
          <span>day streak</span>
        </div>
        <div className="stat">
          <b>{data.sessions.length}</b>
          <span>sessions</span>
        </div>
      </div>

      {resting ? (
        <div className="card danger-card">
          <h2>Rest day</h2>
          <p>You reported double vision, pain or a new visual change today. Please rest and contact your eye doctor before training again.</p>
          <button className="btn btn-ghost" onClick={onOverrideRest}>
            My doctor has said it's OK to continue
          </button>
        </div>
      ) : (
        <div className="card featured">
          <h2>Daily session</h2>
          <p>Both eyes open, usual glasses or lenses on. Exercises rotate and adapt to you.</p>
          <div className="facts">
            <span>
              <b>{mixed.length}</b> exercises
            </span>
            <span>
              <b>{data.settings.blockTrials}</b> trials each
            </span>
            <span>
              <b>{goal}</b> min
            </span>
          </div>
          <button className="btn btn-primary big" disabled={!mixed.length} onClick={() => onStart(mixed, 'mixed')}>
            Start daily session
          </button>
        </div>
      )}

      <div className="card study-card">
        <div className="card-head">
          <h2>{data.protocols.monocular?.trainedEye === 'left' ? 'Left' : 'Right'}-eye study</h2>
          <span className="pill">Dhaara</span>
        </div>
        <p>Read today's case briefs or bare acts in large, well-spaced text, then answer the brief's questions.</p>
        <button className="btn btn-primary big" disabled={resting} onClick={onStudy}>
          Study with one eye
        </button>
      </div>

      <h2 className="section-title">Eye-specific training</h2>
      <div className="module-list">
        {(['monocular', 'dichoptic', 'integration'] as ProtocolMode[]).map((m) => {
          const p = data.protocols[m];
          const left = protocolMinutesLeft(data, m);
          const mods = m === 'monocular' ? mixed : m === 'dichoptic' ? DICHOPTIC_IDS : INTEGRATION_IDS;
          const title = m === 'monocular' && p ? `${p.trainedEye === 'right' ? 'Right' : 'Left'}-eye training` : MODE_INFO[m].title;
          return (
            <div key={m} className="card protocol-card">
              <div className="module-card" style={{ border: 0, padding: 0, minHeight: 0, cursor: 'default' }}>
                <span className="ic" aria-hidden="true">
                  {MODE_ICON[m]}
                </span>
                <span className="meta">
                  <span className="module-name">
                    {title}
                    {p && <span className={'pill' + (left > 0 ? '' : ' g')}>{left > 0 ? `${left} min left` : 'done today'}</span>}
                  </span>
                  <span className="module-short">{MODE_INFO[m].short}</span>
                </span>
              </div>
              {p && reviewOverdue(p.reviewDate) && (
                <div className="info-box" style={{ marginTop: 10 }}>
                  The review date you entered ({p.reviewDate}) has passed. Check these settings with your doctor.
                </div>
              )}
              <div className="row-btns">
                {p ? (
                  <>
                    <button className="btn btn-primary" style={{ flex: 1 }} disabled={resting || left <= 0} onClick={() => onStart(mods, mods.length > 1 ? 'mixed' : 'single', m)}>
                      Start · {Math.min(p.minutesPerSession, left)} min
                    </button>
                    <button className="btn btn-small" onClick={() => onSetup(m)}>
                      Settings
                    </button>
                  </>
                ) : (
                  <button className="btn" style={{ flex: 1 }} onClick={() => onSetup(m)}>
                    Set up this mode
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="section-title">Single exercises</h2>
      <div className="module-list">
        {MODULE_IDS.map((id) => {
          const m = MODULES[id];
          const lvl = data.levels[id];
          const blocked = resting || (id === 'moving' && data.settings.reduceMotion);
          return (
            <button key={id} className="module-card" disabled={blocked} onClick={() => onStart([id], 'single')}>
              <span className="ic" aria-hidden="true" style={MODULE_ICON[id].length > 1 ? { fontSize: 16 } : undefined}>
                {MODULE_ICON[id]}
              </span>
              <span className="meta">
                <span className="module-name">{m.name}</span>
                <span className="module-short">{m.short}</span>
                <span className="module-level">
                  {lvl === undefined ? 'Not started' : `Level ${lvl + 1} of ${m.maxLevel + 1}`}
                  {id === 'moving' && data.settings.reduceMotion ? ' · off (reduce motion)' : ''}
                </span>
              </span>
              <span className="chev" aria-hidden="true">
                ›
              </span>
            </button>
          );
        })}
      </div>
      <StopWarning />
      <NotMedicalNote />
    </div>
  );
}
