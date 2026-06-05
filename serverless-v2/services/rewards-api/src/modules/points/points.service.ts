import { Injectable } from '@nestjs/common';
import { PlayersRepository } from './players.repository';
import { TransactionsRepository } from './transactions.repository';
import { TiersService } from '../tiers/tiers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { LeaderboardRepository } from '../leaderboard/leaderboard.repository';
import { AwardPointsDto } from './dto/award-points.dto';
import { PlayerProfile, LedgerEntry } from '../../shared-types';
import {
  basePointsForBigBlind,
  earnedPoints,
  monthKey,
  multiplierForTier,
  milestonesCrossed,
} from '../../config/rewards.rules';

export interface AwardResult {
  playerId: string;
  awarded?: number;
  skipped?: string;
  transaction?: LedgerEntry;
  monthlyPoints?: number;
  lifetimePoints?: number;
  currentTier?: number;
  tierChanged?: boolean;
}

export interface CreditResult {
  monthlyPoints: number;
  lifetimePoints: number;
  currentTier: number;
  tierChanged: boolean;
  bonusTxnTimestamp: number;
}

@Injectable()
export class PointsService {
  constructor(
    private readonly players: PlayersRepository,
    private readonly transactions: TransactionsRepository,
    private readonly tiers: TiersService,
    private readonly notifications: NotificationsService,
    private readonly leaderboard: LeaderboardRepository,
  ) {}

  /** Award points for a played hand (spec FR-001–FR-007, FR-010, FR-018, FR-026). */
  async award(dto: AwardPointsDto): Promise<AwardResult> {
    const now = new Date();

    if (!dto.dealtIn) {
      return { playerId: dto.playerId, awarded: 0, skipped: 'sitting_out' };
    }

    const player = await this.getOrCreate(dto.playerId, now, dto.displayName);

    // FR-008 lazy rollover before applying (remediation T065)
    await this.tiers.ensureCurrentMonth(player, now);

    const multiplier = multiplierForTier(this.tiers.effectiveTier(player, now));
    const basePoints = basePointsForBigBlind(dto.bigBlind);
    const earned = earnedPoints(basePoints, multiplier);

    const entry: LedgerEntry = {
      playerId: player.playerId,
      timestamp: now.getTime(),
      type: 'gameplay',
      basePoints,
      multiplier,
      earnedPoints: earned,
      monthKey: monthKey(now),
      tableId: dto.tableId,
      tableStakes: dto.tableStakes,
      handId: dto.handId,
      createdAt: now.toISOString(),
    };
    await this.transactions.append(entry);

    const change = await this.finalizeCredit(player, earned, now);

    return {
      playerId: player.playerId,
      transaction: entry,
      monthlyPoints: player.monthlyPoints,
      lifetimePoints: player.lifetimePoints,
      currentTier: player.currentTier,
      tierChanged: change,
    };
  }

  /**
   * Credit a flat `bonus` of points into the rewards balance (spec FR-009 integration seam).
   * Used by Daily Streaks milestone rewards. Idempotency is the caller's responsibility.
   */
  async creditBonus(playerId: string, points: number, reason: string): Promise<CreditResult> {
    const now = new Date();
    const player = await this.getOrCreate(playerId, now);
    await this.tiers.ensureCurrentMonth(player, now);

    const entry: LedgerEntry = {
      playerId: player.playerId,
      timestamp: now.getTime(),
      type: 'bonus',
      basePoints: points,
      multiplier: 1,
      earnedPoints: points,
      monthKey: monthKey(now),
      reason,
      createdAt: now.toISOString(),
    };
    const bonusTxnTimestamp = await this.transactions.append(entry);

    const tierChanged = await this.finalizeCredit(player, points, now);
    return {
      monthlyPoints: player.monthlyPoints,
      lifetimePoints: player.lifetimePoints,
      currentTier: player.currentTier,
      tierChanged,
      bonusTxnTimestamp,
    };
  }

  /**
   * Shared credit tail: update counters (monthly floored at 0), persist, re-evaluate tier,
   * fire lifetime milestones, and upsert the leaderboard projection. Returns tierChanged.
   */
  private async finalizeCredit(player: PlayerProfile, points: number, now: Date): Promise<boolean> {
    const prevLifetime = player.lifetimePoints;
    player.monthlyPoints = Math.max(0, player.monthlyPoints + points);
    player.lifetimePoints = Math.max(0, player.lifetimePoints + points);
    player.updatedAt = now.toISOString();
    await this.players.update(player.playerId, {
      monthlyPoints: player.monthlyPoints,
      lifetimePoints: player.lifetimePoints,
      updatedAt: player.updatedAt,
    });

    const change = await this.tiers.evaluateUpgrade(player, now);
    await this.fireMilestones(player, prevLifetime, player.lifetimePoints);

    await this.leaderboard.upsert({
      monthKey: monthKey(now),
      playerId: player.playerId,
      displayName: player.displayName,
      tier: player.currentTier,
      monthlyPoints: player.monthlyPoints,
      reachedAt: now.getTime(),
    });
    return change.changed;
  }

  /** Fetch a player or auto-create a Bronze profile on first award (FR-006, FR-026). */
  private async getOrCreate(playerId: string, now: Date, displayName?: string): Promise<PlayerProfile> {
    const existing = await this.players.get(playerId);
    if (existing) return existing;
    const fresh: PlayerProfile = {
      playerId,
      displayName: displayName || playerId,
      currentTier: 1,
      monthlyPoints: 0,
      lifetimePoints: 0,
      tierFloor: 1,
      monthKey: monthKey(now),
      milestonesAwarded: [],
      tierOverride: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    await this.players.put(fresh);
    return fresh;
  }

  /** Emit milestone notifications once per lifetime milestone (FR-018, SC-006). */
  private async fireMilestones(player: PlayerProfile, prev: number, next: number): Promise<void> {
    const already = new Set(player.milestonesAwarded ?? []);
    const newly = milestonesCrossed(prev, next).filter((m) => !already.has(m));
    if (newly.length === 0) return;
    for (const m of newly) {
      already.add(m);
      await this.notifications.create(
        player.playerId,
        'milestone',
        `Milestone reached: ${m.toLocaleString()} lifetime points`,
        `You've earned ${m.toLocaleString()} points all-time. Keep it up!`,
      );
    }
    player.milestonesAwarded = Array.from(already).sort((a, b) => a - b);
    await this.players.update(player.playerId, { milestonesAwarded: player.milestonesAwarded });
  }
}
