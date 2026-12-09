import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MODULES } from '../modules';
import { easier, nextState, startState, type StaircaseState } from '../lib/adaptive';
import { beep } from '../lib/feedback';
import { summariseBlock } from '../lib/stats';
import type { BlockSummary, ModuleId, SessionEnd, Settings, StimulusInfo, TrialResult } from '../lib/types';

export interface RunnerResult {
  endedBy: SessionEnd;
  activeSeconds: number;
  blocks: BlockSummary[];
  levels: Partial<Record<ModuleId, number>>;
  startedAt: string;
}

interface Props {
  modules: ModuleId[];
  mode: 'mixed' | 'single';
  settings: Settings;
  savedLevels: Partial<Record<string, number>>;
  /** Shown in the header, e.g. "Right eye". */
  modeLabel?: string;
  plannedMinutes: number;
  onEnd: (r: RunnerResult) => void;
}

type Feedback = { kind: 'correct' | 'wrong' | 'skip' } | null;
type CheckIn = null | 'open';

export function SessionRunner({ modules, mode, settings, savedLevels, modeLabel, plannedMinutes, onEnd }: Props) {
  const startedAt = useRef(new Date().toISOString());
  const [stairs, setStairs] = useState<Record<string, StaircaseState>>(() => {
    const o: Record<string, StaircaseState> = {};
    for (const m of modules) o[m] = startState(savedLevels[m], MODULES[m].maxLevel);
    return o;
  });
  // Results are kept per block: one entry per contiguous run of a module.
  const blocks = useRef<{ module: ModuleId; startLevel: number; results: TrialResult[] }[]>([]);
  const [moduleIdx, setModuleIdx] = useState(0);
  const [trialId, setTrialId] = useState(1);
  const [trialsInBlock, setTrialsInBlock] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [paused, setPaused] = useState(false);
  const [checkIn, setCheckIn] = useState<CheckIn>(null);
  const [showHelp, setShowHelp] = useState(true);
  const [activeMs, setActiveMs] = useState(0);
  const trialStart = useRef(performance.now());
  const ended = useRef(false);
  const lastCheckIn = useRef(0);

  const moduleId = modules[moduleIdx % modules.length];
  const def = MODULES[moduleId];
  const stair = stairs[moduleId];
  const plannedMs = plannedMinutes * 60000;
  const running = !paused && !checkIn && !showHelp;
  const blockTarget = mode === 'mixed' ? (def.trialsPerBlock ?? settings.blockTrials) : Infinity;

  // Start a block record when the module changes.
  useEffect(() => {
    const cur = blocks.current[blocks.current.length - 1];
    if (!cur || cur.module !== moduleId) {
      blocks.current.push({ module: moduleId, startLevel: stairs[moduleId].level, results: [] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId]);

  // Active-time clock (only runs while a trial is on screen and not paused).
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      setActiveMs((a) => a + dt);
    }, 250);
    return () => clearInterval(t);
  }, [running]);

  // Auto-pause when the app goes to the background.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Keep the screen awake during a session where supported.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => undefined);
    return () => {
      void lock?.release().catch(() => undefined);
    };
  }, []);

  const finish = useCallback(
    (endedBy: SessionEnd) => {
      if (ended.current) return;
      ended.current = true;
      const summaries = blocks.current
        .filter((b) => b.results.length > 0)
        .map((b) => {
          const st = stairs[b.module];
          // End level for a block = level after its last trial; for earlier blocks of the same module this is approximated by the next block's start.
          return summariseBlock(b.module, b.results, b.startLevel, st.level, st.maxLevel);
        });
      // Fix end levels for repeated blocks of the same module.
      const all = blocks.current.filter((b) => b.results.length > 0);
      all.forEach((b, i) => {
        const next = all.slice(i + 1).find((x) => x.module === b.module);
        if (next) summaries[i].endLevel = next.startLevel;
      });
      const levels: Partial<Record<ModuleId, number>> = {};
      for (const m of modules) levels[m] = stairs[m].level;
      onEnd({ endedBy, activeSeconds: Math.round(activeMs / 1000), blocks: summaries, levels, startedAt: startedAt.current });
    },
    [activeMs, modules, onEnd, stairs],
  );

  // Periodic comfort check-in.
  useEffect(() => {
    if (!settings.checkInMinutes || checkIn) return;
    const interval = settings.checkInMinutes * 60000;
    if (activeMs - lastCheckIn.current >= interval && activeMs < plannedMs) {
      lastCheckIn.current = activeMs;
      setCheckIn('open');
    }
  }, [activeMs, settings.checkInMinutes, checkIn, plannedMs]);

  const handleAnswer = useCallback(
    (correct: boolean | null, stimulus: StimulusInfo) => {
      if (feedback || !running) return;
      const rtMs = Math.round(performance.now() - trialStart.current);
      blocks.current[blocks.current.length - 1]?.results.push({ correct, rtMs, stimulus });
      setStairs((s) => ({ ...s, [moduleId]: nextState(s[moduleId], correct) }));
      if (def.continuous) {
        // Continuous game: no pause between results.
        trialStart.current = performance.now();
        const n = trialsInBlock + 1;
        if (n >= blockTarget && modules.length > 1) {
          setModuleIdx((i) => i + 1);
          setTrialsInBlock(0);
          setShowHelp(true);
        } else setTrialsInBlock(n);
        return;
      }
      setFeedback({ kind: correct === true ? 'correct' : correct === false ? 'wrong' : 'skip' });
      if (settings.sound && correct !== null) beep(correct);
      setTimeout(() => {
        setFeedback(null);
        if (activeMs >= plannedMs) {
          finishRef.current('completed');
          return;
        }
        const n = trialsInBlock + 1;
        if (n >= blockTarget && modules.length > 1) {
          setModuleIdx((i) => i + 1);
          setTrialsInBlock(0);
          setShowHelp(true);
        } else {
          setTrialsInBlock(n);
        }
        setTrialId((t) => t + 1);
        trialStart.current = performance.now();
      }, correct === null ? 600 : 750);
    },
    [feedback, running, moduleId, settings.sound, activeMs, plannedMs, trialsInBlock, blockTarget, modules.length, def.continuous],
  );

  const finishRef = useRef(finish);
  finishRef.current = finish;

  // End automatically when the planned time is used up (between trials).
  useEffect(() => {
    if (activeMs >= plannedMs && !feedback) finishRef.current('completed');
  }, [activeMs, plannedMs, feedback]);

  const remaining = Math.max(0, plannedMs - activeMs);
  const mm = Math.floor(remaining / 60000);
  const ss = Math.floor((remaining % 60000) / 1000)
    .toString()
    .padStart(2, '0');

  const blockResults = blocks.current[blocks.current.length - 1]?.results ?? [];
  const answered = blockResults.filter((r) => r.correct !== null);
  const acc = answered.length ? Math.round((100 * answered.filter((r) => r.correct).length) / answered.length) : null;

  const Comp = def.Component;
  const content = useMemo(
    () => (
      <Comp
        level={stair.level}
        maxLevel={stair.maxLevel}
        trialId={trialId}
        disabled={!!feedback || !running}
        reduceMotion={settings.reduceMotion}
        onAnswer={handleAnswer}
      />
    ),
    [Comp, stair.level, stair.maxLevel, trialId, feedback, running, settings.reduceMotion, handleAnswer],
  );

  return (
    <div className="session">
      <header className="session-bar">
        <button className="btn btn-stop" onClick={() => finish('stopped')} aria-label="Stop session now">
          ■ STOP
        </button>
        <div className="session-meta" aria-live="polite">
          <div className="session-title">
            {modeLabel ? `${modeLabel} · ` : ''}
            {def.name}
          </div>
          <div className="session-sub">
            {mm}:{ss} left · level {stair.level + 1}/{stair.maxLevel + 1}
            {acc !== null && ` · ${acc}%`}
          </div>
        </div>
        <button className="btn btn-small" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
          {paused ? '▶ Resume' : '❚❚ Pause'}
        </button>
      </header>

      <main className="session-body">
        {showHelp ? (
          <div className="card">
            <h2>{def.name}</h2>
            <p>{def.instructions}</p>
            <p className="muted">Gets harder by: {def.adapts.toLowerCase()}. Wrong answers or "can't see" make it easier.</p>
            <button
              className="btn btn-primary big"
              onClick={() => {
                setShowHelp(false);
                trialStart.current = performance.now();
              }}
            >
              Begin
            </button>
          </div>
        ) : paused ? (
          <div className="card center">
            <h2>Paused</h2>
            <p>Rest your eyes. Look at something far away for a while.</p>
            <button
              className="btn btn-primary big"
              onClick={() => {
                setPaused(false);
                trialStart.current = performance.now();
              }}
            >
              Resume
            </button>
          </div>
        ) : (
          <div className="trial">
            {content}
            {feedback && (
              <div className={'feedback ' + feedback.kind} role="status">
                {feedback.kind === 'correct' ? '✓ Correct' : feedback.kind === 'wrong' ? '✗ Not this time' : 'Making it easier'}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="session-foot">
        <button
          className="btn btn-small"
          onClick={() => setStairs((s) => ({ ...s, [moduleId]: easier(s[moduleId]) }))}
          disabled={stair.level === 0}
        >
          Make it easier
        </button>
        <span className="foot-warn">Stop if you get double vision, pain or a new visual change.</span>
      </footer>

      {checkIn && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ci-title">
          <div className="card">
            <h2 id="ci-title">Comfort check</h2>
            <p>How do your eyes feel right now?</p>
            <div className="choice-col">
              <button
                className="btn btn-choice"
                onClick={() => {
                  setCheckIn(null);
                  trialStart.current = performance.now();
                }}
              >
                Comfortable, continue
              </button>
              <button
                className="btn btn-choice"
                onClick={() => {
                  setCheckIn(null);
                  setPaused(true);
                  setStairs((s) => ({ ...s, [moduleId]: easier(s[moduleId]) }));
                }}
              >
                A bit tired: pause and make it easier
              </button>
              <button className="btn btn-choice" onClick={() => finish('stopped')}>
                I'd like to stop
              </button>
              <button className="btn btn-choice danger" onClick={() => finish('symptoms')}>
                Double vision, pain or a new visual change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
