/**
 * Adaptive difficulty: a conservative staircase.
 *  - 3 correct answers in a row  -> one step harder
 *  - 1 wrong answer              -> one step easier
 *  - "Can't see clearly"         -> one step easier, not counted as wrong
 *  - "Make it easier" button     -> two steps easier
 * This 3-down/1-up rule settles near ~80% correct, so most trials stay comfortably
 * visible. Each new session starts two steps below the last saved level as a warm-up.
 */
export interface StaircaseState {
  level: number;
  streak: number;
  maxLevel: number;
}

export const CORRECT_TO_ADVANCE = 3;
export const WARM_UP_STEPS = 2;

export function startState(savedLevel: number | undefined, maxLevel: number): StaircaseState {
  const level = Math.max(0, Math.min(maxLevel, (savedLevel ?? 0) - WARM_UP_STEPS));
  return { level, streak: 0, maxLevel };
}

export function nextState(s: StaircaseState, correct: boolean | null): StaircaseState {
  if (correct === true) {
    const streak = s.streak + 1;
    if (streak >= CORRECT_TO_ADVANCE) {
      return { ...s, level: Math.min(s.maxLevel, s.level + 1), streak: 0 };
    }
    return { ...s, streak };
  }
  return { ...s, level: Math.max(0, s.level - 1), streak: 0 };
}

export function easier(s: StaircaseState, steps = 2): StaircaseState {
  return { ...s, level: Math.max(0, s.level - steps), streak: 0 };
}

/** Geometric interpolation between start and end values across levels 0..maxLevel. */
export function geo(level: number, maxLevel: number, start: number, end: number): number {
  const t = Math.max(0, Math.min(1, level / maxLevel));
  return start * Math.pow(end / start, t);
}

export function lerp(level: number, maxLevel: number, start: number, end: number): number {
  const t = Math.max(0, Math.min(1, level / maxLevel));
  return start + (end - start) * t;
}
