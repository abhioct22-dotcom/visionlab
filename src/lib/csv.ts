import { MODULES } from '../modules';
import type { AppData } from './types';
import { dayKey, minutesByDay } from './stats';

function cell(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(header: string[], rows: unknown[][]): string {
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

export const EXPORT_NOTE =
  'VisionLab export. Experimental exercise data from an uncalibrated phone display; stimulus sizes are screen pixels and contrasts are nominal. These are NOT visual acuity (Snellen/logMAR) measurements. Clinical values are as entered by the user from clinical examinations.';

export function sessionsCsv(d: AppData): string {
  const header = [
    'session_id', 'session_start_local', 'session_end_local', 'session_active_minutes', 'planned_minutes', 'session_mode', 'training_mode', 'trained_eye', 'right_eye_contrast_pct', 'left_eye_contrast_pct', 'fusion_report', 'ended_by',
    'exercise', 'trials', 'correct', 'wrong', 'cant_see_skipped', 'accuracy_pct_of_answered', 'mean_response_ms', 'median_response_ms',
    'start_level', 'end_level', 'max_level', 'final_stimulus_size_px_uncalibrated', 'smallest_correct_size_px_uncalibrated',
    'final_nominal_contrast_pct', 'lowest_correct_nominal_contrast_pct', 'contrast_meaning', 'final_spacing_x_symbol_size', 'reading_wpm', 'last_stimulus_detail',
  ];
  const rows: unknown[][] = [];
  for (const s of d.sessions) {
    if (!s.blocks.length && s.fusionReport) rows.push([s.id, new Date(s.startedAt).toLocaleString(), '', '0', s.plannedMinutes, s.mode, s.trainingMode, s.trainedEye, s.rightEyeContrastPct, s.leftEyeContrastPct, s.fusionReport, s.endedBy]);
    for (const b of s.blocks) {
      const answered = b.correct + b.wrong;
      rows.push([
        s.id, new Date(s.startedAt).toLocaleString(), new Date(s.endedAt).toLocaleString(), (s.activeSeconds / 60).toFixed(1), s.plannedMinutes, s.mode,
        s.trainingMode ?? 'binocular', s.trainedEye, s.rightEyeContrastPct, s.leftEyeContrastPct, s.fusionReport, s.endedBy,
        MODULES[b.module]?.name ?? b.module, b.trials, b.correct, b.wrong, b.skipped, answered ? ((100 * b.correct) / answered).toFixed(0) : '',
        b.meanRtMs, b.medianRtMs, b.startLevel + 1, b.endLevel + 1, b.maxLevel + 1, b.finalSizePx, b.smallestCorrectSizePx,
        b.finalContrastPct, b.lowestCorrectContrastPct, MODULES[b.module]?.contrastLabel ?? 'Target contrast', b.finalSpacing, b.readingWpm, b.finalDetail,
      ]);
    }
  }
  return toCsv(header, rows);
}

export function dailyCsv(d: AppData): string {
  const rows: unknown[][] = [];
  for (const mode of ['binocular', 'monocular', 'dichoptic', 'integration'] as const) {
    const sessions = d.sessions.filter((s) => (s.trainingMode ?? 'binocular') === mode);
    const byDay = minutesByDay(sessions);
    rows.push(...dailyRows(sessions, byDay, mode));
  }
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  return toCsv(['date', 'training_mode', 'active_minutes', 'sessions', 'overall_accuracy_pct'], rows);
}

function dailyRows(sessions: AppData['sessions'], byDay: Map<string, number>, mode: string): unknown[][] {
  return [...byDay.entries()].sort().map(([day, mins]) => {
    const ss = sessions.filter((s) => dayKey(s.startedAt) === day);
    let c = 0;
    let a = 0;
    for (const s of ss) for (const b of s.blocks) { c += b.correct; a += b.correct + b.wrong; }
    return [day, mode, mins.toFixed(1), ss.length, a ? ((100 * c) / a).toFixed(0) : ''];
  });
}

export function symptomsCsv(d: AppData): string {
  const lv = ['none', 'mild', 'moderate', 'severe'];
  return toCsv(
    ['date_time_local', 'context', 'session_id', 'eye_strain', 'headache', 'blurred_vision', 'double_vision', 'eye_pain', 'new_visual_change', 'notes'],
    d.symptoms.map((s) => [
      new Date(s.at).toLocaleString(), s.context, s.sessionId, lv[s.eyeStrain], lv[s.headache], lv[s.blurredVision], lv[s.doubleVision],
      s.pain ? 'yes' : 'no', s.newVisualChange ? 'yes' : 'no', s.notes,
    ]),
  );
}

export function clinicalCsv(d: AppData): string {
  return toCsv(
    ['exam_date', 'examiner_or_clinic', 'bcva_right', 'bcva_left', 'bcva_both', 'acuity_chart', 'rx_right_sphere', 'rx_right_cylinder', 'rx_right_axis', 'rx_right_add',
      'rx_left_sphere', 'rx_left_cylinder', 'rx_left_axis', 'rx_left_add', 'refraction_cycloplegic', 'stereopsis_arcsec', 'stereo_test', 'suppression_assessment', 'eye_alignment', 'diagnosis', 'notes'],
    d.clinical.map((c) => [
      c.date, c.examiner, c.bcvaRight, c.bcvaLeft, c.bcvaBoth, c.acuityChart,
      c.refractionRight.sphere, c.refractionRight.cylinder, c.refractionRight.axis, c.refractionRight.add,
      c.refractionLeft.sphere, c.refractionLeft.cylinder, c.refractionLeft.axis, c.refractionLeft.add,
      c.refractionCycloplegic ? 'yes' : 'no', c.stereopsisArcsec, c.stereoTest, c.suppression, c.alignment, c.diagnosis, c.notes,
    ]),
  );
}

export function protocolsCsv(d: AppData): string {
  const keys = ['trainedEye', 'minutesPerSession', 'minutesPerDay', 'daysPerWeek', 'opticalCorrection', 'occlusionMethod', 'sizeScale', 'minContrastPct', 'minSpacing',
    'equipment', 'redLensEye', 'rightEyeContrastPct', 'leftEyeContrastPct', 'disparityMaxPx', 'disparityMinPx', 'includeFusionCheck', 'clinician', 'advisedOn', 'reviewDate', 'notes'] as const;
  return toCsv(
    ['changed_at_local', 'mode', 'action', ...keys],
    d.protocolHistory.map((h) => {
      const p = (h.protocol ?? {}) as Record<string, unknown>;
      return [new Date(h.at).toLocaleString(), h.mode, h.action, ...keys.map((k) => p[k])];
    }),
  );
}

export function combinedCsv(d: AppData): string {
  return [
    cell(EXPORT_NOTE),
    `Exported,${cell(new Date().toLocaleString())}`,
    '',
    'SECTION: Clinical records (entered by user from clinical examinations)',
    clinicalCsv(d),
    '',
    'SECTION: Training settings history (values entered by the user)',
    protocolsCsv(d),
    '',
    'SECTION: Symptom log',
    symptomsCsv(d),
    '',
    'SECTION: Daily practice summary',
    dailyCsv(d),
    '',
    'SECTION: Exercise results by session',
    sessionsCsv(d),
  ].join('\r\n');
}

/** Saves a file: uses the iOS share sheet when available (works in home-screen mode), else a download link. */
export async function saveFile(name: string, content: string, type = 'text/csv') {
  const blob = new Blob([content], { type: `${type};charset=utf-8` });
  try {
    const file = new File([blob], name, { type });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return;
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
