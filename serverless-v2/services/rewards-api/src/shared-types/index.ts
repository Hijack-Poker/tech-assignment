/** Domain types mirroring data-model.md (DynamoDB item shapes). */

export interface PlayerProfile {
  playerId: string;
  displayName: string;
  currentTier: number; // 1..4
  monthlyPoints: number;
  lifetimePoints: number;
  tierFloor: number; // min tier allowed at next reset
  monthKey: string; // YYYY-MM the monthly counters belong to
  milestonesAwarded?: number[]; // lifetime milestones already fired
  tierOverride?: { tier: number; expiresAt: string } | null;
  lastTierChangeAt?: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = 'gameplay' | 'adjustment' | 'bonus';

export interface LedgerEntry {
  playerId: string;
  timestamp: number; // epoch ms (sort key)
  type: TransactionType;
  basePoints: number;
  multiplier: number;
  earnedPoints: number;
  monthKey: string;
  tableId?: number;
  tableStakes?: string;
  handId?: string;
  reason?: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  monthKey: string;
  playerId: string;
  displayName: string;
  tier: number;
  monthlyPoints: number;
  reachedAt?: number; // epoch ms total first reached (tie-break)
}

export type NotificationType = 'tier_upgrade' | 'tier_downgrade' | 'milestone';

export interface Notification {
  playerId: string;
  notificationId: string; // ULID
  type: NotificationType;
  title: string;
  description: string;
  dismissed: boolean;
  createdAt: string;
}
