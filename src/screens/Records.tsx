import { useState } from 'react';
import { SymptomForm } from '../components/SymptomForm';
import { clinicalCsv, combinedCsv, dailyCsv, saveFile, sessionsCsv, symptomsCsv } from '../lib/csv';
import { hasRedFlag } from '../lib/stats';
import { uid } from '../lib/storage';
import { MODE_INFO, ProtocolSummary } from './ProtocolForm';
import type { AppData, ClinicalRecord, ProtocolMode, RefractionEntry, SymptomEntry } from '../lib/types';

const emptyRx: RefractionEntry = { sphere: '', cylinder: '', axis: '', add: '' };
const emptyRecord = (): ClinicalRecord => ({
  id: uid(),
  date: new Date().toISOString().slice(0, 10),
  examiner: '',
  bcvaRight: '',
  bcvaLeft: '',
  bcvaBoth: '',
  acuityChart: '',
  refractionRight: { ...emptyRx },
  refractionLeft: { ...emptyRx },
  refractionCycloplegic: false,
  stereopsisArcsec: '',
  stereoTest: '',
  suppression: '',
  alignment: '',
  diagnosis: '',
  notes: '',
});

interface Props {
  data: AppData;
  onSaveClinical: (r: ClinicalRecord) => void;
  onDeleteClinical: (id: string) => void;
  onAddSymptom: (s: SymptomEntry) => void;
}

function Field({ label, value, onChange, placeholder, inputMode }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; inputMode?: 'decimal' | 'numeric' | 'text' }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} placeholder={placeholder} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function RxFields({ label, rx, onChange }: { label: string; rx: RefractionEntry; onChange: (rx: RefractionEntry) => void }) {
  return (
    <fieldset className="rx">
      <legend>{label}</legend>
      <div className="rx-grid">
        <Field label="Sphere (D)" value={rx.sphere} placeholder="+6.00" onChange={(v) => onChange({ ...rx, sphere: v })} />
        <Field label="Cylinder (D)" value={rx.cylinder} placeholder="-0.75" onChange={(v) => onChange({ ...rx, cylinder: v })} />
        <Field label="Axis (°)" value={rx.axis} placeholder="90" inputMode="numeric" onChange={(v) => onChange({ ...rx, axis: v })} />
        <Field label="Add (D)" value={rx.add} placeholder="" onChange={(v) => onChange({ ...rx, add: v })} />
      </div>
    </fieldset>
  );
}

