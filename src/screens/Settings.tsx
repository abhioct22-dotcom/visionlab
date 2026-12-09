import { useRef } from 'react';
import { MODULES } from '../modules';
import { saveFile } from '../lib/csv';
import { normalise } from '../lib/storage';
import type { AppData, ProtocolMode, Settings as S } from '../lib/types';
import { MODULE_IDS } from '../lib/types';
import { MODE_INFO } from './ProtocolForm';

interface Props {
  data: AppData;
  onSettings: (s: S) => void;
  onResetLevels: () => void;
  onReplaceData: (d: AppData) => void;
  onDeleteAll: () => void;
  onAbout: () => void;
  onSetup: (m: ProtocolMode) => void;
  sync: {
    available: boolean;
    user: { name: string | null; email: string | null } | null;
    state: { status: 'idle' | 'syncing' | 'synced' | 'error'; at?: string; error?: string };
    signIn: () => void;
    signOut: () => void;
    syncNow: () => void;
  };
}

function Seg<T extends number | string>({ value, options, onChange, fmt }: { value: T; options: T[]; onChange: (v: T) => void; fmt: (v: T) => string }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={String(o)} className={'seg-btn' + (o === value ? ' on' : '')} aria-pressed={o === value} onClick={() => onChange(o)}>
          {fmt(o)}
        </button>
      ))}
    </div>
  );
}

export function Settings({ data, onSettings, onResetLevels, onReplaceData, onDeleteAll, onAbout, onSetup, sync }: Props) {
  const s = data.settings;
  const set = (patch: Partial<S>) => onSettings({ ...s, ...patch });
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="screen">
      <header className="page-head">
        <h1>Settings</h1>
      </header>

      <div className="card">
        <h2>Session</h2>
        <fieldset className="rating">
          <legend>Session length</legend>
          <Seg value={s.sessionMinutes} options={[5, 10, 15, 20, 30]} onChange={(v) => set({ sessionMinutes: v })} fmt={(v) => `${v} min`} />
        </fieldset>
        <fieldset className="rating">
          <legend>Comfort check-in during sessions</legend>
          <Seg value={s.checkInMinutes} options={[0, 3, 5, 10]} onChange={(v) => set({ checkInMinutes: v })} fmt={(v) => (v ? `every ${v} min` : 'Off')} />
        </fieldset>
        <fieldset className="rating">
          <legend>Trials per exercise in the daily session</legend>
          <Seg value={s.blockTrials} options={[10, 15, 20, 30]} onChange={(v) => set({ blockTrials: v })} fmt={(v) => String(v)} />
        </fieldset>
        <fieldset className="rating">
          <legend>Exercises in the daily session</legend>
          {MODULE_IDS.map((id) => (
            <label key={id} className="toggle-row">
              <input
                type="checkbox"
                checked={s.mixedModules.includes(id)}
                onChange={(e) =>
                  set({
                    mixedModules: e.target.checked
                      ? MODULE_IDS.filter((m) => m === id || s.mixedModules.includes(m))
                      : s.mixedModules.filter((m) => m !== id),
                  })
                }
              />
              <span>{MODULES[id].name}</span>
            </label>
          ))}
        </fieldset>
        <label className="toggle-row">
          <input type="checkbox" checked={s.sound} onChange={(e) => set({ sound: e.target.checked })} />
          <span>Feedback sounds</span>
        </label>
        <label className="toggle-row">
          <input type="checkbox" checked={s.reduceMotion} onChange={(e) => set({ reduceMotion: e.target.checked })} />
          <span>Reduce motion (turns off the moving-target exercise)</span>
        </label>
        <fieldset className="rating">
          <legend>App appearance</legend>
          <Seg value={s.theme} options={['light', 'dark'] as ('dark' | 'light')[]} onChange={(v) => set({ theme: v })} fmt={(v) => (v === 'dark' ? 'Night navy' : 'Ivory & navy')} />
        </fieldset>
      </div>

      <div className="card">
        <h2>Training modes</h2>
        <p className="muted">Settings for one-eye, dichoptic and binocular training. Enter the values agreed with your eye doctor.</p>
        {(['monocular', 'dichoptic', 'integration'] as ProtocolMode[]).map((m) => (
          <div key={m} className="locked-row">
            <span>{MODE_INFO[m].title}</span>
            <button className="btn btn-small" onClick={() => onSetup(m)}>
              {data.protocols[m] ? 'Edit' : 'Set up'}
            </button>
          </div>
        ))}
      </div>

      {sync.available && (
        <div className="card">
          <h2>Cloud backup</h2>
          {sync.user ? (
            <>
              <p>
                Signed in as <strong>{sync.user.email ?? sync.user.name}</strong>. Your sessions, symptoms, clinic records and settings back up
                automatically, and only this Google account can read them.
              </p>
              <p className="muted" aria-live="polite">
                {sync.state.status === 'syncing'
                  ? 'Syncing…'
                  : sync.state.status === 'synced'
                    ? `Backed up ${new Date(sync.state.at!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : sync.state.status === 'error'
                      ? `Not backed up: ${sync.state.error}`
                      : 'Waiting to sync'}
              </p>
              <div className="row-btns">
                <button className="btn btn-small" onClick={sync.syncNow}>
                  Sync now
                </button>
                <button className="btn btn-small btn-ghost" onClick={sync.signOut}>
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="muted">Sign in with Google to back up your data and use it on another device. Without signing in, data stays only on this phone.</p>
              {sync.state.status === 'error' && <div className="warn-box">{sync.state.error}</div>}
              <button className="btn btn-primary" onClick={sync.signIn}>
                Sign in with Google
              </button>
            </>
          )}
        </div>
      )}

      <div className="card">
        <h2>Your data</h2>
        <p className="muted">Stored only on this device. Back it up regularly; deleting the home-screen app or clearing Safari data erases it.</p>
        <div className="choice-col">
          <button className="btn" onClick={() => saveFile(`visionlab-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 1), 'application/json')}>
            Back up all data (JSON)
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            Restore from backup…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                const parsed = normalise(JSON.parse(await f.text()));
                if (confirm(`Replace current data with backup (${parsed.sessions.length} sessions)?`)) onReplaceData(parsed);
              } catch {
                alert('That file is not a valid VisionLab backup.');
              }
            }}
          />
          <button className="btn" onClick={() => confirm('Reset all exercises to level 1? Your history is kept.') && onResetLevels()}>
            Reset difficulty levels
          </button>
          <button className="btn btn-danger" onClick={() => confirm('Delete ALL VisionLab data on this device? This cannot be undone.') && onDeleteAll()}>
            Delete all data
          </button>
        </div>
      </div>
      <button className="btn btn-ghost" onClick={onAbout}>
        Safety & about
      </button>
      <p className="fine-print">VisionLab v1.0 · works offline · no account, no tracking</p>
    </div>
  );
}
