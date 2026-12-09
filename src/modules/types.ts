import type { ComponentType } from 'react';
import type { ModuleId, StimulusInfo } from '../lib/types';

export interface ModuleProps {
  level: number;
  maxLevel: number;
  /** Changes on every new trial; modules generate a new random stimulus from it. */
  trialId: number;
  disabled: boolean;
  reduceMotion: boolean;
  onAnswer: (correct: boolean | null, stimulus: StimulusInfo) => void;
}

export interface ModuleDef {
  id: ModuleId;
  name: string;
  short: string;
  instructions: string;
  /** What the adaptive staircase changes as you improve. */
  adapts: string;
  maxLevel: number;
  /** Label for the module's "contrast" column (contrast module tracks a difference). */
  contrastLabel?: string;
  /** Trials per block in mixed sessions; reading uses fewer, longer trials. */
  trialsPerBlock?: number;
  /** Continuous tasks (the block game) report results without the per-trial feedback pause. */
  continuous?: boolean;
  /** Short label for what "correct" means, if not obvious. */
  correctLabel?: string;
  Component: ComponentType<ModuleProps>;
}
