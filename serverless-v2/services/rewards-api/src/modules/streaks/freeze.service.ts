import { Injectable } from '@nestjs/common';
import { FreezeRepository } from './freeze.repository';
import { StreakProfile } from '../../shared-types/streaks';
import { FREE_FREEZE_PER_MONTH } from '../../config/streaks.config';
import { monthOf } from '../../config/streaks.rules';

export interface ProtectResult {
  protected: boolean;
  consumed: boolean;
}

/**
 * Freeze grant + consumption (spec FR-011–FR-015).
 * Mutates the passed profile (in memory); the caller persists it.
 */
@Injectable()
export class FreezeService {
  constructor(private readonly repo: FreezeRepository) {}

  /** Grant the free monthly freeze if a new calendar month has begun (FR-011). */
  ensureMonthlyGrant(profile: StreakProfile, now = new Date()): boolean {
    const mk = monthOf(now);
    if (profile.lastFreezeGrantMonth === mk) return false;
    profile.freezesAvailable += FREE_FREEZE_PER_MONTH;
    profile.freezesUsedThisMonth = 0;
    profile.lastFreezeGrantMonth = mk;
    return true;
  }

  /**
   * Protect a single missed day for the player's streaks (FR-012/FR-014).
   * A freeze is consumed at most once per missed calendar day; if one was already consumed for
   * that day (e.g. by the other streak), it protects for free. Free monthly is consumed before
   * purchased (FR-015).
   */
  async protectDay(profile: StreakProfile, missedDay: string, now = new Date()): Promise<ProtectResult> {
    this.ensureMonthlyGrant(profile, now);

    const already = await this.repo.get(profile.playerId, missedDay);
    if (already) return { protected: true, consumed: false };

    if (profile.freezesAvailable <= 0) return { protected: false, consumed: false };

    const source = profile.freezesUsedThisMonth === 0 ? 'free_monthly' : 'purchased';
    profile.freezesAvailable -= 1;
    profile.freezesUsedThisMonth += 1;
    await this.repo.append({
      playerId: profile.playerId,
      date: missedDay,
      source,
      createdAt: now.toISOString(),
    });
    return { protected: true, consumed: true };
  }

  async getFreezes(playerId: string, profile: StreakProfile) {
    return {
      freezesAvailable: profile.freezesAvailable,
      freezesUsedThisMonth: profile.freezesUsedThisMonth,
      history: await this.repo.listForPlayer(playerId),
    };
  }
}
