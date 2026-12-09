import { useMemo, useState } from 'react';
import { MODULES } from '../modules';
import { PreSession } from '../components/PreSession';
import { SessionRunner, type RunnerResult } from '../components/SessionRunner';
import { SymptomForm, type SymptomInput } from '../components/SymptomForm';
import { GlassesCheck, FusionCheck } from '../components/GlassesCheck';
import { RedFlagScreen, NotMedicalNote } from '../components/Safety';
import { DEFAULT_CTX, StimProvider, dichopticCtx, monocularCtx } from '../lib/palette';
import { hasRedFlag } from '../lib/stats';
import { uid } from '../lib/storage';
import type { AppData, ModuleId, SessionRecord, SymptomEntry, TrainingMode } from '../lib/types';
import { protocolMinutesLeft } from '../lib/protocol';

interface Props {
  data: AppData;
  modules: ModuleId[];
  mode: 'mixed' | 'single';
  trainingMode: TrainingMode;
  onSave: (session: SessionRecord | null, symptom: SymptomEntry | null, levels: Partial<Record<string, number>>, redFlag: boolean) => void;
  onClose: () => void;
}

type Stage =
  | { s: 'pre' }
  | { s: 'glasses' }
  | { s: 'fusion' }
  | { s: 'run' }
  | { s: 'post'; result: RunnerResult }
  | { s: 'summary'; session: SessionRecord }
  | { s: 'redflag' };

const MODE_LABEL: Record<TrainingMode, string | undefined> = {
  binocular: undefined,
  monocular: 'One eye',
  dichoptic: 'Dichoptic',
  integration: 'Binocular',
};

export function SessionFlow({ data, modules, mode, trainingMode, onSave, onClose }: Props) {
  const [stage, setStage] = useState<Stage>({ s: 'pre' });
  const [fusionReport, setFusionReport] = useState<string | undefined>();
  const protocol = trainingMode === 'binocular' ? undefined : data.protocols[trainingMode];
  const title = mode === 'mixed' ? 'Daily session' : MODULES[modules[0]].name;
  const planned = protocol ? Math.min(protocol.minutesPerSession, protocolMinutesLeft(data, trainingMode)) : data.settings.sessionMinutes;
  const ctx = useMemo(() => {
    if (!protocol) return DEFAULT_CTX;
    if (trainingMode === 'monocular') return monocularCtx(data.protocols.monocular!);
    return dichopticCtx(data.protocols[trainingMode as 'dichoptic' | 'integration']!);
  }, [protocol, trainingMode, data.protocols]);
  const savedLevels = trainingMode === 'binocular' ? data.levels : data.protocolLevels[trainingMode] ?? {};
  const eyeLabel = protocol ? `${protocol.trainedEye === 'right' ? 'Right' : 'Left'} eye` : undefined;

  if (stage.s === 'pre') {
    return (
      <PreSession
        title={title}
        minutes={planned}
        trainingMode={trainingMode}
        protocol={protocol}
        onStart={() => setStage(trainingMode === 'dichoptic' || trainingMode === 'integration' ? { s: 'glasses' } : { s: 'run' })}
        onCancel={onClose}
      />
    );
  }
  if (stage.s === 'glasses') {
    return (
      <div className="screen">
        <GlassesCheck
          protocol={data.protocols[trainingMode as 'dichoptic' | 'integration']!}
          onCancel={onClose}
          onPass={() => setStage(trainingMode === 'integration' && data.protocols.integration?.includeFusionCheck ? { s: 'fusion' } : { s: 'run' })}
        />
      </div>
    );
  }
  if (stage.s === 'fusion') {
    return (
      <div className="screen">
        <FusionCheck
          protocol={data.protocols.integration!}
          onDone={(report, dbl) => {
            setFusionReport(report);
            if (dbl) setStage({ s: 'post', result: { endedBy: 'symptoms', activeSeconds: 0, blocks: [], levels: {}, startedAt: new Date().toISOString() } });
            else setStage({ s: 'run' });
          }}
        />
      </div>
    );
  }
  if (stage.s === 'run') {
    return (
      <StimProvider value={ctx}>
        <SessionRunner
          modules={modules}
          mode={mode}
          settings={data.settings}
          savedLevels={savedLevels}
          plannedMinutes={planned}
          modeLabel={trainingMode === 'monocular' ? eyeLabel : MODE_LABEL[trainingMode]}
          onEnd={(result) => setStage({ s: 'post', result })}
        />
      </StimProvider>
    );
  }
  if (stage.s === 'post') {
    const r = stage.result;
    const session: SessionRecord = {
      id: uid(),
      startedAt: r.startedAt,
      endedAt: new Date().toISOString(),
      activeSeconds: r.activeSeconds,
      plannedMinutes: planned,
      mode,
      trainingMode,
      endedBy: r.endedBy,
      blocks: r.blocks,
    };
    if (protocol) session.trainedEye = protocol.trainedEye;
    if (protocol && 'rightEyeContrastPct' in protocol) {
      session.rightEyeContrastPct = protocol.rightEyeContrastPct;
      session.leftEyeContrastPct = protocol.leftEyeContrastPct;
    }
    if (fusionReport) session.fusionReport = fusionReport;
    const keep = session.blocks.length > 0 || fusionReport ? session : null;
    const finish = (input: SymptomInput | null) => {
      const symptom: SymptomEntry | null = input ? { ...input, id: uid(), at: new Date().toISOString(), context: 'after', sessionId: keep?.id } : null;
      const red = r.endedBy === 'symptoms' || (!!input && hasRedFlag(input));
      onSave(keep, symptom, r.levels, red);
      if (red) setStage({ s: 'redflag' });
      else if (keep && keep.blocks.length) setStage({ s: 'summary', session: keep });
      else onClose();
    };
    return (
      <div className="screen">
        {trainingMode === 'monocular' && <div className="info-box">You can remove the eye cover now, unless your doctor told you otherwise.</div>}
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

  const s = stage.session;
  return (
    <div className="screen">
      <div className="card">
        <h2>Session summary{eyeLabel && trainingMode === 'monocular' ? ` · ${eyeLabel}` : ''}</h2>
        <p className="muted">
          {Math.floor(s.activeSeconds / 60)} min {s.activeSeconds % 60} s active · {s.endedBy === 'completed' ? 'completed' : 'stopped early'}
        </p>
        <table className="summary-table">
          <thead>
            <tr>
              <th>Exercise</th>
              <th>Correct</th>
              <th>Level</th>
            </tr>
          </thead>
          <tbody>
            {s.blocks.map((b, i) => (
              <tr key={i}>
                <td>{MODULES[b.module].name}</td>
                <td>
                  {b.correct}/{b.correct + b.wrong}
                  {b.skipped ? ` (+${b.skipped} skipped)` : ''}
                </td>
                <td>
                  {b.startLevel + 1} → {b.endLevel + 1}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">Rest your eyes for a few minutes: look at something in the distance.</p>
        <button className="btn btn-primary big" onClick={onClose}>
          Done
        </button>
      </div>
      <NotMedicalNote />
    </div>
  );
}
