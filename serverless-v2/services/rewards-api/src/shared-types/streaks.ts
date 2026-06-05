/** Daily Streaks domain types mirroring data-model.md. */

export interface StreakProfile {
  playerId: string;
  loginStreak: number;
  playStreak: number;
  bestLoginStreak: number;
  bestPlayStreak: number;
  lastLoginDate?: string; // YYYY-MM-DD UTC
  lastPlayDate?: string; // YYYY-MM-DD UTC
  freezesAvailable: number;
  freezesUsedThisMonth: number;
  lastFreezeGrantMonth?: string; // YYYY-MM
  loginMilestonesThisCycle?: number[];
  playMilestonesThisCycle?: number[];
  updatedAt: string;
}

export type StreakActivity = 'none' | 'login_only' | 'played' | 'freeze' | 'broken';

export interface DailyActivity {
  playerId: string;
  date: string; // YYYY-MM-DD UTC (SK)
  loggedIn: boolean;
  played: boolean;
  freezeUsed: boolean;
  streakBroken: boolean;
  loginStreakAtDay?: number;
  playStreakAtDay?: number;
}

export interface StreakReward {
  playerId: string;
  rewardId: string; // ULID (SK)
  type: 'login_milestone' | 'play_milestone';
  milestone: number;
  points: number;
  streakCount: number;
  bonusTxnTimestamp?: number;
  createdAt: string;
}

export interface FreezeRecord {
  playerId: string;
  date: string; // YYYY-MM-DD protected day (SK)
  source: 'free_monthly' | 'purchased';
  createdAt: string;
}
