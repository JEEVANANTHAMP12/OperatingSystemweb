export const LESSON_XP = 10;
export const DEFAULT_CHALLENGE_XP = 10;
export const LEVEL_XP_STEP = 100;

export function calculateTotalXp(
  completedLessons: number,
  challengeXp: number,
): number {
  return Math.max(0, completedLessons) * LESSON_XP + Math.max(0, challengeXp);
}

export function calculateLevel(xp: number): number {
  return Math.floor(Math.max(0, xp) / LEVEL_XP_STEP) + 1;
}

export function xpForNextLevel(xp: number): number {
  return calculateLevel(xp) * LEVEL_XP_STEP - Math.max(0, xp);
}

export function levelProgressPct(xp: number): number {
  return Math.min(((Math.max(0, xp) % LEVEL_XP_STEP) / LEVEL_XP_STEP) * 100, 100);
}
