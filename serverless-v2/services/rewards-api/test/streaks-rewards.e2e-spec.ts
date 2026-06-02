import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';
import { StreaksRepository } from '../src/modules/streaks/streaks.repository';
import { StreakRewardsRepository } from '../src/modules/streaks/streak-rewards.repository';
import { PlayersRepository } from '../src/modules/points/players.repository';
import { TransactionsRepository } from '../src/modules/points/transactions.repository';
import { dayKey, addDays } from '../src/config/streaks.rules';

const today = dayKey(new Date());
const yesterday = addDays(today, -1);
const mk = new Date().toISOString().slice(0, 7);

describe('Streaks → Rewards integration (e2e) — US3 / FR-009', () => {
  let app: INestApplication;
  let streaks: StreaksRepository;
  let streakRewards: StreakRewardsRepository;
  let players: PlayersRepository;
  let txns: TransactionsRepository;

  beforeAll(async () => {
    app = await createTestApp();
    streaks = app.get(StreaksRepository);
    streakRewards = app.get(StreakRewardsRepository);
    players = app.get(PlayersRepository);
    txns = app.get(TransactionsRepository);
  });
  afterAll(async () => app.close());

  const checkIn = (p: string) => request(app.getHttpServer()).post('/api/v1/player/streaks/check-in').set('X-Player-Id', p);

  it('a 7-day login milestone records a streak reward AND credits the rewards ledger, crossing a tier (SC-004/005)', async () => {
    const p = uniquePlayerId('seam');
    // streak about to hit 7
    await streaks.putProfile({
      playerId: p, loginStreak: 6, playStreak: 0, bestLoginStreak: 6, bestPlayStreak: 0,
      lastLoginDate: yesterday, freezesAvailable: 0, freezesUsedThisMonth: 0,
      loginMilestonesThisCycle: [3], playMilestonesThisCycle: [], updatedAt: new Date().toISOString(),
    });
    // rewards profile just below the Silver threshold (500) → +150 should cross it
    await players.put({
      playerId: p, displayName: p, currentTier: 1, monthlyPoints: 480, lifetimePoints: 480,
      tierFloor: 1, monthKey: mk, milestonesAwarded: [], tierOverride: null,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });

    const res = await checkIn(p).expect(200);
    expect(res.body.data.loginStreak).toBe(7);
    expect(res.body.data.rewardsEarned).toEqual([{ type: 'login_milestone', milestone: 7, points: 150 }]);

    // (a) streak reward recorded
    const rewards = await streakRewards.listForPlayer(p);
    expect(rewards.some((r) => r.milestone === 7 && r.points === 150 && r.type === 'login_milestone')).toBe(true);

    // (b) bonus entry in the rewards ledger
    const ledger = await txns.query(p, 50, 0);
    const bonus = ledger.items.find((e) => e.type === 'bonus' && e.reason === 'streak_login_milestone_7');
    expect(bonus?.earnedPoints).toBe(150);

    // (c) rewards balance increased by exactly the reward, and (d) tier advanced to Silver
    const profile = await players.get(p);
    expect(profile?.monthlyPoints).toBe(630);
    expect(profile?.lifetimePoints).toBe(630);
    expect(profile?.currentTier).toBe(2); // Bronze → Silver via the streak bonus
  });

  it('a repeat same-day check-in does NOT credit a second bonus (idempotency, SC-003)', async () => {
    const p = uniquePlayerId('seam2');
    await streaks.putProfile({
      playerId: p, loginStreak: 2, playStreak: 0, bestLoginStreak: 2, bestPlayStreak: 0,
      lastLoginDate: yesterday, freezesAvailable: 0, freezesUsedThisMonth: 0,
      loginMilestonesThisCycle: [], playMilestonesThisCycle: [], updatedAt: new Date().toISOString(),
    });
    await checkIn(p).expect(200); // → streak 3, milestone 3 → +50

    const after1 = await players.get(p);
    const monthly1 = after1?.monthlyPoints ?? 0;

    await checkIn(p).expect(200); // same day → no streak change, no new reward
    const after2 = await players.get(p);
    expect(after2?.monthlyPoints).toBe(monthly1); // unchanged — no double credit

    const bonusEntries = (await txns.query(p, 50, 0)).items.filter((e) => e.type === 'bonus');
    expect(bonusEntries.length).toBe(1);
  });
});
