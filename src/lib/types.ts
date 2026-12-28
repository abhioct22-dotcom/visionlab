export type ModuleId =
  | 'tumblingE'
  | 'landoltC'
  | 'gabor'
  | 'crowding'
  | 'contrast'
  | 'moving'
  | 'reading'
  | 'dichOdd'
  | 'dichObject'
  | 'dichBlocks'
  | 'stereoRds'
  | 'study';

export const MODULE_IDS: ModuleId[] = [
  'tumblingE',
  'landoltC',
  'gabor',
  'crowding',
  'contrast',
  'moving',
  'reading',
];

export const DICHOPTIC_IDS: ModuleId[] = ['dichOdd', 'dichObject', 'dichBlocks'];
export const INTEGRATION_IDS: ModuleId[] = ['stereoRds'];

export interface Settings {
  /** Planned session length in minutes. */
  sessionMinutes: number;
  /** Minutes between "how do your eyes feel?" check-ins. 0 = off. */
  checkInMinutes: number;
  sound: boolean;
  /** Trials per module in a mixed daily session. */
  blockTrials: number;
  /** Modules included in the mixed daily session. */
  mixedModules: ModuleId[];
  reduceMotion: boolean;
  theme: 'dark' | 'light';
  /** Study reader look, remembered between sessions. */
  reader?: ReaderPrefs;
}

export type ReaderFont = 'atkinson' | 'serif' | 'sans';
export type ReaderTheme = 'paper' | 'night' | 'contrast';
export type ReaderLang = 'en' | 'hi';
export interface ReaderPrefs {
  fontPx: number;
  font: ReaderFont;
  lineHeight: number;
  /** Extra letter spacing in em. */
  letterSpacing: number;
  /** Extra word spacing in em. */
  wordSpacing: number;
  theme: ReaderTheme;
  /** Highlight one sentence at a time and dim the rest. */
  guide: boolean;
  lang: ReaderLang;
}

/** What was read in a study session (content comes from Dhaara). */
export interface StudyInfo {
  source: 'brief' | 'act';
  /** brief: "YYYY-MM-DD/subject"; act: "ACT:section,section". */
  ref: string;
  title: string;
  lang: ReaderLang;
  words: number;
  fontPx: number;
  font: ReaderFont;
  quizCorrect: number;
  quizTotal: number;
}

/** Stimulus parameters actually shown on a trial (screen units, uncalibrated). */
export interface StimulusInfo {
  sizePx: number;
  contrastPct: number;
  /** Spacing between symbols as a multiple of symbol size (crowding), or null. */
  spacing: number | null;
  /** Free-form module detail, e.g. tilt angle or speed. */
  detail?: string;
  /** Reading only: words per minute for the passage. */
  wpm?: number;
}

export interface TrialResult {
  /** true = correct, false = wrong, null = user chose "Can't see clearly". */
  correct: boolean | null;
  rtMs: number;
  stimulus: StimulusInfo;
}

/** Aggregate of one module's trials within one session. */
export interface BlockSummary {
  module: ModuleId;
  trials: number;
  correct: number;
  wrong: number;
  skipped: number;
  meanRtMs: number | null;
  medianRtMs: number | null;
  startLevel: number;
  endLevel: number;
  maxLevel: number;
  /** Smallest stimulus size (px) answered correctly in this block. */
  smallestCorrectSizePx: number | null;
  finalSizePx: number;
  /** Lowest nominal contrast (%) answered correctly. */
  lowestCorrectContrastPct: number | null;
  finalContrastPct: number;
  finalSpacing: number | null;
  finalDetail?: string;
  /** Reading only: words per minute of the last passage. */
  readingWpm?: number | null;
}

export type SessionEnd = 'completed' | 'stopped' | 'symptoms';

export type TrainingMode = 'binocular' | 'monocular' | 'dichoptic' | 'integration';
export type ProtocolMode = Exclude<TrainingMode, 'binocular'>;
export type Eye = 'right' | 'left';

/**
 * Settings specified by the user's ophthalmologist or orthoptist, typed in by the user.
 * The app never proposes values. Each therapeutic mode stays locked until its protocol is saved.
 */
