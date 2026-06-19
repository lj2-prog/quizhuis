/** Cumulative XP required to reach level n (quadratic: 100 × n²). Level 1 = 0 XP. */
export function xpForLevel(n: number): number {
  if (n <= 1) return 0;
  return 100 * n * n;
}

/** Derive current level from a total XP amount. Minimum level is 1. */
export function levelFromXp(totalXp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(totalXp / 100)));
}

/** XP awarded at the end of a quiz session. Minimum is 10 XP regardless of score. */
export function computeXpGain(sessionScore: number): number {
  return Math.max(10, Math.floor(sessionScore / 5));
}