export function Records({ data, onSaveClinical, onDeleteClinical, onAddSymptom }: Props) {
  const [editing, setEditing] = useState<ClinicalRecord | null>(null);
  const [logging, setLogging] = useState(false);
  const [flagNote, setFlagNote] = useState(false);
  const stamp = new Date().toISOString().slice(0, 10);
  const set = (patch: Partial<ClinicalRecord>) => editing && setEditing({ ...editing, ...patch });

  return (
    <div className="screen">
      <header className="page-head">
        <h1>Records</h1>
      </header>

      <div className="card">
        <div className="card-head">
          <h2>Clinical records</h2>
          {!editing && (
            <button className="btn btn-small" onClick={() => setEditing(emptyRecord())}>
              + Add exam
            </button>
          )}
        </div>
        <p className="muted">
          Enter values exactly as recorded by your optometrist or ophthalmologist. VisionLab never calculates these from
          exercise results.
        </p>
        {editing && (
          <form
            className="clinical-form"
            onSubmit={(e) => {
              e.preventDefault();
              onSaveClinical(editing);
              setEditing(null);
            }}
          >
            <Field label="Exam date" value={editing.date} onChange={(v) => set({ date: v })} placeholder="YYYY-MM-DD" />
            <Field label="Examiner / clinic" value={editing.examiner} onChange={(v) => set({ examiner: v })} />
            <fieldset className="rx">
              <legend>Best-corrected visual acuity (clinical)</legend>
              <div className="rx-grid">
                <Field label="Right eye" value={editing.bcvaRight} placeholder="e.g. 6/36" onChange={(v) => set({ bcvaRight: v })} />
                <Field label="Left eye" value={editing.bcvaLeft} placeholder="e.g. 6/6" onChange={(v) => set({ bcvaLeft: v })} />
                <Field label="Both eyes" value={editing.bcvaBoth} onChange={(v) => set({ bcvaBoth: v })} />
                <Field label="Chart used" value={editing.acuityChart} placeholder="Snellen / ETDRS" onChange={(v) => set({ acuityChart: v })} />
              </div>
            </fieldset>
            <RxFields label="Refraction: right eye" rx={editing.refractionRight} onChange={(rx) => set({ refractionRight: rx })} />
            <RxFields label="Refraction: left eye" rx={editing.refractionLeft} onChange={(rx) => set({ refractionLeft: rx })} />
            <label className="toggle-row">
              <input type="checkbox" checked={!!editing.refractionCycloplegic} onChange={(e) => set({ refractionCycloplegic: e.target.checked })} />
              <span>Cycloplegic refraction (measured after dilating drops)</span>
            </label>
            <Field label="Suppression assessment (test and result)" value={editing.suppression ?? ''} placeholder="e.g. Worth 4-dot: right eye suppressed at near" onChange={(v) => set({ suppression: v })} />
            <Field label="Eye alignment (cover test / deviation)" value={editing.alignment ?? ''} placeholder="e.g. orthophoric, or 6Δ esotropia" onChange={(v) => set({ alignment: v })} />
            <fieldset className="rx">
              <legend>Stereopsis</legend>
              <div className="rx-grid">
                <Field label="Stereo acuity (arcsec)" value={editing.stereopsisArcsec} inputMode="numeric" placeholder="e.g. 400 or nil" onChange={(v) => set({ stereopsisArcsec: v })} />
                <Field label="Test used" value={editing.stereoTest} placeholder="Titmus / TNO / Randot" onChange={(v) => set({ stereoTest: v })} />
              </div>
            </fieldset>
            <Field label="Diagnosis (as given by clinician)" value={editing.diagnosis} onChange={(v) => set({ diagnosis: v })} />
            <label className="field">
              <span>Notes / clinician instructions</span>
              <textarea rows={3} value={editing.notes} onChange={(e) => set({ notes: e.target.value })} />
            </label>
            <div className="row-btns">
              <button className="btn btn-primary" type="submit">
                Save record
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </form>
        )}
        {!editing &&
          [...data.clinical]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((c) => (
              <div key={c.id} className="record">
                <div className="record-head">
                  <strong>{c.date}</strong> {c.examiner && <span className="muted">· {c.examiner}</span>}
                </div>
                <div className="record-body">
                  BCVA R {c.bcvaRight || '–'} · L {c.bcvaLeft || '–'}
                  {c.bcvaBoth && ` · both ${c.bcvaBoth}`}
                  {c.acuityChart && ` (${c.acuityChart})`}
                  <br />
                  Rx R {[c.refractionRight.sphere, c.refractionRight.cylinder && `${c.refractionRight.cylinder} × ${c.refractionRight.axis}`].filter(Boolean).join(' ') || '–'} · L{' '}
                  {[c.refractionLeft.sphere, c.refractionLeft.cylinder && `${c.refractionLeft.cylinder} × ${c.refractionLeft.axis}`].filter(Boolean).join(' ') || '–'}
                  <br />
                  {c.refractionCycloplegic ? ' (cycloplegic)' : ''}
                  <br />
                  Stereo {c.stereopsisArcsec || '–'}
                  {c.stereopsisArcsec && /^\d+$/.test(c.stereopsisArcsec) ? '″' : ''} {c.stereoTest && `(${c.stereoTest})`}
                  {c.suppression && (
                    <>
                      <br />
                      Suppression: {c.suppression}
                    </>
                  )}
                  {c.alignment && (
                    <>
                      <br />
                      Alignment: {c.alignment}
                    </>
                  )}
                  {c.diagnosis && (
                    <>
                      <br />
                      {c.diagnosis}
                    </>
                  )}
                </div>
                <div className="row-btns">
                  <button className="btn btn-small" onClick={() => setEditing({ ...emptyRecord(), ...c })}>
                    Edit
                  </button>
                  <button
                    className="btn btn-small btn-ghost"
                    onClick={() => {
                      if (confirm('Delete this clinical record?')) onDeleteClinical(c.id);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
      </div>

      {logging ? (
        <SymptomForm
          title="Log how your eyes feel"
          submitLabel="Save entry"
          onSkip={() => setLogging(false)}
          skipLabel="Cancel"
          onSubmit={(s) => {
            onAddSymptom({ ...s, id: uid(), at: new Date().toISOString(), context: 'manual' });
            setLogging(false);
            setFlagNote(hasRedFlag(s));
          }}
        />
      ) : (
        <div className="card">
          <h2>Symptom log</h2>
          <p className="muted">Record eye strain, headache, blurred or double vision at any time, not just after sessions.</p>
          {flagNote && (
            <div className="warn-box">
              You recorded double vision, pain or a new visual change. Please rest and contact your eye clinician. Seek urgent
              care if it was sudden or severe.
            </div>
          )}
          <button className="btn btn-primary" onClick={() => setLogging(true)}>
            + New symptom entry
          </button>
        </div>
      )}

      <div className="card">
        <h2>Treatment settings</h2>
        <p className="muted">The settings in use for each training mode. Change them in Settings → Training modes. Every change is kept in the export.</p>
        {(['monocular', 'dichoptic', 'integration'] as ProtocolMode[]).map((m) => {
          const p = data.protocols[m];
          return (
            <div key={m} className="record">
              <div className="record-head">
                <strong>{MODE_INFO[m].title}</strong>
              </div>
              {p ? <ProtocolSummary mode={m} p={p} /> : <p className="muted">Not set up.</p>}
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2>Export for your eye clinician</h2>
        <p className="muted">
          CSV files open in Excel, Numbers or Google Sheets. The combined file includes a note that results are not acuity
          measurements.
        </p>
        <div className="choice-col">
          <button className="btn btn-primary" onClick={() => saveFile(`visionlab-report-${stamp}.csv`, combinedCsv(data))}>
            Export combined report (CSV)
          </button>
          <button className="btn" onClick={() => saveFile(`visionlab-sessions-${stamp}.csv`, sessionsCsv(data))}>
            Exercise results (CSV)
          </button>
          <button className="btn" onClick={() => saveFile(`visionlab-daily-${stamp}.csv`, dailyCsv(data))}>
            Daily practice summary (CSV)
          </button>
          <button className="btn" onClick={() => saveFile(`visionlab-symptoms-${stamp}.csv`, symptomsCsv(data))}>
            Symptom log (CSV)
          </button>
          <button className="btn" onClick={() => saveFile(`visionlab-clinical-${stamp}.csv`, clinicalCsv(data))}>
            Clinical records (CSV)
          </button>
        </div>
      </div>
    </div>
  );
}
