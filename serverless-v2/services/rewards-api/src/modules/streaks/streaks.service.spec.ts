import { StreaksService } from './streaks.service';
import { StreaksRepository } from './streaks.repository';
import { StreakRewardsRepository } from './streak-rewards.repository';
import { FreezeService } from './freeze.service';
import { PointsService } from '../points/points.service';
import { StreakProfile } from '../../shared-types/streaks';

function profile(overrides: Partial<StreakProfile> = {}): StreakProfile {
  return {
    playerId: 'p1', loginStreak: 0, playStreak: 0, bestLoginStreak: 0, bestPlayStreak: 0,
    freezesAvailable: 0, freezesUsedThisMonth: 0, loginMilestonesThisCycle: [], playMilestonesThisCycle: [],
    updatedAt: 'x', ...overrides,
  };
}

describe('StreaksService', () => {
  let repo: jest.Mocked<Pick<StreaksRepository, 'getProfile' | 'putProfile' | 'getActivity' | 'putActivity'>>;
  let rewards: jest.Mocked<Pick<StreakRewardsRepository, 'append' | 'listForPlayer'>>;
  let freeze: jest.Mocked<Pick<FreezeService, 'ensureMonthlyGrant' | 'protectDay' | 'getFreezes'>>;
  let points: jest.Mocked<Pick<PointsService, 'creditBonus'>>;
  let service: StreaksService;
  let stored: StreakProfile | null;

  beforeEach(() => {
    stored = null;
    repo = {
      getProfile: jest.fn(async () => stored),
      putProfile: jest.fn(async (p: StreakProfile) => { stored = p; }),
      getActivity: jest.fn(async () => null),
      putActivity: jest.fn(),
    } as never;
    rewards = { append: jest.fn(), listForPlayer: jest.fn() } as never;
    freeze = {
      ensureMonthlyGrant: jest.fn(() => false),
      protectDay: jest.fn(async () => ({ protected: false, consumed: false })),
      getFreezes: jest.fn(),
    } as never;
    points = {
      creditBonus: jest.fn(async () => ({ monthlyPoints: 0, lifetimePoints: 0, currentTier: 1, tierChanged: false, bonusTxnTimestamp: 1 })),
    } as never;
    service = new StreaksService(repo as never, rewards as never, freeze as never, points as never);
  });

  it('increments the login streak on a consecutive day (FR-001)', async () => {
    stored = profile({ loginStreak: 4, lastLoginDate: '2026-06-01' });
    const res = await service.checkIn('p1', new Date('2026-06-02T08:00:00.000Z'));
    expect(res.loginStreak).toBe(5);
    expect(res.changed).toBe(true);
  });

  it('is idempotent for a repeat same-day check-in (no double-credit) (SC-002/003)', async () => {
    stored = profile({ loginStreak: 3, lastLoginDate: '2026-06-02', loginMilestonesThisCycle: [3] });
    const res = await service.checkIn('p1', new Date('2026-06-02T20:00:00.000Z'));
    expect(res.changed).toBe(false);
    expect(points.creditBonus).not.toHaveBeenCalled();
  });

  it('credits a reward via the rewards seam when a milestone is hit (FR-007/009)', async () => {
    stored = profile({ loginStreak: 2, lastLoginDate: '2026-06-01' });
    const res = await service.checkIn('p1', new Date('2026-06-02T08:00:00.000Z')); // → streak 3
    expect(res.loginStreak).toBe(3);
    expect(points.creditBonus).toHaveBeenCalledWith('p1', 50, 'streak_login_milestone_3');
    expect(rewards.append).toHaveBeenCalledWith(expect.objectContaining({ type: 'login_milestone', milestone: 3, points: 50 }));
    expect(res.rewardsEarned).toEqual([{ type: 'login_milestone', milestone: 3, points: 50 }]);
  });

  it('does not re-credit a milestone already earned this cycle (FR-008)', async () => {
    stored = profile({ loginStreak: 2, lastLoginDate: '2026-06-01', loginMilestonesThisCycle: [3] });
    await service.checkIn('p1', new Date('2026-06-02T08:00:00.000Z')); // → streak 3, already earned
    expect(points.creditBonus).not.toHaveBeenCalled();
  });

  it('resets and clears the milestone cycle after a missed day (FR-003/008)', async () => {
    stored = profile({ loginStreak: 8, lastLoginDate: '2026-05-30', loginMilestonesThisCycle: [3, 7] });
    const res = await service.checkIn('p1', new Date('2026-06-02T08:00:00.000Z')); // gap > 1 → reset
    expect(res.loginStreak).toBe(1);
    expect(stored?.loginMilestonesThisCycle).toEqual([]);
  });

  it('advances the play streak independently of login (FR-002)', async () => {
    stored = profile({ playStreak: 1, lastPlayDate: '2026-06-01' });
    const res = await service.recordHand('p1', new Date('2026-06-02T08:00:00.000Z'));
    expect(res.playStreak).toBe(2);
  });
});
