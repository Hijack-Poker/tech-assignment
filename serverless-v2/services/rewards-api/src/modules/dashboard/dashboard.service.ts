import { Injectable } from '@nestjs/common';
import { PlayersRepository } from '../points/players.repository';
import { TransactionsRepository } from '../points/transactions.repository';
import { LeaderboardRepository } from '../leaderboard/leaderboard.repository';
import { TiersService } from '../tiers/tiers.service';
import { PlayerProfile } from '../../shared-types';
import { tierByValue, nextTier, monthKey } from '../../config/rewards.rules';

export interface RewardsSummary {
  playerId: string;
  tier: { value: number; name: string; multiplier: number };
  monthlyPoints: number;
  lifetimePoints: number;
  nextTier: { value: number; name: string; threshold: number } | null;
  pointsToNextTier: number;
  progressPct: number;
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

@Injectable()
export class DashboardService {
  constructor(
    private readonly players: PlayersRepository,
    private readonly transactions: TransactionsRepository,
    private readonly leaderboard: LeaderboardRepository,
    private readonly tiers: TiersService,
  ) {}

  /**
   * Load a player's current profile, applying lazy month-rollover (FR-008 / T065).
   * A player with no rewards activity yet gets a synthesized Bronze/0 state (not persisted),
   * so the dashboard shows an onboarding view instead of an error.
   */
  private async loadCurrent(playerId: string, now: Date): Promise<PlayerProfile> {
    const player = await this.players.get(playerId);
    if (!player) return this.defaultProfile(playerId, now);
    await this.tiers.ensureCurrentMonth(player, now);
    return player;
  }

  private defaultProfile(playerId: string, now: Date): PlayerProfile {
    const iso = now.toISOString();
    return {
      playerId,
      displayName: playerId,
      currentTier: 1,
      monthlyPoints: 0,
      lifetimePoints: 0,
      tierFloor: 1,
      monthKey: iso.slice(0, 7),
      milestonesAwarded: [],
      tierOverride: null,
      createdAt: iso,
      updatedAt: iso,
    };
  }

  async summary(playerId: string, now = new Date()): Promise<RewardsSummary> {
    const player = await this.loadCurrent(playerId, now);
    const tierValue = this.tiers.effectiveTier(player, now);
    const tier = tierByValue(tierValue);
    const next = nextTier(tierValue);
    const pointsToNextTier = next ? Math.max(0, next.threshold - player.monthlyPoints) : 0;
    const progressPct = next
      ? Math.min(100, Math.round((player.monthlyPoints / next.threshold) * 1000) / 10)
      : 100;
    return {
      playerId: player.playerId,
      tier: { value: tier.value, name: tier.name, multiplier: tier.multiplier },
      monthlyPoints: player.monthlyPoints,
      lifetimePoints: player.lifetimePoints,
      nextTier: next ? { value: next.value, name: next.name, threshold: next.threshold } : null,
      pointsToNextTier,
      progressPct,
    };
  }

  async history(
    playerId: string,
    limit: number,
    offset: number,
  ): Promise<{ rows: HistoryRow[]; total: number }> {
    const { items, total } = await this.transactions.query(playerId, limit, offset);
    const rows = items.map((e) => ({
      timestamp: e.timestamp,
      date: e.createdAt,
      type: e.type,
      tableStakes: e.tableStakes,
      reason: e.reason,
      basePoints: e.basePoints,
      multiplier: e.multiplier,
      earnedPoints: e.earnedPoints,
    }));
    return { rows, total };
  }

  /** Tier per month for the last 6 months from leaderboard rows (FR-017 / T068). */
  async timeline(
    playerId: string,
    now = new Date(),
  ): Promise<{ monthKey: string; tier: number | null; name: string | null; monthlyPoints: number }[]> {
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.push(monthKey(d));
    }
    const result = [];
    for (const mk of months) {
      const row = await this.leaderboard.get(mk, playerId);
      result.push({
        monthKey: mk,
        tier: row ? row.tier : null,
        name: row ? tierByValue(row.tier).name : null,
        monthlyPoints: row ? row.monthlyPoints : 0,
      });
    }
    return result;
  }
}