export interface ProtocolBase {
  clinician: string;
  advisedOn: string;
  reviewDate: string;
  /** Optical correction to wear, as prescribed. */
  opticalCorrection: string;
  /** The amblyopic eye being trained. */
  trainedEye: Eye;
  minutesPerSession: number;
  minutesPerDay: number;
  daysPerWeek: string;
  notes: string;
  savedAt: string;
}

export interface MonocularProtocol extends ProtocolBase {
  /** e.g. "adhesive patch over left eye", "opaque occluder clipped to glasses". */
  occlusionMethod: string;
  /** Optional stimulus adjustments; blank = app's normal adaptive range. */
  sizeScale: number | null;
  minContrastPct: number | null;
  minSpacing: number | null;
}

export interface DichopticProtocol extends ProtocolBase {
  /** e.g. "red-cyan anaglyph glasses worn over spectacles". */
  equipment: string;
  redLensEye: Eye;
  rightEyeContrastPct: number;
  leftEyeContrastPct: number;
}

export interface IntegrationProtocol extends ProtocolBase {
  equipment: string;
  redLensEye: Eye;
  rightEyeContrastPct: number;
  leftEyeContrastPct: number;
  /** Random-dot stereo disparity range in screen pixels (uncalibrated). */
  disparityMaxPx: number;
  disparityMinPx: number;
  includeFusionCheck: boolean;
}

export interface Protocols {
  monocular?: MonocularProtocol;
  dichoptic?: DichopticProtocol;
  integration?: IntegrationProtocol;
}

export interface ProtocolHistoryEntry {
  mode: ProtocolMode;
  action: 'saved' | 'disabled';
  at: string;
  protocol?: MonocularProtocol | DichopticProtocol | IntegrationProtocol;
}

export interface SessionRecord {
  id: string;
  startedAt: string;
  endedAt: string;
  activeSeconds: number;
  plannedMinutes: number;
  mode: 'mixed' | 'single';
  /** Missing on older records = binocular. */
  trainingMode?: TrainingMode;
  /** Eye whose performance is recorded (monocular) or trained eye (dichoptic/integration). */
  trainedEye?: Eye;
  rightEyeContrastPct?: number;
  leftEyeContrastPct?: number;
  /** Integration mode: what the user reported on the fusion check. */
  fusionReport?: string;
  /** Study reading sessions only. */
  study?: StudyInfo;
  endedBy: SessionEnd;
  blocks: BlockSummary[];
}

export interface SymptomEntry {
  id: string;
  at: string;
  context: 'before' | 'during' | 'after' | 'manual';
  sessionId?: string;
  /** 0 none, 1 mild, 2 moderate, 3 severe */
  eyeStrain: number;
  headache: number;
  blurredVision: number;
  doubleVision: number;
  pain: boolean;
  newVisualChange: boolean;
  notes: string;
}

export interface RefractionEntry {
  sphere: string;
  cylinder: string;
  axis: string;
  add: string;
}

/** Values copied from a clinical examination. Entered by the user, never computed by the app. */
export interface ClinicalRecord {
  id: string;
  date: string;
  examiner: string;
  bcvaRight: string;
  bcvaLeft: string;
  bcvaBoth: string;
  acuityChart: string;
  refractionRight: RefractionEntry;
  refractionLeft: RefractionEntry;
  refractionCycloplegic: boolean;
  stereopsisArcsec: string;
  stereoTest: string;
  suppression: string;
  alignment: string;
  diagnosis: string;
  notes: string;
}

export interface AppData {
  schemaVersion: 1;
  consentAcceptedAt: string | null;
  settings: Settings;
  levels: Partial<Record<ModuleId, number>>;
  /** Separate difficulty levels per protocol mode, so one-eye results don't mix with both-eyes results. */
  protocolLevels: Partial<Record<ProtocolMode, Partial<Record<string, number>>>>;
  protocols: Protocols;
  protocolHistory: ProtocolHistoryEntry[];
  sessions: SessionRecord[];
  symptoms: SymptomEntry[];
  clinical: ClinicalRecord[];
  /** Local day (YYYY-MM-DD) on which red-flag symptoms were reported; training is discouraged that day. */
  restDay: string | null;
  /** Last local change, used to pick the newer copy when syncing. */
  updatedAt?: string;
}
