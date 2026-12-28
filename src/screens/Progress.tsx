import { useMemo, useState } from 'react';
import { MODULES } from '../modules';
import { BarChart, LineChart, StatTile } from '../components/Charts';
import { NotMedicalNote } from '../components/Safety';
import { addDays, blocksFor, dayKey, minutesByDay, monthly, moduleTotals, streak, weekly } from '../lib/stats';
import type { AppData, ModuleId, TrainingMode } from '../lib/types';
import { DICHOPTIC_IDS, INTEGRATION_IDS, MODULE_IDS } from '../lib/types';

const SEV = ['None', 'Mild', 'Mod', 'Severe'];

export function Progress({ data }: { data: AppData }) {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [mod, setMod] = useState<ModuleId>('tumblingE');
  const [tm, setTm] = useState<TrainingMode>('binocular');
  const sessions = useMemo(() => data.sessions.filter((s) => (s.trainingMode ?? 'binocular') === tm), [data.sessions, tm]);
  const modIds: ModuleId[] = tm === 'dichoptic' ? DICHOPTIC_IDS : tm === 'integration' ? INTEGRATION_IDS : tm === 'monocular' ? [...MODULE_IDS, 'study'] : MODULE_IDS;
  const eye = data.protocols.monocular?.trainedEye ?? 'right';
  const modeNames: Record<TrainingMode, string> = {
    binocular: 'Both eyes',
    monocular: `${eye === 'right' ? 'Right' : 'Left'} eye only`,
    dichoptic: 'Dichoptic',
    integration: 'Binocular integration',
  };
  const fusion = sessions.filter((s) => s.fusionReport).slice(-8).reverse();
  const byDay = useMemo(() => minutesByDay(sessions), [sessions]);
  const today = new Date();
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(today, i - 13);
    return { label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), value: Math.round((byDay.get(dayKey(d)) ?? 0) * 10) / 10 };
  });
  const periods = period === 'week' ? weekly(sessions, 8) : monthly(sessions, 6);
  const def = MODULES[modIds.includes(mod) ? mod : modIds[0]];
  const totals = moduleTotals(sessions, def.id);
  const recentTotals = moduleTotals(
    sessions.filter((s) => new Date(s.startedAt) >= addDays(today, -7)),
    def.id,
  );
  const blocks = blocksFor(sessions, def.id);
  const lastBlock = blocks[blocks.length - 1]?.block;
  const levelSeries = blocks.slice(-20).map((b) => ({
    label: new Date(b.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
    value: b.block.endLevel + 1,
  }));
  const accSeries = blocks.slice(-20).map((b) => {
    const a = b.block.correct + b.block.wrong;
    return { label: new Date(b.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), value: a ? Math.round((100 * b.block.correct) / a) : null };
  });
  const weekMins = weekly(sessions, 1)[0].minutes;
  const symptoms = [...data.symptoms].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
  const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`);
  const sizeUnit = def.id === 'reading' ? 'px font' : 'px';

  return (
    <div className="screen">
      <header className="page-head">
        <h1>Progress</h1>
      </header>
      <div className="info-box">
        These numbers describe practice on this phone. They are <strong>not</strong> visual acuity measurements and must not
        be converted into Snellen or logMAR values.
      </div>

      <div className="seg" role="group" aria-label="Which training">
        {(Object.keys(modeNames) as TrainingMode[]).map((m) => (
          <button key={m} className={'seg-btn' + (tm === m ? ' on' : '')} aria-pressed={tm === m} onClick={() => {
              setTm(m);
              setMod(m === 'dichoptic' ? DICHOPTIC_IDS[0] : m === 'integration' ? INTEGRATION_IDS[0] : 'tumblingE');
            }}>
            {modeNames[m]}
          </button>
        ))}
      </div>

      <div className="tiles">
        <StatTile label="Today" value={`${Math.round(byDay.get(dayKey(today)) ?? 0)} min`} />
        <StatTile label="This week" value={`${Math.round(weekMins)} min`} />
        <StatTile label="Streak" value={`${streak(sessions)} d`} />
      </div>

      <div className="card">
        <BarChart data={last14} unit="min" title="Daily session time, last 14 days" format={(v) => (v >= 10 || v === 0 ? v.toFixed(0) : v.toFixed(1))} />
      </div>

      <div className="card">
        <div className="card-head">
          <h2>{period === 'week' ? 'Weekly' : 'Monthly'} performance</h2>
          <div className="seg small">
            <button className={'seg-btn' + (period === 'week' ? ' on' : '')} onClick={() => setPeriod('week')}>
              Weekly
            </button>
            <button className={'seg-btn' + (period === 'month' ? ' on' : '')} onClick={() => setPeriod('month')}>
              Monthly
            </button>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Min</th>
                <th>Sessions</th>
                <th>Accuracy</th>
                <th>Avg response</th>
              </tr>
            </thead>
            <tbody>
              {periods.map((p) => (
                <tr key={p.label}>
                  <td>{p.label}</td>
                  <td>{Math.round(p.minutes)}</td>
                  <td>{p.sessions}</td>
                  <td>{pct(p.accuracy)}</td>
                  <td>{p.meanRtMs === null ? '–' : `${(p.meanRtMs / 1000).toFixed(1)} s`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>By exercise</h2>
          <select value={def.id} onChange={(e) => setMod(e.target.value as ModuleId)} aria-label="Choose exercise">
            {modIds.map((id) => (
              <option key={id} value={id}>
                {MODULES[id].name}
              </option>
            ))}
          </select>
        </div>
        {blocks.length === 0 ? (
          <p className="muted">No {modeNames[tm].toLowerCase()} results yet for {def.name}.</p>
        ) : (
          <>
            <div className="tiles">
              <StatTile label={def.correctLabel ? 'Clean placements' : 'Accuracy'} value={pct(totals.accuracy)} sub={`last 7 d: ${pct(recentTotals.accuracy)}`} />
              <StatTile label="Avg response" value={totals.meanRtMs === null ? '–' : `${(totals.meanRtMs / 1000).toFixed(1)} s`} sub={`${totals.trials} trials`} />
              <StatTile label="Level" value={`${(lastBlock?.endLevel ?? 0) + 1}`} sub={`of ${def.maxLevel + 1}`} />
            </div>
            <div className="tiles">
              <StatTile label="Last stimulus size" value={`${lastBlock?.finalSizePx ?? '–'} ${sizeUnit}`} sub="screen units, uncalibrated" />
              <StatTile
                label={def.contrastLabel ?? 'Last contrast'}
                value={`${lastBlock?.finalContrastPct ?? '–'}%`}
                sub="nominal"
              />
              {def.id === 'crowding' ? (
                <StatTile label="Spacing" value={`${lastBlock?.finalSpacing ?? '–'}×`} sub="gap ÷ symbol size" />
              ) : def.id === 'reading' ? (
                <StatTile label="Reading speed" value={`${lastBlock?.readingWpm ?? '–'}`} sub="words / min" />
              ) : (
                <StatTile label="Smallest correct" value={`${lastBlock?.smallestCorrectSizePx ?? '–'} px`} sub={lastBlock?.finalDetail ?? 'last session'} />
              )}
            </div>
            <LineChart data={levelSeries} unit="" title="Level reached, recent sessions" yMax={def.maxLevel + 1} />
            <LineChart data={accSeries} unit="%" title="Accuracy, recent sessions" yMax={100} />
          </>
        )}
      </div>

      {fusion.length > 0 && (
        <div className="card">
          <h2>Fusion check reports</h2>
          <ul>
            {fusion.map((s) => (
              <li key={s.id}>
                {new Date(s.startedAt).toLocaleDateString()}: {s.fusionReport}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <h2>Symptom log</h2>
        {symptoms.length === 0 ? (
          <p className="muted">No symptom entries yet. You'll be asked after each session, or add one in Records.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Strain</th>
                  <th>Headache</th>
                  <th>Blur</th>
                  <th>Double</th>
                  <th>Pain / new change</th>
                </tr>
              </thead>
              <tbody>
                {symptoms.map((s) => (
                  <tr key={s.id}>
                    <td>{new Date(s.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    {[s.eyeStrain, s.headache, s.blurredVision, s.doubleVision].map((v, i) => (
                      <td key={i} className={v >= 2 ? 'sev-hi' : v === 1 ? 'sev-mid' : ''}>
                        {SEV[v]}
                      </td>
                    ))}
                    <td className={s.pain || s.newVisualChange ? 'sev-hi' : ''}>
                      {[s.pain && 'Pain', s.newVisualChange && 'New change'].filter(Boolean).join(', ') || 'No'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <NotMedicalNote />
    </div>
  );
}
