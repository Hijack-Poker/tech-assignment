import { FreezeService } from './freeze.service';
import { FreezeRepository } from './freeze.repository';
import { StreakProfile } from '../../shared-types/streaks';

function profile(overrides: Partial<StreakProfile> = {}): StreakProfile {
  return {
    playerId: 'p1', loginStreak: 0, playStreak: 0, bestLoginStreak: 0, bestPlayStreak: 0,
    freezesAvailable: 0, freezesUsedThisMonth: 0, loginMilestonesThisCycle: [], playMilestonesThisCycle: [],
    updatedAt: 'x', ...overrides,
  };
}

describe('FreezeService', () => {
  let repo: jest.Mocked<Pick<FreezeRepository, 'get' | 'append' | 'listForPlayer'>>;
  let service: FreezeService;
  const now = new Date('2026-06-15T12:00:00.000Z');

  beforeEach(() => {
    repo = { get: jest.fn(async () => null), append: jest.fn(), listForPlayer: jest.fn() } as never;
    service = new FreezeService(repo as never);
  });

  describe('ensureMonthlyGrant (FR-011)', () => {
    it('grants one freeze and resets the monthly counter on a new month', () => {
      const p = profile({ freezesAvailable: 0, lastFreezeGrantMonth: '2026-05', freezesUsedThisMonth: 1 });
      expect(service.ensureMonthlyGrant(p, now)).toBe(true);
      expect(p.freezesAvailable).toBe(1);
      expect(p.freezesUsedThisMonth).toBe(0);
      expect(p.lastFreezeGrantMonth).toBe('2026-06');
    });
    it('is a no-op within the same month', () => {
      const p = profile({ freezesAvailable: 1, lastFreezeGrantMonth: '2026-06' });
      expect(service.ensureMonthlyGrant(p, now)).toBe(false);
      expect(p.freezesAvailable).toBe(1);
    });
  });

  describe('protectDay (FR-012/014/015)', () => {
    it('consumes a freeze when available and records history (free_monthly first)', async () => {
      const p = profile({ freezesAvailable: 1, lastFreezeGrantMonth: '2026-06', freezesUsedThisMonth: 0 });
      const res = await service.protectDay(p, '2026-06-14', now);
      expect(res).toEqual({ protected: true, consumed: true });
      expect(p.freezesAvailable).toBe(0);
      expect(p.freezesUsedThisMonth).toBe(1);
      expect(repo.append).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-06-14', source: 'free_monthly' }));
    });
    it('protects for free if that day was already frozen (cross-streak)', async () => {
      repo.get.mockResolvedValueOnce({ playerId: 'p1', date: '2026-06-14', source: 'free_monthly', createdAt: 'x' });
      const p = profile({ freezesAvailable: 1, lastFreezeGrantMonth: '2026-06' });
      const res = await service.protectDay(p, '2026-06-14', now);
      expect(res).toEqual({ protected: true, consumed: false });
      expect(p.freezesAvailable).toBe(1); // not consumed twice
      expect(repo.append).not.toHaveBeenCalled();
    });
    it('does not protect when no freeze is available', async () => {
      const p = profile({ freezesAvailable: 0, lastFreezeGrantMonth: '2026-06' });
      const res = await service.protectDay(p, '2026-06-14', now);
      expect(res).toEqual({ protected: false, consumed: false });
    });
  });
});
