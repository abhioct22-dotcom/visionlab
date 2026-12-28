import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pick, sentences, wordCount, type Block, type BriefQuestion, type Pair } from '../lib/dhaara';
import type { ReaderLang, ReaderPrefs, SessionEnd } from '../lib/types';

export const DEFAULT_READER: ReaderPrefs = {
  fontPx: 26,
  font: 'atkinson',
  lineHeight: 1.9,
  letterSpacing: 0.03,
  wordSpacing: 0.1,
  theme: 'paper',
  guide: true,
  lang: 'en',
};

const FONTS: Record<ReaderPrefs['font'], string> = {
  atkinson: "'Atkinson Hyperlegible', 'Kohinoor Devanagari', 'Noto Sans Devanagari', sans-serif",
  serif: "'Source Serif 4', Georgia, 'Kohinoor Devanagari', serif",
  sans: "'Inter Variable', -apple-system, 'Kohinoor Devanagari', sans-serif",
};
const SPACING = [
  { label: 'Normal', lineHeight: 1.6, letterSpacing: 0, wordSpacing: 0 },
  { label: 'Wide', lineHeight: 1.9, letterSpacing: 0.03, wordSpacing: 0.1 },
  { label: 'Wider', lineHeight: 2.2, letterSpacing: 0.06, wordSpacing: 0.2 },
];
export const MIN_PX = 16;
export const MAX_PX = 48;

/**
 * Rough print-size equivalent on an iPhone held at reading distance (about 163 CSS px per inch,
 * 1 point = 0.353 mm). A guide to the text size only; it says nothing about how well anyone sees.
 */
export function approxN(px: number): number {
  return Math.round((px * (25.4 / 163)) / 0.3528);
}

export interface ReaderResult {
  endedBy: SessionEnd;
  startedAt: string;
  activeSeconds: number;
  words: number;
  pagesRead: number;
  quizCorrect: number;
  quizTotal: number;
  lang: ReaderLang;
}

interface Props {
  title: string;
  modeLabel: string;
  plannedMinutes: number;
  checkInMinutes: number;
  reduceMotion: boolean;
  prefs: ReaderPrefs;
  onPrefs: (p: ReaderPrefs) => void;
  /** Whether the content has a Hindi version. */
  bilingual: boolean;
  /** Page i of the reading, or null past the end. */
  getPage: (i: number, lang: ReaderLang) => Block[] | null;
  pageLabel?: (i: number) => string;
  nextLabel?: string;
  quiz: BriefQuestion[];
  reflect?: Pair;
  onEnd: (r: ReaderResult) => void;
}

interface Unit {
  block: number;
  text: string;
}

