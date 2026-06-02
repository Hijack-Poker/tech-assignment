import { Injectable } from '@nestjs/common';
import { ulid } from 'ulid';
import { StreaksRepository } from './streaks.repository';
import { StreakRewardsRepository } from './streak-rewards.repository';
import { PointsService } from '../points/points.service';
import { StreakProfile, DailyActivity } from '../../shared-types/streaks';
import { dayKey, nextStreak, milestoneHit, nextMilestone } from '../../config/streaks.rules';
import { rewardFor, capForDisplay, StreakKind } from '../../config/streaks.config';

export interface EarnedReward {
  type: 'login_milestone' | 'play_milestone';
  milestone: number;
  points: number;
}

export interface StreakActionResult {
  loginStreak: number;
  playStreak: number;
  changed: boolean;
  freezeConsumed: boolean;
  rewardsEarned: EarnedReward[];
}

@Injectable()
export class StreaksService {
  constructor(
    private readonly repo: StreaksRepository,
    private readonly rewards: StreakRewardsRepository,
    private readonly points: PointsService,
  ) {}

  /** Daily login check-in (FR-001). Idempotent per UTC day. */
  async checkIn(playerId: string, now = new Date()): Promise<StreakActionResult> {
    const profile = await this.getOrCreate(playerId, now);
    const todayKey = dayKey(now);
    // MVP: freeze disabled until US4 wires FreezeService.
    const t = nextStreak(profile.loginStreak, profile.lastLoginDate, todayKey, false);

    if (t.sameDay) {
      return this.result(profile, false, false, []);
    }

    if (t.broken) profile.loginMilestonesThisCycle = [];
    profile.loginStreak = t.streak;
    profile.bestLoginStreak = Math.max(profile.bestLoginStreak, t.streak);
    profile.lastLoginDate = todayKey;
    profile.updatedAt = now.toISOString();

    await this.backfillMissedDays(playerId, t.missedDays);
    await this.mergeActivity(playerId, todayKey, { loggedIn: true, loginStreakAtDay: t.streak });

    const rewardsEarned = await this.handleMilestone(profile, 'login', t.streak, now);
    await this.repo.putProfile(profile);
    return this.result(profile, true, t.usedFreeze, rewardsEarned);
  }

  /** A completed hand advances the play streak (FR-002). Idempotent per UTC day. */
  async recordHand(playerId: string, completedAt = new Date()): Promise<StreakActionResult> {
    const profile = await this.getOrCreate(playerId, completedAt);
    const todayKey = dayKey(completedAt);
    const t = nextStreak(profile.playStreak, profile.lastPlayDate, todayKey, false);

    if (t.sameDay) {
      return this.result(profile, false, false, []);
    }

    if (t.broken) profile.playMilestonesThisCycle = [];
    profile.playStreak = t.streak;
    profile.bestPlayStreak = Math.max(profile.bestPlayStreak, t.streak);
    profile.lastPlayDate = todayKey;
    profile.updatedAt = completedAt.toISOString();

    await this.backfillMissedDays(playerId, t.missedDays);
    await this.mergeActivity(playerId, todayKey, { played: true, playStreakAtDay: t.streak });

    const rewardsEarned = await this.handleMilestone(profile, 'play', t.streak, completedAt);
    await this.repo.putProfile(profile);
    return this.result(profile, true, t.usedFreeze, rewardsEarned);
  }

  /** Current streak state + next milestones (FR-016/FR-018), capped for display (FR-004). */
  async getState(playerId: string, now = new Date()) {
    const p = await this.getOrCreate(playerId, now, false);
    const nextLogin = nextMilestone(p.loginStreak);
    const nextPlay = nextMilestone(p.playStreak);
    return {
      loginStreak: capForDisplay(p.loginStreak),
      playStreak: capForDisplay(p.playStreak),
      bestLoginStreak: capForDisplay(p.bestLoginStreak),
      bestPlayStreak: capForDisplay(p.bestPlayStreak),
      freezesAvailable: p.freezesAvailable,
      nextLoginMilestone: nextLogin
        ? { days: nextLogin.days, reward: rewardFor('login', nextLogin.days), daysRemaining: nextLogin.daysRemaining }
        : null,
      nextPlayMilestone: nextPlay
        ? { days: nextPlay.days, reward: rewardFor('play', nextPlay.days), daysRemaining: nextPlay.daysRemaining }
        : null,
      lastLoginDate: p.lastLoginDate ?? null,
      lastPlayDate: p.lastPlayDate ?? null,
    };
  }

  async getRewards(playerId: string) {
    return this.rewards.listForPlayer(playerId);
  }

  // --- internals ---

  /** Detect + grant a milestone once per cycle; credit rewards points via the seam (FR-007–010). */
  private async handleMilestone(
    profile: StreakProfile,
    kind: StreakKind,
    streak: number,
    now: Date,
  ): Promise<EarnedReward[]> {
    const hit = milestoneHit(streak);
    if (hit === null) return [];
    const cycle = kind === 'login' ? (profile.loginMilestonesThisCycle ??= []) : (profile.playMilestonesThisCycle ??= []);
    if (cycle.includes(hit)) return [];

    const points = rewardFor(kind, hit);
    const credit = await this.points.creditBonus(profile.playerId, points, `streak_${kind}_milestone_${hit}`);
    await this.rewards.append({
      playerId: profile.playerId,
      rewardId: ulid(),
      type: `${kind}_milestone`,
      milestone: hit,
      points,
      streakCount: streak,
      bonusTxnTimestamp: credit.bonusTxnTimestamp,
      createdAt: now.toISOString(),
    });
    cycle.push(hit);
    return [{ type: `${kind}_milestone`, milestone: hit, points }];
  }

  /** Backfill missed days as streak-broken so the heat map reflects them (FR-006 / U1). */
  private async backfillMissedDays(playerId: string, missedDays: string[]): Promise<void> {
    for (const date of missedDays) {
      await this.mergeActivity(playerId, date, { streakBroken: true });
    }
  }

  /** Read-merge-write a day's activity row (preserves the other streak's flag). */
  private async mergeActivity(playerId: string, date: string, patch: Partial<DailyActivity>): Promise<void> {
    const existing = await this.repo.getActivity(playerId, date);
    const row: DailyActivity = {
      playerId,
      date,
      loggedIn: existing?.loggedIn ?? false,
      played: existing?.played ?? false,
      freezeUsed: existing?.freezeUsed ?? false,
      streakBroken: existing?.streakBroken ?? false,
      loginStreakAtDay: existing?.loginStreakAtDay,
      playStreakAtDay: existing?.playStreakAtDay,
      ...patch,
    };
    await this.repo.putActivity(row);
  }

  private async getOrCreate(playerId: string, now: Date, persist = true): Promise<StreakProfile> {
    const existing = await this.repo.getProfile(playerId);
    if (existing) return existing;
    const fresh: StreakProfile = {
      playerId,
      loginStreak: 0,
      playStreak: 0,
      bestLoginStreak: 0,
      bestPlayStreak: 0,
      freezesAvailable: 0,
      freezesUsedThisMonth: 0,
      loginMilestonesThisCycle: [],
      playMilestonesThisCycle: [],
      updatedAt: now.toISOString(),
    };
    if (persist) await this.repo.putProfile(fresh);
    return fresh;
  }

  private result(p: StreakProfile, changed: boolean, freezeConsumed: boolean, rewardsEarned: EarnedReward[]): StreakActionResult {
    return {
      loginStreak: capForDisplay(p.loginStreak),
      playStreak: capForDisplay(p.playStreak),
      changed,
      freezeConsumed,
      rewardsEarned,
    };
  }
}
