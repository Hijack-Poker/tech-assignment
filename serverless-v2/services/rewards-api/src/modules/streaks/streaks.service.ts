import { Injectable } from '@nestjs/common';
import { ulid } from 'ulid';
import { StreaksRepository } from './streaks.repository';
import { StreakRewardsRepository } from './streak-rewards.repository';
import { FreezeService } from './freeze.service';
import { PointsService } from '../points/points.service';
import { StreakProfile, DailyActivity } from '../../shared-types/streaks';
import { dayKey, daysBetween, addDays, missedDaysBetween, milestoneHit, nextMilestone } from '../../config/streaks.rules';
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

interface Transition {
  streak: number;
  sameDay: boolean;
  broken: boolean;
  usedFreeze: boolean;
  brokenDays: string[];
  freezeDay: string | null;
}

@Injectable()
export class StreaksService {
  constructor(
    private readonly repo: StreaksRepository,
    private readonly rewards: StreakRewardsRepository,
    private readonly freeze: FreezeService,
    private readonly points: PointsService,
  ) {}

  /** Daily login check-in (FR-001). Idempotent per UTC day. */
  async checkIn(playerId: string, now = new Date()): Promise<StreakActionResult> {
    const profile = await this.getOrCreate(playerId, now);
    this.freeze.ensureMonthlyGrant(profile, now);
    const todayKey = dayKey(now);
    const t = await this.resolveTransition(profile, profile.loginStreak, profile.lastLoginDate, todayKey, now);

    if (t.sameDay) return this.result(profile, false, false, []);

    if (t.broken) profile.loginMilestonesThisCycle = [];
    profile.loginStreak = t.streak;
    profile.bestLoginStreak = Math.max(profile.bestLoginStreak, t.streak);
    profile.lastLoginDate = todayKey;
    profile.updatedAt = now.toISOString();

    await this.backfill(playerId, t);
    await this.mergeActivity(playerId, todayKey, { loggedIn: true, loginStreakAtDay: t.streak });

    const rewardsEarned = await this.handleMilestone(profile, 'login', t.streak, now);
    await this.repo.putProfile(profile);
    return this.result(profile, true, t.usedFreeze, rewardsEarned);
  }

  /** A completed hand advances the play streak (FR-002). Idempotent per UTC day. */
  async recordHand(playerId: string, completedAt = new Date()): Promise<StreakActionResult> {
    const profile = await this.getOrCreate(playerId, completedAt);
    this.freeze.ensureMonthlyGrant(profile, completedAt);
    const todayKey = dayKey(completedAt);
    const t = await this.resolveTransition(profile, profile.playStreak, profile.lastPlayDate, todayKey, completedAt);

    if (t.sameDay) return this.result(profile, false, false, []);

    if (t.broken) profile.playMilestonesThisCycle = [];
    profile.playStreak = t.streak;
    profile.bestPlayStreak = Math.max(profile.bestPlayStreak, t.streak);
    profile.lastPlayDate = todayKey;
    profile.updatedAt = completedAt.toISOString();

    await this.backfill(playerId, t);
    await this.mergeActivity(playerId, todayKey, { played: true, playStreakAtDay: t.streak });

    const rewardsEarned = await this.handleMilestone(profile, 'play', t.streak, completedAt);
    await this.repo.putProfile(profile);
    return this.result(profile, true, t.usedFreeze, rewardsEarned);
  }

  async getState(playerId: string, now = new Date()) {
    const p = await this.getOrCreate(playerId, now);
    if (this.freeze.ensureMonthlyGrant(p, now)) await this.repo.putProfile(p);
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

  async getFreezes(playerId: string, now = new Date()) {
    const p = await this.getOrCreate(playerId, now);
    if (this.freeze.ensureMonthlyGrant(p, now)) await this.repo.putProfile(p);
    return this.freeze.getFreezes(playerId, p);
  }

  /** Month of activity with per-day heat-map state; absent days filled as 'none' (FR-017). */
  async getCalendar(playerId: string, monthKey: string) {
    const rows = await this.repo.queryMonth(playerId, monthKey);
    const byDate = new Map(rows.map((r) => [r.date, r]));
    const year = Number(monthKey.slice(0, 4));
    const month = Number(monthKey.slice(5, 7));
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const date = `${monthKey}-${String(d).padStart(2, '0')}`;
      const row = byDate.get(date);
      days.push({
        date,
        activity: activityState(row),
        loginStreak: row?.loginStreakAtDay ?? 0,
        playStreak: row?.playStreakAtDay ?? 0,
      });
    }
    return { month: monthKey, days };
  }

  // --- internals ---

  /** Decide the next streak value, consulting the freeze service for a single missed day. */
  private async resolveTransition(
    profile: StreakProfile,
    prev: number,
    lastKey: string | null | undefined,
    todayKey: string,
    now: Date,
  ): Promise<Transition> {
    const base = { sameDay: false, broken: false, usedFreeze: false, brokenDays: [] as string[], freezeDay: null };
    if (!lastKey) return { streak: 1, ...base };
    if (lastKey === todayKey) return { streak: prev, ...base, sameDay: true };

    const gap = daysBetween(lastKey, todayKey);
    if (gap === 1) return { streak: prev + 1, ...base };

    if (gap === 2) {
      const missedDay = addDays(lastKey, 1);
      const protect = await this.freeze.protectDay(profile, missedDay, now);
      if (protect.protected) {
        return { streak: prev + 1, ...base, usedFreeze: protect.consumed, freezeDay: missedDay };
      }
      return { streak: 1, ...base, broken: true, brokenDays: [missedDay] };
    }
    return { streak: 1, ...base, broken: true, brokenDays: missedDaysBetween(lastKey, todayKey) };
  }

  private async backfill(playerId: string, t: Transition): Promise<void> {
    for (const date of t.brokenDays) await this.mergeActivity(playerId, date, { streakBroken: true });
    if (t.freezeDay) await this.mergeActivity(playerId, t.freezeDay, { freezeUsed: true });
  }

  private async handleMilestone(profile: StreakProfile, kind: StreakKind, streak: number, now: Date): Promise<EarnedReward[]> {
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

  private async getOrCreate(playerId: string, now: Date): Promise<StreakProfile> {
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
    await this.repo.putProfile(fresh);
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

/** Heat-map activity state from a day's flags (FR-017). */
function activityState(row?: DailyActivity): 'none' | 'login_only' | 'played' | 'freeze' | 'broken' {
  if (!row) return 'none';
  if (row.streakBroken) return 'broken';
  if (row.freezeUsed) return 'freeze';
  if (row.played) return 'played';
  if (row.loggedIn) return 'login_only';
  return 'none';
}
