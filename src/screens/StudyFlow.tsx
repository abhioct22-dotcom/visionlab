import { useCallback, useEffect, useMemo, useState } from 'react';
import { PreSession } from '../components/PreSession';
import { SymptomForm, type SymptomInput } from '../components/SymptomForm';
import { NotMedicalNote, RedFlagScreen, StopWarning } from '../components/Safety';
import { DEFAULT_READER, MAX_PX, MIN_PX, StudyReader, approxN, type ReaderResult } from '../components/StudyReader';
import {
  DHAARA_URL,
  SUBJECTS,
  actBlocks,
  acts as loadActs,
  briefBlocks,
  briefDates,
  briefDay,
  pick,
  sectionOrder,
  type Acts,
  type BriefDay,
  type BriefItem,
} from '../lib/dhaara';
import { protocolMinutesLeft } from '../lib/protocol';
import { dayKey, hasRedFlag } from '../lib/stats';
import { uid } from '../lib/storage';
import type { AppData, BlockSummary, ReaderLang, ReaderPrefs, SessionRecord, SymptomEntry } from '../lib/types';

export type StudyTarget = { source: 'brief'; date?: string; subj?: string } | { source: 'act'; act?: string; sec?: string };

/** Reads "#study/brief/2026-12-28/civ" or "#study/act/BNS/103" (links from Dhaara). */
export function parseStudyHash(hash: string): StudyTarget | null {
  const m = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (m[0] !== 'study') return null;
  if (m[1] === 'act') return { source: 'act', act: m[2], sec: m[3] };
  return { source: 'brief', date: m[2], subj: m[3] };
}

interface Props {
  data: AppData;
  initial: StudyTarget | null;
  onPrefs: (p: ReaderPrefs) => void;
  onSave: (session: SessionRecord | null, symptom: SymptomEntry | null, redFlag: boolean) => void;
  onSetup: () => void;
  onClose: () => void;
}

type Ready =
  | { source: 'brief'; date: string; subj: string; item: BriefItem }
  | { source: 'act'; act: string; sec: string; acts: Acts };

type Stage = { s: 'pick' } | { s: 'pre' } | { s: 'run' } | { s: 'post'; r: ReaderResult } | { s: 'summary'; rec: SessionRecord } | { s: 'redflag' };

