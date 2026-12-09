import { useState } from 'react';
import type { DichopticProtocol, Eye, IntegrationProtocol, MonocularProtocol, ProtocolMode } from '../lib/types';

type AnyProtocol = MonocularProtocol | DichopticProtocol | IntegrationProtocol;

export const MODE_INFO: Record<ProtocolMode, { title: string; short: string }> = {
  monocular: { title: 'Right-eye training (one eye)', short: 'Cover the stronger eye and do the exercises with the weaker eye. Results are recorded for that eye.' },
  dichoptic: { title: 'Dichoptic games (red-cyan glasses)', short: 'Each eye gets its own image through red-cyan glasses. Tasks need information from both eyes.' },
  integration: { title: 'Binocular integration', short: 'Random-dot depth and a fusion check, with red-cyan glasses.' },
};

const num = (s: string) => (s.trim() === '' || isNaN(Number(s)) ? null : Number(s));

interface Props {
  mode: ProtocolMode;
  existing?: AnyProtocol;
  onSave: (p: AnyProtocol) => void;
  onDisable?: () => void;
  onCancel: () => void;
}

/**
 * Settings for a training mode. The app does not fill in therapy values (time, occlusion, contrast, disparity):
 * the user enters what they and their clinician agreed.
 */
export function ProtocolForm({ mode, existing, onSave, onDisable, onCancel }: Props) {
  const e = existing as Partial<MonocularProtocol & DichopticProtocol & IntegrationProtocol> | undefined;
  const [f, setF] = useState({
    clinician: e?.clinician ?? '',
    advisedOn: e?.advisedOn ?? '',
    reviewDate: e?.reviewDate ?? '',
    opticalCorrection: e?.opticalCorrection ?? '',
    trainedEye: (e?.trainedEye ?? 'right') as Eye,
    minutesPerSession: e?.minutesPerSession?.toString() ?? '',
    minutesPerDay: e?.minutesPerDay?.toString() ?? '',
    daysPerWeek: e?.daysPerWeek ?? '',
    notes: e?.notes ?? '',
    occlusionMethod: e?.occlusionMethod ?? '',
    sizeScale: e?.sizeScale?.toString() ?? '',
    minContrastPct: e?.minContrastPct?.toString() ?? '',
    minSpacing: e?.minSpacing?.toString() ?? '',
    equipment: e?.equipment ?? '',
    redLensEye: (e?.redLensEye ?? '') as Eye | '',
    rightEyeContrastPct: e?.rightEyeContrastPct?.toString() ?? '',
    leftEyeContrastPct: e?.leftEyeContrastPct?.toString() ?? '',
    disparityMaxPx: e?.disparityMaxPx?.toString() ?? '',
    disparityMinPx: e?.disparityMinPx?.toString() ?? '',
    includeFusionCheck: e?.includeFusionCheck ?? true,
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF({ ...f, [k]: v });
  const glasses = mode !== 'monocular';
  const other = f.trainedEye === 'right' ? 'left' : 'right';

  const errors: string[] = [];
  const mps = num(f.minutesPerSession);
  const mpd = num(f.minutesPerDay);
  if (!mps || mps <= 0 || mps > 120) errors.push('Minutes per session (1–120)');
  if (!mpd || mpd <= 0 || mpd > 480) errors.push('Maximum minutes per day');
  if (mps && mpd && mps > mpd) errors.push('Session minutes can’t exceed the daily maximum');
  if (mode === 'monocular' && !f.occlusionMethod.trim()) errors.push('How the other eye is covered');
  const rc = num(f.rightEyeContrastPct);
  const lc = num(f.leftEyeContrastPct);
  const dMax = num(f.disparityMaxPx);
  const dMin = num(f.disparityMinPx);
  if (glasses) {
    if (!f.redLensEye) errors.push('Which eye has the red lens');
    if (rc === null || rc < 1 || rc > 100) errors.push('Right-eye contrast (1–100%)');
    if (lc === null || lc < 1 || lc > 100) errors.push('Left-eye contrast (1–100%)');
  }
  if (mode === 'integration') {
    if (dMax === null || dMax < 2 || dMax > 60) errors.push('Largest depth step (2–60 px)');
    if (dMin === null || dMin < 2 || (dMax !== null && dMin > dMax)) errors.push('Smallest depth step (2 px up to the largest)');
  }

  const save = () => {
    const base = {
      clinician: f.clinician.trim(),
      advisedOn: f.advisedOn.trim(),
      reviewDate: f.reviewDate.trim(),
      opticalCorrection: f.opticalCorrection.trim(),
      trainedEye: f.trainedEye,
      minutesPerSession: mps!,
      minutesPerDay: mpd!,
      daysPerWeek: f.daysPerWeek.trim(),
      notes: f.notes.trim(),
      savedAt: new Date().toISOString(),
    };
    if (mode === 'monocular') {
      onSave({ ...base, occlusionMethod: f.occlusionMethod.trim(), sizeScale: num(f.sizeScale), minContrastPct: num(f.minContrastPct), minSpacing: num(f.minSpacing) });
    } else {
      const g = { ...base, equipment: f.equipment.trim(), redLensEye: f.redLensEye as Eye, rightEyeContrastPct: rc!, leftEyeContrastPct: lc! };
      if (mode === 'dichoptic') onSave(g);
      else onSave({ ...g, disparityMaxPx: dMax!, disparityMinPx: dMin!, includeFusionCheck: f.includeFusionCheck });
    }
  };

  const field = ({ k, label, ph, im }: { k: keyof typeof f; label: string; ph?: string; im?: 'decimal' | 'numeric' }) => (
    <label className="field">
      <span>{label}</span>
      <input value={String(f[k])} placeholder={ph} inputMode={im} onChange={(ev) => set(k, ev.target.value)} />
    </label>
  );
  const eyeSeg = ({ k, label }: { k: 'trainedEye' | 'redLensEye'; label: string }) => (
    <fieldset className="rating">
      <legend>{label}</legend>
      <div className="seg">
        {(['right', 'left'] as Eye[]).map((eye) => (
          <button type="button" key={eye} className={'seg-btn' + (f[k] === eye ? ' on' : '')} aria-pressed={f[k] === eye} onClick={() => set(k, eye)}>
            {eye === 'right' ? 'Right eye' : 'Left eye'}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="screen">
      <div className="card">
        <h2>{MODE_INFO[mode].title}: settings</h2>
        <p className="muted">
          {MODE_INFO[mode].short} Enter the values you and your eye doctor agreed. VisionLab does not suggest therapy times
          or contrasts.
        </p>
        {eyeSeg({ k: "trainedEye", label: "Eye being trained (weaker eye)" })}
        {field({ k: "minutesPerSession", label: "Minutes per session", im: "numeric" })}
        {field({ k: "minutesPerDay", label: "Maximum minutes per day", im: "numeric" })}
        {field({ k: "daysPerWeek", label: "Days per week (optional)" })}
        {field({ k: "opticalCorrection", label: "Glasses / lenses to wear (optional)", ph: "e.g. full prescription glasses" })}
        {mode === 'monocular' && (
          <>
            {field({ k: 'occlusionMethod', label: `How the ${other} eye is covered`, ph: `e.g. adhesive patch over ${other} eye` })}
            <h3>Stimulus adjustments (optional)</h3>
            <p className="muted">Leave blank to use the normal adaptive range.</p>
            {field({ k: "sizeScale", label: "Size multiplier (e.g. 1.5 makes everything 50% larger)", im: "decimal" })}
            {field({ k: "minContrastPct", label: "Lowest contrast allowed (%)", im: "decimal" })}
            {field({ k: "minSpacing", label: "Closest spacing allowed in crowding (× symbol size)", im: "decimal" })}
          </>
        )}
        {glasses && (
          <>
            {field({ k: "equipment", label: "Glasses / equipment (optional)", ph: "e.g. red-cyan anaglyph glasses over spectacles" })}
            {eyeSeg({ k: "redLensEye", label: "Which eye has the RED lens?" })}
            {field({ k: "rightEyeContrastPct", label: "Right-eye image contrast (%)", im: "decimal" })}
            {field({ k: "leftEyeContrastPct", label: "Left-eye image contrast (%)", im: "decimal" })}
          </>
        )}
        {mode === 'integration' && (
          <>
            {field({ k: "disparityMaxPx", label: "Largest (easiest) depth step, screen px", im: "numeric" })}
            {field({ k: "disparityMinPx", label: "Smallest (hardest) depth step, screen px", im: "numeric" })}
            <label className="toggle-row">
              <input type="checkbox" checked={f.includeFusionCheck} onChange={(ev) => set('includeFusionCheck', ev.target.checked)} />
              <span>Start each session with the fusion check</span>
            </label>
          </>
        )}
        <h3>Clinician details (optional)</h3>
        {field({ k: "clinician", label: "Doctor / clinic" })}
        {field({ k: "advisedOn", label: "Date advised", ph: "YYYY-MM-DD" })}
        {field({ k: "reviewDate", label: "Review date", ph: "YYYY-MM-DD" })}
        <label className="field">
          <span>Notes</span>
          <textarea rows={2} value={f.notes} onChange={(ev) => set('notes', ev.target.value)} />
        </label>
        {errors.length > 0 && (
          <div className="info-box">
            Still needed: {errors.join(' · ')}
          </div>
        )}
        <div className="row-btns">
          <button className="btn btn-primary big" disabled={errors.length > 0} onClick={save}>
            Save settings
          </button>
          <button className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          {onDisable && (
            <button className="btn btn-danger" onClick={onDisable}>
              Turn this mode off
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProtocolSummary({ mode, p }: { mode: ProtocolMode; p: AnyProtocol }) {
  const x = p as Partial<MonocularProtocol & DichopticProtocol & IntegrationProtocol>;
  const rows: [string, string | undefined][] = [
    ['Trained eye', p.trainedEye],
    ['Per session', `${p.minutesPerSession} min`],
    ['Per day (max)', `${p.minutesPerDay} min`],
    ['Days / week', p.daysPerWeek],
    ['Correction', p.opticalCorrection],
    ['Occlusion', x.occlusionMethod],
    ['Size ×', x.sizeScale != null ? String(x.sizeScale) : undefined],
    ['Min contrast', x.minContrastPct != null ? `${x.minContrastPct}%` : undefined],
    ['Min spacing', x.minSpacing != null ? `${x.minSpacing}×` : undefined],
    ['Equipment', x.equipment],
    ['Red lens', x.redLensEye ? `${x.redLensEye} eye` : undefined],
    ['Right-eye contrast', x.rightEyeContrastPct != null ? `${x.rightEyeContrastPct}%` : undefined],
    ['Left-eye contrast', x.leftEyeContrastPct != null ? `${x.leftEyeContrastPct}%` : undefined],
    ['Depth steps', x.disparityMaxPx != null ? `${x.disparityMaxPx} → ${x.disparityMinPx} px` : undefined],
    ['Fusion check', mode === 'integration' ? (x.includeFusionCheck ? 'yes' : 'no') : undefined],
    ['Doctor', p.clinician],
    ['Advised', p.advisedOn],
    ['Review', p.reviewDate],
  ];
  return (
    <dl className="kv">
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k} style={{ display: 'contents' }}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  );
}