export function StudyReader(props: Props) {
  const { prefs, onPrefs, plannedMinutes, checkInMinutes, quiz, getPage } = props;
  const lang: ReaderLang = props.bilingual ? prefs.lang : 'en';
  const [page, setPage] = useState(0);
  const [cur, setCur] = useState(0);
  const [phase, setPhase] = useState<'read' | 'quiz' | 'reflect'>('read');
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);
  const [paused, setPaused] = useState(false);
  const [panel, setPanel] = useState(false);
  const [checkIn, setCheckIn] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [activeMs, setActiveMs] = useState(0);
  const startedAt = useRef(new Date().toISOString());
  const lastCheck = useRef(0);
  const ended = useRef(false);
  const pagesSeen = useRef(new Set<number>([0]));
  const bodyRef = useRef<HTMLDivElement>(null);

  const blocks = useMemo(() => getPage(page, lang) ?? [], [getPage, page, lang]);
  const hasNextPage = useMemo(() => getPage(page + 1, lang) !== null, [getPage, page, lang]);
  const units = useMemo(() => {
    const u: Unit[] = [];
    blocks.forEach((b, i) => {
      if (b.kind === 'para') for (const s of sentences(b.text)) u.push({ block: i, text: s });
      else u.push({ block: i, text: b.text });
    });
    return u;
  }, [blocks]);

  const plannedMs = plannedMinutes * 60000;
  const running = !paused && !checkIn && !timeUp && !panel;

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

  useEffect(() => {
    const onVis = () => document.hidden && setPaused(true);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (activeMs >= plannedMs) setTimeUp(true);
    else if (checkInMinutes && activeMs - lastCheck.current >= checkInMinutes * 60000) {
      lastCheck.current = activeMs;
      setCheckIn(true);
    }
  }, [activeMs, plannedMs, checkInMinutes]);

  // Keep the highlighted sentence in view.
  useEffect(() => {
    if (!prefs.guide || phase !== 'read') return;
    const el = bodyRef.current?.querySelector(`[data-u="${cur}"]`);
    el?.scrollIntoView({ block: 'center', behavior: props.reduceMotion ? 'auto' : 'smooth' });
  }, [cur, prefs.guide, phase, page, props.reduceMotion]);

  const finish = useCallback(
    (endedBy: SessionEnd) => {
      if (ended.current) return;
      ended.current = true;
      let words = 0;
      for (const p of pagesSeen.current) words += wordCount(getPage(p, lang) ?? []);
      const quizCorrect = answers.filter((a, i) => a !== undefined && a === quiz[i]?.answer).length;
      props.onEnd({
        endedBy,
        startedAt: startedAt.current,
        activeSeconds: Math.round(activeMs / 1000),
        words,
        pagesRead: pagesSeen.current.size,
        quizCorrect,
        quizTotal: answers.filter((a) => a !== undefined).length,
        lang,
      });
    },
    [activeMs, answers, getPage, lang, props, quiz],
  );

  const goPage = (i: number) => {
    pagesSeen.current.add(i);
    setPage(i);
    setCur(0);
    window.scrollTo(0, 0);
  };
  const toQuizOrEnd = () => {
    if (quiz.length) setPhase('quiz');
    else if (props.reflect) setPhase('reflect');
    else finish('completed');
    window.scrollTo(0, 0);
  };

  const remaining = Math.max(0, plannedMs - activeMs);
  const clock = `${Math.floor(remaining / 60000)}:${Math.floor((remaining % 60000) / 1000).toString().padStart(2, '0')}`;
  const spacingIdx = SPACING.findIndex((s) => s.lineHeight === prefs.lineHeight);
  const textStyle = {
    fontSize: prefs.fontPx,
    fontFamily: FONTS[prefs.font],
    lineHeight: prefs.lineHeight,
    letterSpacing: `${prefs.letterSpacing}em`,
    wordSpacing: `${prefs.wordSpacing}em`,
  };
  const atEnd = cur >= units.length - 1;

  const reading = (
    <div className={'reader-text' + (prefs.guide ? ' guided' : '')} style={textStyle} ref={bodyRef} lang={lang === 'hi' ? 'hi' : 'en'}>
      {props.pageLabel && <p className="reader-page">{props.pageLabel(page)}</p>}
      {blocks.map((b, bi) => {
        const own = units.map((u, ui) => ({ u, ui })).filter(({ u }) => u.block === bi);
        const Tag = b.kind === 'title' ? 'h2' : b.kind === 'heading' ? 'h3' : 'p';
        return (
          <Tag key={bi} className={'r-' + b.kind}>
            {own.map(({ u, ui }) => (
                <span key={ui} data-u={ui} className={'r-s' + (prefs.guide ? (ui === cur ? ' on' : ' off') : '')} onClick={() => prefs.guide && setCur(ui)}>
                  {u.text}{' '}
                </span>
            ))}
          </Tag>
        );
      })}
    </div>
  );

  const q = quiz[qi];
  const a = answers[qi];
  const quizView = q && (
    <div className="reader-text quiz" style={textStyle}>
      <p className="reader-page">
        {lang === 'hi' ? 'प्रश्न' : 'Question'} {qi + 1}/{quiz.length}
      </p>
      <h3 className="r-heading">{pick(q.q, lang)}</h3>
      <div className="choice-col">
        {q.options.map((o, i) => (
          <button
            key={i}
            className={'btn reader-opt' + (a === undefined ? '' : i === q.answer ? ' ok' : i === a ? ' no' : ' dim')}
            disabled={a !== undefined}
            onClick={() => setAnswers((arr) => Object.assign([...arr], { [qi]: i }))}
          >
            {pick(o, lang)}
          </button>
        ))}
      </div>
      {a !== undefined && (
        <p className="r-para reader-explain">
          <b>{a === q.answer ? (lang === 'hi' ? 'सही। ' : 'Correct. ') : lang === 'hi' ? 'सही उत्तर ऊपर हरे में है। ' : 'The right answer is in green. '}</b>
          {pick(q.explain, lang)}
        </p>
      )}
    </div>
  );

  return (
    <div className={'session reader theme-' + prefs.theme}>
      <header className="session-bar">
        <button className="btn btn-stop" onClick={() => finish('stopped')} aria-label="Stop session now">
          ■ STOP
        </button>
        <div className="session-meta" aria-live="polite">
          <div className="session-title">
            {props.modeLabel} · {props.title}
          </div>
          <div className="session-sub">{clock} left</div>
        </div>
        <button className="btn btn-small" onClick={() => setPanel(true)} aria-label="Text size and style">
          Aa
        </button>
        <button className="btn btn-small" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
          {paused ? '▶' : '❚❚'}
        </button>
      </header>

      <main className="reader-body">
        {paused ? (
          <div className="card center">
            <h2>Paused</h2>
            <p>Rest your eyes. Look at something far away for a while.</p>
            <button className="btn btn-primary big" onClick={() => setPaused(false)}>
              Resume
            </button>
          </div>
        ) : phase === 'read' ? (
          reading
        ) : phase === 'quiz' ? (
          quizView
        ) : (
          <div className="reader-text quiz" style={textStyle}>
            <p className="reader-page">{lang === 'hi' ? 'सोचिए' : 'Think it through'}</p>
            <h3 className="r-heading">{pick(props.reflect, lang)}</h3>
            <p className="r-para">{lang === 'hi' ? 'मन में उत्तर की रूपरेखा बनाइए। लिखना ज़रूरी नहीं।' : 'Outline an answer in your head. No need to write it down.'}</p>
          </div>
        )}
      </main>

      <footer className="session-foot reader-foot">
        {phase === 'read' && prefs.guide && (
          <>
            <button className="btn reader-nav" disabled={cur === 0} onClick={() => setCur((c) => Math.max(0, c - 1))} aria-label="Previous sentence">
              ‹
            </button>
            {!atEnd ? (
              <button className="btn btn-primary reader-nav grow" onClick={() => setCur((c) => Math.min(units.length - 1, c + 1))}>
                Next ›
              </button>
            ) : hasNextPage ? (
              <button className="btn btn-primary reader-nav grow" onClick={() => goPage(page + 1)}>
                {props.nextLabel ?? 'Next'} ›
              </button>
            ) : (
              <button className="btn btn-primary reader-nav grow" onClick={toQuizOrEnd}>
                {quiz.length ? 'Questions ›' : 'Finish'}
              </button>
            )}
          </>
        )}
        {phase === 'read' && !prefs.guide && (
          <>
            {hasNextPage && (
              <button className="btn reader-nav grow" onClick={() => goPage(page + 1)}>
                {props.nextLabel ?? 'Next'} ›
              </button>
            )}
            <button className="btn btn-primary reader-nav grow" onClick={toQuizOrEnd}>
              {quiz.length ? 'Questions ›' : 'Finish'}
            </button>
          </>
        )}
        {phase === 'quiz' && (
          <button
            className="btn btn-primary reader-nav grow"
            disabled={a === undefined}
            onClick={() => {
              if (qi < quiz.length - 1) setQi(qi + 1);
              else if (props.reflect) setPhase('reflect');
              else finish('completed');
              window.scrollTo(0, 0);
            }}
          >
            {qi < quiz.length - 1 ? 'Next question ›' : props.reflect ? 'One more ›' : 'Finish'}
          </button>
        )}
        {phase === 'reflect' && (
          <button className="btn btn-primary reader-nav grow" onClick={() => finish('completed')}>
            Finish
          </button>
        )}
      </footer>

      {panel && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rp-title" onClick={(e) => e.target === e.currentTarget && setPanel(false)}>
          <div className="card reader-panel">
            <h2 id="rp-title">Text</h2>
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
            <p className="reader-sample" style={textStyle}>
              The court held that privacy and admissibility are separate questions.
            </p>
            <fieldset className="rating">
              <legend>Font</legend>
              <div className="seg">
                {(
                  [
                    ['atkinson', 'Hyperlegible'],
                    ['serif', 'Serif'],
                    ['sans', 'Sans'],
                  ] as const
                ).map(([f, l]) => (
                  <button key={f} type="button" className={'seg-btn' + (prefs.font === f ? ' on' : '')} onClick={() => onPrefs({ ...prefs, font: f })}>
                    {l}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="rating">
              <legend>Spacing</legend>
              <div className="seg">
                {SPACING.map((s, i) => (
                  <button
                    key={s.label}
                    type="button"
                    className={'seg-btn' + (spacingIdx === i ? ' on' : '')}
                    onClick={() => onPrefs({ ...prefs, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, wordSpacing: s.wordSpacing })}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="rating">
              <legend>Page</legend>
              <div className="seg">
                {(
                  [
                    ['paper', 'Paper'],
                    ['night', 'Night'],
                    ['contrast', 'High contrast'],
                  ] as const
                ).map(([t, l]) => (
                  <button key={t} type="button" className={'seg-btn' + (prefs.theme === t ? ' on' : '')} onClick={() => onPrefs({ ...prefs, theme: t })}>
                    {l}
                  </button>
                ))}
              </div>
            </fieldset>
            {props.bilingual && (
              <fieldset className="rating">
                <legend>Language</legend>
                <div className="seg">
                  <button type="button" className={'seg-btn' + (prefs.lang === 'en' ? ' on' : '')} onClick={() => onPrefs({ ...prefs, lang: 'en' })}>
                    English
                  </button>
                  <button type="button" className={'seg-btn' + (prefs.lang === 'hi' ? ' on' : '')} onClick={() => onPrefs({ ...prefs, lang: 'hi' })}>
                    हिन्दी
                  </button>
                </div>
              </fieldset>
            )}
            <label className="toggle-row">
              <input type="checkbox" checked={prefs.guide} onChange={(e) => onPrefs({ ...prefs, guide: e.target.checked })} />
              <span>Sentence guide: highlight one sentence at a time and dim the rest</span>
            </label>
            <button className="btn btn-primary big" onClick={() => setPanel(false)}>
              Done
            </button>
          </div>
        </div>
      )}

      {checkIn && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ci-title">
          <div className="card">
            <h2 id="ci-title">Comfort check</h2>
            <p>How do your eyes feel right now?</p>
            <div className="choice-col">
              <button className="btn btn-choice" onClick={() => setCheckIn(false)}>
                Comfortable, continue
              </button>
              <button
                className="btn btn-choice"
                onClick={() => {
                  setCheckIn(false);
                  setPaused(true);
                  onPrefs({ ...prefs, fontPx: Math.min(MAX_PX, prefs.fontPx + 4) });
                }}
              >
                A bit tired: pause and make the text bigger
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

      {timeUp && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="tu-title">
          <div className="card">
            <h2 id="tu-title">Time is up</h2>
            <p>You've reached the session length you set. Well done. Rest your eyes now.</p>
            <button className="btn btn-primary big" onClick={() => finish('completed')}>
              Finish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
