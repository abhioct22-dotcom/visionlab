import { useCallback, useEffect, useRef, useState } from 'react';
import { SYNC_AVAILABLE } from './lib/firebaseConfig';
import { merge, pull, push, signIn, signOut, watchUser, type SyncUser } from './lib/sync';
import { Consent } from './screens/Consent';
import { Home } from './screens/Home';
import { Progress } from './screens/Progress';
import { Records } from './screens/Records';
import { Settings } from './screens/Settings';
import { About } from './screens/About';
import { SessionFlow } from './screens/SessionFlow';
import { ProtocolForm } from './screens/ProtocolForm';
import { StudyFlow, parseStudyHash, type StudyTarget } from './screens/StudyFlow';
import { emptyData, loadData, requestPersistentStorage, saveData } from './lib/storage';
import { dayKey } from './lib/stats';
import type { AppData, ModuleId, ProtocolMode, TrainingMode } from './lib/types';

type Tab = 'home' | 'progress' | 'records' | 'settings';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Train', icon: '◎' },
  { id: 'progress', label: 'Progress', icon: '▤' },
  { id: 'records', label: 'Records', icon: '✚' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function App() {
  const [data, setData] = useState<AppData>(loadData);
  const [tab, setTab] = useState<Tab>('home');
  const [about, setAbout] = useState(false);
  const [session, setSession] = useState<{ modules: ModuleId[]; mode: 'mixed' | 'single'; trainingMode: TrainingMode } | null>(null);
  const [setup, setSetup] = useState<ProtocolMode | null>(null);
  const [saveError, setSaveError] = useState(false);
  // A link from Dhaara (#study/...) opens study reading straight away.
  const [study, setStudy] = useState<{ target: StudyTarget | null } | null>(() => {
    const t = parseStudyHash(location.hash);
    return t ? { target: t } : null;
  });

  const [user, setUser] = useState<SyncUser | null>(null);
  const [syncState, setSyncState] = useState<{ status: 'idle' | 'syncing' | 'synced' | 'error'; at?: string; error?: string }>({ status: 'idle' });
  const merged = useRef(false);

  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData((d) => {
      const next = { ...fn(d), updatedAt: new Date().toISOString() };
      setSaveError(!saveData(next));
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
  }, [data.settings.theme]);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  // Cloud sync: follow the signed-in Google account.
  useEffect(() => {
    if (!SYNC_AVAILABLE) return;
    let off: (() => void) | undefined;
    watchUser((u) => {
      setUser(u);
      merged.current = false;
    })
      .then((f) => (off = f))
      .catch(() => setSyncState({ status: 'error', error: 'Could not load sign-in. Check your connection.' }));
    return () => off?.();
  }, []);

  // On sign-in: merge the cloud copy with this device's copy once.
  useEffect(() => {
    if (!user || merged.current) return;
    merged.current = true;
    setSyncState({ status: 'syncing' });
    pull(user.uid)
      .then((remote) => {
        if (remote) update((d) => merge(d, remote));
        else update((d) => d);
      })
      .catch((e) => setSyncState({ status: 'error', error: String((e as Error).message ?? e) }));
  }, [user, update]);

  // Push every change (debounced) while signed in.
  useEffect(() => {
    if (!user || !merged.current) return;
    const t = setTimeout(() => {
      setSyncState((s) => ({ ...s, status: 'syncing' }));
      push(user.uid, data)
        .then(() => setSyncState({ status: 'synced', at: new Date().toISOString() }))
        .catch((e) => setSyncState({ status: 'error', error: String((e as Error).message ?? e) }));
    }, 1500);
    return () => clearTimeout(t);
  }, [data, user]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, about, session, setup, study, data.consentAcceptedAt]);

  if (!data.consentAcceptedAt) {
    return <Consent onAccept={() => update((d) => ({ ...d, consentAcceptedAt: new Date().toISOString() }))} />;
  }

  if (setup) {
    const existing = data.protocols[setup];
    return (
      <ProtocolForm
        mode={setup}
        existing={existing}
        onCancel={() => setSetup(null)}
        onSave={(p) => {
          update((d) => ({
            ...d,
            protocols: { ...d.protocols, [setup]: p },
            protocolHistory: [...d.protocolHistory, { mode: setup, action: 'saved', at: new Date().toISOString(), protocol: p }],
          }));
          setSetup(null);
        }}
        onDisable={
          existing
            ? () => {
                update((d) => {
                  const protocols = { ...d.protocols };
                  delete protocols[setup];
                  return { ...d, protocols, protocolHistory: [...d.protocolHistory, { mode: setup, action: 'disabled', at: new Date().toISOString() }] };
                });
                setSetup(null);
              }
            : undefined
        }
      />
    );
  }

  if (study && !setup) {
    return (
      <StudyFlow
        data={data}
        initial={study.target}
        onPrefs={(reader) => update((d) => ({ ...d, settings: { ...d.settings, reader } }))}
        onSetup={() => setSetup('monocular')}
        onClose={() => {
          setStudy(null);
          setTab('home');
          if (location.hash) history.replaceState(null, '', location.pathname + location.search);
        }}
        onSave={(rec, symptom, red) =>
          update((d) => ({
            ...d,
            sessions: rec ? [...d.sessions, rec] : d.sessions,
            symptoms: symptom ? [...d.symptoms, symptom] : d.symptoms,
            restDay: red ? dayKey(new Date()) : d.restDay,
          }))
        }
      />
    );
  }

  if (session) {
    return (
      <SessionFlow
        data={data}
        modules={session.modules}
        mode={session.mode}
        trainingMode={session.trainingMode}
        onClose={() => {
          setSession(null);
          setTab('home');
        }}
        onSave={(rec, symptom, levels, red) =>
          update((d) => ({
            ...d,
            sessions: rec ? [...d.sessions, rec] : d.sessions,
            symptoms: symptom ? [...d.symptoms, symptom] : d.symptoms,
            levels: session.trainingMode === 'binocular' ? { ...d.levels, ...levels } : d.levels,
            protocolLevels:
              session.trainingMode === 'binocular'
                ? d.protocolLevels
                : { ...d.protocolLevels, [session.trainingMode]: { ...(d.protocolLevels[session.trainingMode] ?? {}), ...levels } },
            restDay: red ? dayKey(new Date()) : d.restDay,
          }))
        }
      />
    );
  }

  return (
    <div className="app">
      {saveError && <div className="warn-box">Could not save data on this device (storage full or private browsing). Export a backup.</div>}
      {about ? (
        <About onBack={() => setAbout(false)} />
      ) : tab === 'home' ? (
        <Home
          data={data}
          onStart={(modules, mode, trainingMode = 'binocular') => setSession({ modules, mode, trainingMode })}
          onSetup={(m) => setSetup(m)}
          onOverrideRest={() => update((d) => ({ ...d, restDay: null }))}
          onAbout={() => setAbout(true)}
          onStudy={() => setStudy({ target: null })}
        />
      ) : tab === 'progress' ? (
        <Progress data={data} />
      ) : tab === 'records' ? (
        <Records
          data={data}
          onSaveClinical={(r) => update((d) => ({ ...d, clinical: [...d.clinical.filter((c) => c.id !== r.id), r] }))}
          onDeleteClinical={(id) => update((d) => ({ ...d, clinical: d.clinical.filter((c) => c.id !== id) }))}
          onAddSymptom={(s) => update((d) => ({ ...d, symptoms: [...d.symptoms, s] }))}
        />
      ) : (
        <Settings
          data={data}
          onSettings={(s) => update((d) => ({ ...d, settings: s }))}
          onResetLevels={() => update((d) => ({ ...d, levels: {}, protocolLevels: {} }))}
          onReplaceData={(nd) => update(() => nd)}
          onDeleteAll={() => update(() => emptyData())}
          onAbout={() => setAbout(true)}
          onSetup={(m) => setSetup(m)}
          sync={{
            available: SYNC_AVAILABLE,
            user,
            state: syncState,
            signIn: () => signIn().catch((e) => setSyncState({ status: 'error', error: String((e as Error).message ?? e) })),
            signOut: () => signOut().then(() => setSyncState({ status: 'idle' })),
            syncNow: () => update((d) => d),
          }}
        />
      )}
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={'tab' + (tab === t.id && !about ? ' on' : '')}
            aria-current={tab === t.id && !about ? 'page' : undefined}
            onClick={() => {
              setAbout(false);
              setTab(t.id);
            }}
          >
            <span className="tab-icon" aria-hidden="true">
              {t.icon}
            </span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
