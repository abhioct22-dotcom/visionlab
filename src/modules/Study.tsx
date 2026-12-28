import type { ModuleDef } from './types';

/** Study reading runs in its own screen (StudyFlow); this entry names it in records and charts. */
export const study: ModuleDef = {
  id: 'study',
  name: 'Study reading',
  short: 'Dhaara briefs and bare acts in large text',
  instructions: 'Read at your own pace, then answer the questions.',
  adapts: 'Nothing: you choose the text size',
  maxLevel: 0,
  correctLabel: 'Questions right',
  Component: () => null,
};
