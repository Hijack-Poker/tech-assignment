// Response shapes mirroring the backend contracts (specs/001-rewards-program/contracts).

export interface Envelope<T> {
  data: T;
}
export interface EnvelopeWithMeta<T, M> {
  data: T;
  meta: M;
}

export interface TierInfo {
  value: number;
  name: string;
  multiplier: number;
}

export interface RankEntry {
  rank: number;
  displayName: string;
  tier: number;
  monthlyPoints: number;
}

export interface OwnRank extends RankEntry {
  playerId?: string;
}

export interface DashboardSummary {
  summary: {
    tier: TierInfo;
    monthlyPoints: number;
    pointsToNextTier: number;
    progressPct: number;
  };
  leaderboardTop: RankEntry[];
  ownRank: OwnRank | null;
  unreadNotifications: number;
}

export interface HistoryRow {
  timestamp: number;
  date: string;
  type: string;
  tableStakes?: string;
  reason?: string;
  basePoints: number;
  multiplier: number;
  earnedPoints: number;
}

export interface HistoryMeta {
  limit: number;
  offset: number;
  total: number;
}

export interface TimelineEntry {
  monthKey: string;
  tier: number | null;
  name: string | null;
  monthlyPoints: number;
}

export interface NotificationItem {
  notificationId: string;
  type: 'tier_upgrade' | 'tier_downgrade' | 'milestone';
  title: string;
  description: string;
  dismissed: boolean;
  createdAt: string;
}

export interface NotificationsMeta {
  unreadCount: number;
  total: number;
}

// --- Daily Streaks ---

export interface MilestoneInfo {
  days: number;
  reward: number;
  daysRemaining: number;
}

export interface StreakState {
  loginStreak: number;
  playStreak: number;
  bestLoginStreak: number;
  bestPlayStreak: number;
  freezesAvailable: number;
  nextLoginMilestone: MilestoneInfo | null;
  nextPlayMilestone: MilestoneInfo | null;
  lastLoginDate: string | null;
  lastPlayDate: string | null;
}

export interface StreakActionResult {
  loginStreak: number;
  playStreak: number;
  changed: boolean;
  freezeConsumed: boolean;
  rewardsEarned: { type: string; milestone: number; points: number }[];
}

export type StreakActivity = 'none' | 'login_only' | 'played' | 'freeze' | 'broken';

export interface CalendarDay {
  date: string;
  activity: StreakActivity;
  loginStreak: number;
  playStreak: number;
}

export interface StreakCalendar {
  month: string;
  days: CalendarDay[];
}

export interface StreakReward {
  rewardId: string;
  type: 'login_milestone' | 'play_milestone';
  milestone: number;
  points: number;
  streakCount: number;
  createdAt: string;
}

export interface FreezeRecord {
  date: string;
  source: 'free_monthly' | 'purchased';
  createdAt: string;
}

export interface FreezeInfo {
  freezesAvailable: number;
  freezesUsedThisMonth: number;
  history: FreezeRecord[];
}