export function StudyFlow({ data, initial, onPrefs, onSave, onSetup, onClose }: Props) {
  const prefs = data.settings.reader ?? DEFAULT_READER;
  const protocol = data.protocols.monocular;
  const left = protocolMinutesLeft(data, 'monocular');
  const planned = protocol ? Math.min(protocol.minutesPerSession, left) : 0;
  const resting = data.restDay === dayKey(new Date());
  const eye = protocol?.trainedEye === 'left' ? 'Left' : 'Right';

  const [stage, setStage] = useState<Stage>({ s: 'pick' });
  const [source, setSource] = useState<'brief' | 'act'>(initial?.source ?? 'brief');
  const [dates, setDates] = useState<string[]>([]);
  const [date, setDate] = useState<string | undefined>(initial?.source === 'brief' ? initial.date : undefined);
  const [day, setDay] = useState<BriefDay | null>(null);
  const [subj, setSubj] = useState<string | undefined>(initial?.source === 'brief' ? initial.subj : undefined);
  const [actsData, setActs] = useState<Acts | null>(null);
  const [act, setAct] = useState<string>(initial?.source === 'act' && initial.act ? initial.act : 'BNS');
  const [sec, setSec] = useState<string | undefined>(initial?.source === 'act' ? initial.sec : undefined);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (source !== 'brief' || dates.length) return;
    briefDates()
      .then((d) => {
        setDates(d);
        setDate((cur) => (cur && d.includes(cur) ? cur : cur ?? d[0]));
      })
      .catch(() => setErr('Could not reach Dhaara. Check your connection and try again.'));
  }, [source, dates.length]);

  useEffect(() => {
    if (source !== 'brief' || !date) return;
    setDay(null);
    briefDay(date)
      .then((d) => {
        setDay(d);
        setErr(null);
      })
      .catch(() => setErr('Could not load the briefs for this day.'));
  }, [source, date]);

  useEffect(() => {
    if (source !== 'act' || actsData) return;
    loadActs()
      .then((a) => {
        setActs(a);
        setErr(null);
      })
      .catch(() => setErr('Could not load the bare acts from Dhaara.'));
  }, [source, actsData]);

  const ready: Ready | null = useMemo(() => {
    if (source === 'brief') {
      const item = subj && day?.items[subj];
      return item && date ? { source, date, subj: subj!, item } : null;
    }
    if (!actsData?.[act]) return null;
    const s = sec && actsData[act].secs[sec] ? sec : sectionOrder(actsData[act])[0];
    return s ? { source, act, sec: s, acts: actsData } : null;
  }, [source, subj, day, date, actsData, act, sec]);

  const order = useMemo(() => (ready?.source === 'act' ? sectionOrder(ready.acts[ready.act]) : []), [ready]);
  const startIdx = ready?.source === 'act' ? order.indexOf(ready.sec) : 0;

  const getPage = useCallback(
    (i: number, lang: ReaderLang) => {
      if (!ready) return null;
      if (ready.source === 'brief') return i === 0 ? briefBlocks(ready.item, lang) : null;
      const s = order[startIdx + i];
      return s ? actBlocks(ready.acts[ready.act], s) : null;
    },
    [ready, order, startIdx],
  );

  const title = !ready ? '' : ready.source === 'brief' ? SUBJECTS[ready.subj] ?? 'Case brief' : `${ready.act} ${ready.acts[ready.act].unit} ${ready.sec}`;

  if (stage.s === 'pre') {
    return <PreSession title={`${eye}-eye study · ${title}`} minutes={resting ? 0 : planned} trainingMode="monocular" protocol={protocol} onStart={() => setStage({ s: 'run' })} onCancel={() => setStage({ s: 'pick' })} />;
  }

  if (stage.s === 'run' && ready) {
    return (
      <StudyReader
        title={title}
        modeLabel={`${eye} eye`}
        plannedMinutes={planned}
        checkInMinutes={data.settings.checkInMinutes}
        reduceMotion={data.settings.reduceMotion}
        prefs={prefs}
        onPrefs={onPrefs}
        bilingual={ready.source === 'brief'}
        getPage={getPage}
        pageLabel={ready.source === 'act' ? () => ready.acts[ready.act].name : () => `${SUBJECTS[ready.subj] ?? 'Case brief'} · ${ready.date}`}
        nextLabel={ready.source === 'act' ? `Next ${ready.acts[ready.act].unit.toLowerCase()}` : undefined}
        quiz={ready.source === 'brief' ? ready.item.qs : []}
        reflect={ready.source === 'brief' ? ready.item.mq : undefined}
        onEnd={(r) => setStage({ s: 'post', r })}
      />
    );
  }

  if (stage.s === 'post' && ready) {
    const r = stage.r;
    const ref = ready.source === 'brief' ? `${ready.date}/${ready.subj}` : `${ready.act}:${order.slice(startIdx, startIdx + r.pagesRead).join(',')}`;
    const fullTitle = ready.source === 'brief' ? pick(ready.item.h, 'en') : `${ready.acts[ready.act].name}, ${ready.acts[ready.act].unit} ${order.slice(startIdx, startIdx + r.pagesRead).join(', ')}`;
    const mins = r.activeSeconds / 60;
    const block: BlockSummary = {
      module: 'study',
      trials: r.quizTotal,
      correct: r.quizCorrect,
      wrong: r.quizTotal - r.quizCorrect,
      skipped: 0,
      meanRtMs: null,
      medianRtMs: null,
      startLevel: 0,
      endLevel: 0,
      maxLevel: 0,
      smallestCorrectSizePx: null,
      finalSizePx: prefs.fontPx,
      lowestCorrectContrastPct: null,
      finalContrastPct: 100,
      finalSpacing: null,
      finalDetail: `${r.words} words · ${fullTitle}`,
      readingWpm: mins >= 0.5 ? Math.round(r.words / mins) : null,
    };
    const rec: SessionRecord | null =
      r.activeSeconds >= 5
        ? {
            id: uid(),
            startedAt: r.startedAt,
            endedAt: new Date().toISOString(),
            activeSeconds: r.activeSeconds,
            plannedMinutes: planned,
            mode: 'single',
            trainingMode: 'monocular',
            trainedEye: protocol?.trainedEye,
            endedBy: r.endedBy,
            blocks: [block],
            study: { source: ready.source, ref, title: fullTitle, lang: r.lang, words: r.words, fontPx: prefs.fontPx, font: prefs.font, quizCorrect: r.quizCorrect, quizTotal: r.quizTotal },
          }
        : null;
    const finish = (input: SymptomInput | null) => {
      const symptom: SymptomEntry | null = input ? { ...input, id: uid(), at: new Date().toISOString(), context: 'after', sessionId: rec?.id } : null;
      const red = r.endedBy === 'symptoms' || (!!input && hasRedFlag(input));
      onSave(rec, symptom, red);
      if (red) setStage({ s: 'redflag' });
      else if (rec) setStage({ s: 'summary', rec });
      else onClose();
    };
    return (
      <div className="screen">
        <div className="info-box">You can remove the eye cover now, unless your doctor told you otherwise.</div>
        {r.endedBy === 'symptoms' && <div className="warn-box">Session stopped because you reported symptoms. Please record how you feel.</div>}
        <SymptomForm
          title={r.endedBy === 'completed' ? 'Session complete. How do your eyes feel?' : 'Session stopped. How do your eyes feel?'}
          intro="Recording this after each session helps you and your clinician spot any problems."
          submitLabel="Save"
          onSubmit={finish}
          onSkip={r.endedBy === 'symptoms' ? undefined : () => finish(null)}
          skipLabel="Skip symptom check"
        />
      </div>
    );
  }

  if (stage.s === 'redflag') return <RedFlagScreen onDone={onClose} />;

  if (stage.s === 'summary') {
    const s = stage.rec;
    const st = s.study!;
    return (
      <div className="screen">
        <div className="card">
          <h2>Study session · {eye} eye</h2>
          <p className="muted">
            {Math.floor(s.activeSeconds / 60)} min {s.activeSeconds % 60} s · {s.endedBy === 'completed' ? 'completed' : 'stopped early'}
          </p>
          <p>{st.title}</p>
          <div className="facts plain">
            <span>
              <b>{st.words}</b> words read
            </span>
            {st.quizTotal > 0 && (
              <span>
                <b>
                  {st.quizCorrect}/{st.quizTotal}
                </b>{' '}
                questions right
              </span>
            )}
            <span>
              <b>{st.fontPx}px</b> text
            </span>
          </div>
          <p className="muted">Rest your eyes for a few minutes: look at something in the distance.</p>
          <div className="row-btns">
            <button className="btn btn-primary big" onClick={onClose}>
              Done
            </button>
            <a className="btn btn-ghost" href={DHAARA_URL} target="_blank" rel="noopener">
              Open Dhaara
            </a>
          </div>
        </div>
        <NotMedicalNote />
      </div>
    );
  }

  // Pick what to read.
  const subjects = day ? Object.keys(day.items).sort((a, b) => Object.keys(SUBJECTS).indexOf(a) - Object.keys(SUBJECTS).indexOf(b)) : [];
  const actKeys = actsData ? Object.keys(actsData) : [];
  return (
    <div className="screen">
      <header className="page-head">
        <button className="btn btn-small" onClick={onClose}>
          ‹ Back
        </button>
        <h1>{eye}-eye study</h1>
      </header>
      <p className="muted">
        Read Dhaara's case briefs or bare acts with your {eye.toLowerCase()} eye, in large, well-spaced text. The time comes from your
        one-eye settings and counts toward that mode's daily total.
      </p>

      {!protocol ? (
        <div className="card">
          <h2>Set up one-eye mode first</h2>
          <p>Study reading uses the one-eye settings you agreed with your doctor: which eye, how it's covered, and how long each session lasts.</p>
          <button className="btn btn-primary big" onClick={onSetup}>
            Set up one-eye mode
          </button>
        </div>
      ) : resting ? (
        <div className="card danger-card">
          <h2>Rest day</h2>
          <p>You reported double vision, pain or a new visual change today. Please rest and contact your eye doctor before training again.</p>
        </div>
      ) : left <= 0 ? (
        <div className="info-box">You've reached today's maximum one-eye time. Come back tomorrow.</div>
      ) : null}

      <div className="seg" role="tablist">
        <button className={'seg-btn' + (source === 'brief' ? ' on' : '')} role="tab" aria-selected={source === 'brief'} onClick={() => setSource('brief')}>
          Case briefs
        </button>
        <button className={'seg-btn' + (source === 'act' ? ' on' : '')} role="tab" aria-selected={source === 'act'} onClick={() => setSource('act')}>
          Bare acts
        </button>
      </div>

      {err && <div className="warn-box">{err}</div>}

      {source === 'brief' ? (
        <div className="card">
          <label className="field">
            <span>Day</span>
            <select value={date ?? ''} onChange={(e) => setDate(e.target.value)} disabled={!dates.length}>
              {dates.map((d) => (
                <option key={d} value={d}>
                  {new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </option>
              ))}
            </select>
          </label>
          {!day && !err && <p className="muted">Loading briefs…</p>}
          <div className="module-list">
            {subjects.map((k) => {
              const it = day!.items[k]!;
              return (
                <button key={k} className={'module-card' + (subj === k ? ' picked' : '')} aria-pressed={subj === k} onClick={() => setSubj(k)}>
                  <span className="meta">
                    <span className="module-level">{SUBJECTS[k] ?? k}</span>
                    <span className="module-name">{pick(it.h, prefs.lang)}</span>
                    <span className="module-short">
                      {pick(it.court, 'en').split('·')[0]} · {it.qs.length} questions
                    </span>
                  </span>
                  <span className="chev" aria-hidden="true">
                    {subj === k ? '✓' : '›'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="card">
          {!actsData && !err && <p className="muted">Loading bare acts… (about 7 MB the first time)</p>}
          {actsData && (
            <>
              <label className="field">
                <span>Act</span>
                <select
                  value={act}
                  onChange={(e) => {
                    setAct(e.target.value);
                    setSec(undefined);
                  }}
                >
                  {actKeys.map((k) => (
                    <option key={k} value={k}>
                      {actsData[k].name}
                    </option>
                  ))}
                </select>
              </label>
              {actsData[act] && (
                <label className="field">
                  <span>Start at {actsData[act].unit.toLowerCase()}</span>
                  <select value={ready?.source === 'act' ? ready.sec : ''} onChange={(e) => setSec(e.target.value)}>
                    {sectionOrder(actsData[act]).map((s) => (
                      <option key={s} value={s}>
                        {s}. {actsData[act].secs[s].h.slice(0, 60)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <p className="muted">You can carry on to the next {actsData[act]?.unit.toLowerCase() ?? 'section'} as you read.</p>
            </>
          )}
        </div>
      )}

      <div className="card">
        <h2>Text size</h2>
        <div className="size-row">
          <button className="btn" aria-label="Smaller text" disabled={prefs.fontPx <= MIN_PX} onClick={() => onPrefs({ ...prefs, fontPx: prefs.fontPx - 2 })}>
            A−
          </button>
          <div className="size-val">
            <b>{prefs.fontPx}px</b>
            <small>about N{approxN(prefs.fontPx)} print on an iPhone</small>
          </div>
          <button className="btn" aria-label="Larger text" disabled={prefs.fontPx >= MAX_PX} onClick={() => onPrefs({ ...prefs, fontPx: prefs.fontPx + 2 })}>
            A+
          </button>
        </div>
        <p className={'reader-sample theme-' + prefs.theme} style={{ fontSize: prefs.fontPx, lineHeight: prefs.lineHeight, letterSpacing: `${prefs.letterSpacing}em`, wordSpacing: `${prefs.wordSpacing}em` }} data-font={prefs.font}>
          {prefs.lang === 'hi' ? 'निजता और ग्राह्यता अलग प्रश्न हैं।' : 'Privacy and admissibility are different questions.'}
        </p>
        <p className="fine-print">
          Pick a size you can read comfortably for the whole session, not the smallest you can make out. Font, spacing, page colour and
          Hindi are under Aa while you read.
        </p>
      </div>

      <StopWarning />
      <div className="row-btns">
        <button className="btn btn-primary big" disabled={!protocol || !ready || resting || left <= 0} onClick={() => setStage({ s: 'pre' })}>
          {protocol ? `Continue · ${planned} min` : 'Continue'}
        </button>
      </div>
      <NotMedicalNote />
    </div>
  );
}
