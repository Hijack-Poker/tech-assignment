/**
 * Daily Streaks domain constants (single source of truth).
 * Milestone schedule and reward values per spec FR-007.
 */

export const MILESTONES = [3, 7, 14, 30, 60, 90] as const;

export type StreakKind = 'login' | 'play';

/** Points awarded per milestone, by streak kind (FR-007). */
export const STREAK_REWARDS: Record<number, { login: number; play: number }> = {
  3: { login: 50, play: 100 },
  7: { login: 150, play: 300 },
  14: { login: 400, play: 800 },
  30: { login: 1000, play: 2000 },
  60: { login: 2500, play: 5000 },
  90: { login: 5000, play: 10000 },
};

export const FREE_FREEZE_PER_MONTH = 1;
export const STREAK_DISPLAY_CAP = 365;

export const STREAK_TABLES = {
  players: process.env.STREAKS_PLAYERS_TABLE || 'streaks-players',
  activity: process.env.STREAKS_ACTIVITY_TABLE || 'streaks-activity',
  rewards: process.env.STREAKS_REWARDS_TABLE || 'streaks-rewards',
  freezeHistory: process.env.STREAKS_FREEZE_HISTORY_TABLE || 'streaks-freeze-history',
};

/** Reward value for a milestone + kind. */
export function rewardFor(kind: StreakKind, milestone: number): number {
  return STREAK_REWARDS[milestone]?.[kind] ?? 0;
}

/** Cap a streak value for display (FR-004). */
export function capForDisplay(value: number): number {
  return Math.min(value, STREAK_DISPLAY_CAP);
}
