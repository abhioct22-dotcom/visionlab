import type { BlockSummary, ModuleId, SessionRecord, SymptomEntry, TrialResult } from './types';

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function mean(xs: number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

export function summariseBlock(
  module: ModuleId,
  results: TrialResult[],
  startLevel: number,
  endLevel: number,
  maxLevel: number,
): BlockSummary {
  const answered = results.filter((r) => r.correct !== null);
  const correct = results.filter((r) => r.correct === true);
  const rts = answered.map((r) => r.rtMs);
  const last = results[results.length - 1];
  const sizes = correct.map((r) => r.stimulus.sizePx);
  const contrasts = correct.map((r) => r.stimulus.contrastPct);
  const wpms = results.map((r) => r.stimulus.wpm).filter((w): w is number => typeof w === 'number');
  return {
    module,
    trials: results.length,
    correct: correct.length,
    wrong: answered.length - correct.length,
    skipped: results.length - answered.length,
    meanRtMs: rts.length ? Math.round(mean(rts)!) : null,
    medianRtMs: rts.length ? Math.round(median(rts)!) : null,
    startLevel,
    endLevel,
    maxLevel,
    smallestCorrectSizePx: sizes.length ? Math.min(...sizes) : null,
    finalSizePx: last?.stimulus.sizePx ?? 0,
    lowestCorrectContrastPct: contrasts.length ? Math.min(...contrasts) : null,
    finalContrastPct: last?.stimulus.contrastPct ?? 100,
    finalSpacing: last?.stimulus.spacing ?? null,
    finalDetail: last?.stimulus.detail,
    readingWpm: wpms.length ? Math.round(mean(wpms)!) : null,
  };
}

/** Local calendar day key, YYYY-MM-DD. */
export function dayKey(d: Date | string): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${day}`;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function minutesByDay(sessions: SessionRecord[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sessions) {
    const k = dayKey(s.startedAt);
    m.set(k, (m.get(k) ?? 0) + s.activeSeconds / 60);
  }
  return m;
}

/** Consecutive days with at least one minute of practice, ending today (or yesterday if not yet practised today). */
export function streak(sessions: SessionRecord[], today = new Date()): number {
  const days = minutesByDay(sessions);
  const practised = (d: Date) => (days.get(dayKey(d)) ?? 0) >= 1;
  let cursor = practised(today) ? today : addDays(today, -1);
  let n = 0;
  while (practised(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export interface PeriodStats {
  label: string;
  minutes: number;
  sessions: number;
  trials: number;
  accuracy: number | null;
  meanRtMs: number | null;
}

function periodOf(sessions: SessionRecord[], label: string, module?: ModuleId): PeriodStats {
  let trials = 0;
  let correct = 0;
  let answered = 0;
  const rts: number[] = [];
  for (const s of sessions) {
    for (const b of s.blocks) {
      if (module && b.module !== module) continue;
      trials += b.trials;
      correct += b.correct;
      answered += b.correct + b.wrong;
      if (b.meanRtMs != null) for (let i = 0; i < b.correct + b.wrong; i++) rts.push(b.meanRtMs);
    }
  }
  return {
    label,
    minutes: sessions.reduce((a, s) => a + s.activeSeconds / 60, 0),
    sessions: sessions.length,
    trials,
    accuracy: answered ? correct / answered : null,
    meanRtMs: rts.length ? Math.round(mean(rts)!) : null,
  };
}

/** Monday-start week key. */
export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (x.getDay() + 6) % 7;
  return addDays(x, -dow);
}

export function weekly(sessions: SessionRecord[], weeks: number, module?: ModuleId): PeriodStats[] {
  const now = weekStart(new Date());
  const out: PeriodStats[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(now, -7 * i);
    const end = addDays(start, 7);
    const ss = sessions.filter((s) => {
      const t = new Date(s.startedAt);
      return t >= start && t < end;
    });
    out.push(periodOf(ss, `Wk of ${start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`, module));
  }
  return out;
}

export function monthly(sessions: SessionRecord[], months: number, module?: ModuleId): PeriodStats[] {
  const now = new Date();
  const out: PeriodStats[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const ss = sessions.filter((s) => {
      const t = new Date(s.startedAt);
      return t >= start && t < end;
    });
    out.push(periodOf(ss, start.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }), module));
  }
  return out;
}

export function moduleTotals(sessions: SessionRecord[], module: ModuleId) {
  return periodOf(sessions, module, module);
}

export function blocksFor(sessions: SessionRecord[], module: ModuleId) {
  const out: { at: string; block: BlockSummary }[] = [];
  for (const s of sessions) for (const b of s.blocks) if (b.module === module) out.push({ at: s.startedAt, block: b });
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

export function hasRedFlag(s: Pick<SymptomEntry, 'doubleVision' | 'pain' | 'newVisualChange'>): boolean {
  return s.doubleVision > 0 || s.pain || s.newVisualChange;
}
