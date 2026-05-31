import { Injectable } from '@nestjs/common';
import { PlayersRepository } from '../points/players.repository';
import { NotificationsService } from '../notifications/notifications.service';
import { PlayerProfile } from '../../shared-types';
import {
  tierForMonthlyPoints,
  tierByValue,
  floorTierAfterReset,
  monthKey,
} from '../../config/rewards.rules';

export interface TierChange {
  changed: boolean;
  from: number;
  to: number;
}

/**
 * Tier progression, monthly reset, and lazy month-rollover (spec FR-007–FR-010, FR-008
 * remediation T065). Mutates the passed player object AND persists/notifies as a side effect.
 */
@Injectable()
export class TiersService {
  constructor(
    private readonly players: PlayersRepository,
    private readonly notifications: NotificationsService,
  ) {}

  /** Effective tier honoring an unexpired admin override (FR-023 / T053). */
  effectiveTier(player: PlayerProfile, now = new Date()): number {
    const override = player.tierOverride;
    if (override && new Date(override.expiresAt).getTime() > now.getTime()) {
      return override.tier;
    }
    return player.currentTier;
  }

  /**
   * Roll a player into the current UTC month if their counters are stale (FR-008 lazy path).
   * Identical result to a bulk reset. Mutates + persists + notifies on downgrade.
   */
  async ensureCurrentMonth(player: PlayerProfile, now = new Date()): Promise<boolean> {
    const current = monthKey(now);
    if (player.monthKey === current) return false;

    const prevPeak = player.currentTier;
    const newTier = floorTierAfterReset(prevPeak);
    const dropped = newTier < prevPeak;

    player.monthlyPoints = 0;
    player.tierFloor = newTier;
    player.currentTier = newTier;
    player.monthKey = current;
    player.updatedAt = now.toISOString();
    if (dropped) player.lastTierChangeAt = now.toISOString();

    await this.players.update(player.playerId, {
      monthlyPoints: 0,
      tierFloor: newTier,
      currentTier: newTier,
      monthKey: current,
      updatedAt: player.updatedAt,
      lastTierChangeAt: player.lastTierChangeAt,
    });

    if (dropped) {
      await this.notifications.create(
        player.playerId,
        'tier_downgrade',
        `Your tier has been adjusted to ${tierByValue(newTier).name}`,
        `A new month has started. Your tier is now ${tierByValue(newTier).name}.`,
      );
    }
    return true;
  }

  /**
   * Upgrade a player's tier if their monthly points cross a threshold (FR-007).
   * Mutates + persists + notifies. Returns the change.
   */
  async evaluateUpgrade(player: PlayerProfile, now = new Date()): Promise<TierChange> {
    const target = tierForMonthlyPoints(player.monthlyPoints).value;
    if (target <= player.currentTier) {
      return { changed: false, from: player.currentTier, to: player.currentTier };
    }
    const from = player.currentTier;
    player.currentTier = target;
    player.lastTierChangeAt = now.toISOString();
    player.updatedAt = now.toISOString();
    await this.players.update(player.playerId, {
      currentTier: target,
      lastTierChangeAt: player.lastTierChangeAt,
      updatedAt: player.updatedAt,
    });
    await this.notifications.create(
      player.playerId,
      'tier_upgrade',
      `Congratulations! You've reached ${tierByValue(target).name} tier`,
      `Your earning multiplier is now ${tierByValue(target).multiplier}x.`,
    );
    return { changed: true, from, to: target };
  }

  /** Bulk monthly reset across all players (FR-008/FR-009, US6 admin trigger). */
  async resetAll(now = new Date()): Promise<{ playersReset: number; downgrades: number }> {
    const all = await this.players.scanAll();
    let downgrades = 0;
    for (const player of all) {
      const before = player.currentTier;
      // Force a rollover regardless of stored monthKey by clearing it first.
      player.monthKey = '0000-00';
      await this.ensureCurrentMonth(player, now);
      if (player.currentTier < before) downgrades++;
    }
    return { playersReset: all.length, downgrades };
  }
}
