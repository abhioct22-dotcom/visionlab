import type { ModuleId } from '../lib/types';
import type { ModuleDef } from './types';
import { tumblingE } from './TumblingE';
import { landoltC } from './LandoltC';
import { gabor } from './Gabor';
import { crowding } from './Crowding';
import { contrast } from './Contrast';
import { moving } from './Moving';
import { reading } from './Reading';
import { dichOdd } from './DichOdd';
import { dichObject } from './DichObject';
import { dichBlocks } from './DichBlocks';
import { stereoRds } from './StereoRds';
import { study } from './Study';

export const MODULES: Record<ModuleId, ModuleDef> = {
  tumblingE,
  landoltC,
  gabor,
  crowding,
  contrast,
  moving,
  reading,
  dichOdd,
  dichObject,
  dichBlocks,
  stereoRds,
  study,
};
