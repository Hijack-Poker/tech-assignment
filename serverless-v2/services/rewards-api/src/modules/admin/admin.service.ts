import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PlayersRepository } from '../points/players.repository';
import { TransactionsRepository } from '../points/transactions.repository';
import { LeaderboardRepository } from '../leaderboard/leaderboard.repository';
import { LeaderboardService } from '../leaderboard/leaderboard.service';
import { TiersService } from '../tiers/tiers.service';
import { AdjustPointsDto } from './dto/adjust-points.dto';
import { TierOverrideDto } from './dto/tier-override.dto';
import { LedgerEntry, PlayerProfile } from '../../shared-types';
import { monthKey } from '../../config/rewards.rules';

@Injectable()
export class AdminService {
  constructor(
    private readonly players: PlayersRepository,
    private readonly transactions: TransactionsRepository,
    private readonly leaderboardRepo: LeaderboardRepository,
    private readonly leaderboard: LeaderboardService,
    private readonly tiers: TiersService,
  ) {}

  /** Full rewards profile for any player (FR-021). */
  async getProfile(playerId: string) {
    const player = await this.require(playerId);
    const { items } = await this.transactions.query(playerId, 10, 0);
    return { ...player, recentTransactions: items };
  }

  /** Manual credit/debit with a reason → immutable ledger entry + tier re-eval (FR-022). */
  async adjustPoints(dto: AdjustPointsDto, now = new Date()) {
    if (dto.points === 0) throw new BadRequestException('points must be non-zero');
    const player = await this.require(dto.playerId);
    await this.tiers.ensureCurrentMonth(player, now);

    const entry: LedgerEntry = {
      playerId: player.playerId,
      timestamp: now.getTime(),
      type: 'adjustment',
      basePoints: dto.points,
      multiplier: 1,
      earnedPoints: dto.points,
      monthKey: monthKey(now),
      reason: dto.reason,
      createdAt: now.toISOString(),
    };
    await this.transactions.append(entry);

    player.monthlyPoints = Math.max(0, player.monthlyPoints + dto.points);
    player.lifetimePoints = Math.max(0, player.lifetimePoints + dto.points);
    player.updatedAt = now.toISOString();
    await this.players.update(player.playerId, {
      monthlyPoints: player.monthlyPoints,
      lifetimePoints: player.lifetimePoints,
      updatedAt: player.updatedAt,
    });

    const change = await this.tiers.evaluateUpgrade(player, now);
    await this.syncLeaderboard(player, now); // T066

    return {
      transaction: entry,
      monthlyPoints: player.monthlyPoints,
      lifetimePoints: player.lifetimePoints,
      currentTier: player.currentTier,
      tierChanged: change.changed,
    };
  }

  /** Force a tier until expiry; normal rules resume after (FR-023). */
  async overrideTier(dto: TierOverrideDto, now = new Date()) {
    const player = await this.require(dto.playerId);
    player.tierOverride = { tier: dto.tier, expiresAt: dto.expiresAt };
    player.updatedAt = now.toISOString();
    await this.players.update(player.playerId, {
      tierOverride: player.tierOverride,
      updatedAt: player.updatedAt,
    });
    await this.syncLeaderboard(player, now); // T066 (reflect override tier in standings)
    return { playerId: player.playerId, tierOverride: player.tierOverride };
  }

  /** Player leaderboard plus identifying fields not shown to players (FR-024). */
  async adminLeaderboard(limit: number, month?: string) {
    const ranked = await this.leaderboard.getRankedRaw(limit, month);
    const enriched = await Promise.all(
      ranked.map(async (e) => {
        const p = await this.players.get(e.playerId);
        return {
          rank: e.rank,
          playerId: e.playerId,
          email: p?.email ?? null,
          displayName: e.displayName,
          tier: e.tier,
          monthlyPoints: e.monthlyPoints,
        };
      }),
    );
    return { monthKey: month ?? monthKey(new Date()), entries: enriched };
  }

  /** Manual monthly reset across all players (FR-008/FR-009). */
  async monthlyReset(month: string | undefined, now = new Date()) {
    const result = await this.tiers.resetAll(now);
    return { ...result, monthClosed: month ?? 'previous' };
  }

  private async require(playerId: string): Promise<PlayerProfile> {
    const player = await this.players.get(playerId);
    if (!player) throw new NotFoundException(`Player ${playerId} not found`);
    return player;
  }

  private async syncLeaderboard(player: PlayerProfile, now: Date): Promise<void> {
    await this.leaderboardRepo.upsert({
      monthKey: monthKey(now),
      playerId: player.playerId,
      displayName: player.displayName,
      tier: this.tiers.effectiveTier(player, now),
      monthlyPoints: player.monthlyPoints,
      reachedAt: now.getTime(),
    });
  }
}
