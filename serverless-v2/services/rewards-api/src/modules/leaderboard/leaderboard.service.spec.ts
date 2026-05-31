import { LeaderboardService } from './leaderboard.service';
import { LeaderboardEntry } from '../../shared-types';

describe('LeaderboardService.rank (FR-011/012/013)', () => {
  const service = new LeaderboardService({} as never);

  const rows: LeaderboardEntry[] = [
    { monthKey: '2026-05', playerId: 'a', displayName: 'A', tier: 2, monthlyPoints: 500, reachedAt: 100 },
    { monthKey: '2026-05', playerId: 'b', displayName: 'B', tier: 4, monthlyPoints: 9000, reachedAt: 50 },
    { monthKey: '2026-05', playerId: 'c', displayName: 'C', tier: 2, monthlyPoints: 500, reachedAt: 80 },
    { monthKey: '2026-05', playerId: 'd', displayName: 'D', tier: 3, monthlyPoints: 2000, reachedAt: 70 },
  ];

  it('orders by monthly points desc', () => {
    const ranked = service.rank(rows);
    expect(ranked.map((r) => r.playerId)).toEqual(['b', 'd', 'c', 'a']);
    expect(ranked[0].rank).toBe(1);
  });

  it('breaks ties by earliest reachedAt (c before a)', () => {
    const ranked = service.rank(rows);
    const c = ranked.find((r) => r.playerId === 'c')!;
    const a = ranked.find((r) => r.playerId === 'a')!;
    expect(c.rank).toBeLessThan(a.rank); // both 500 pts, c reached earlier
  });

  it('assigns dense sequential ranks starting at 1', () => {
    const ranked = service.rank(rows);
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 3, 4]);
  });
});
