import { dayKey } from './stats';
import type { AppData, TrainingMode } from './types';

/** Minutes already done today in a training mode. */
export function minutesToday(data: AppData, mode: TrainingMode): number {
  const today = dayKey(new Date());
  return data.sessions
    .filter((s) => (s.trainingMode ?? 'binocular') === mode && dayKey(s.startedAt) === today)
    .reduce((a, s) => a + s.activeSeconds / 60, 0);
}

/** Minutes left today under the protocol's daily maximum (whole minutes, at least 0). */
export function protocolMinutesLeft(data: AppData, mode: TrainingMode): number {
  if (mode === 'binocular') return data.settings.sessionMinutes;
  const p = data.protocols[mode];
  if (!p) return 0;
  return Math.max(0, Math.floor(p.minutesPerDay - minutesToday(data, mode)));
}

export function reviewOverdue(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return dateStr < dayKey(new Date());
}
