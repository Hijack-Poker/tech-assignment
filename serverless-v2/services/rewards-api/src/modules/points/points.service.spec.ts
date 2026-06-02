import { PointsService } from './points.service';
import { PlayersRepository } from './players.repository';
import { TransactionsRepository } from './transactions.repository';
import { TiersService } from '../tiers/tiers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { LeaderboardRepository } from '../leaderboard/leaderboard.repository';
import { PlayerProfile, LedgerEntry } from '../../shared-types';

describe('PointsService.award (FR-001..FR-003, FR-006, FR-026)', () => {
  let players: jest.Mocked<Pick<PlayersRepository, 'get' | 'put' | 'update'>>;
  let transactions: { append: jest.Mock; query: jest.Mock };
  let tiers: jest.Mocked<Pick<TiersService, 'ensureCurrentMonth' | 'effectiveTier' | 'evaluateUpgrade'>>;
  let notifications: jest.Mocked<Pick<NotificationsService, 'create'>>;
  let leaderboard: { upsert: jest.Mock };
  let service: PointsService;
  let stored: PlayerProfile | null;

  beforeEach(() => {
    stored = null;
    players = {
      get: jest.fn(async () => stored),
      put: jest.fn(async (p: PlayerProfile) => {
        stored = p;
      }),
      update: jest.fn(),
    } as never;
    transactions = { append: jest.fn(async (e: { timestamp: number }) => e.timestamp), query: jest.fn() };
    tiers = {
      ensureCurrentMonth: jest.fn(async () => false),
      effectiveTier: jest.fn((p: PlayerProfile) => p.currentTier),
      evaluateUpgrade: jest.fn(async (p: PlayerProfile) => ({ changed: false, from: p.currentTier, to: p.currentTier })),
    } as never;
    notifications = { create: jest.fn() } as never;
    leaderboard = { upsert: jest.fn() };
    service = new PointsService(
      players as never,
      transactions as never,
      tiers as never,
      notifications as never,
      leaderboard as never,
    );
  });

  it('creditBonus writes a bonus entry, bumps monthly+lifetime, and re-evaluates tier (streaks seam FR-009)', async () => {
    stored = {
      playerId: 'p1', displayName: 'P1', currentTier: 1, monthlyPoints: 480, lifetimePoints: 480,
      tierFloor: 1, monthKey: '2026-06', milestonesAwarded: [], tierOverride: null, createdAt: 'x', updatedAt: 'x',
    };
    const res = await service.creditBonus('p1', 150, 'streak_login_milestone_7');
    const entry = transactions.append.mock.calls[0][0];
    expect(entry.type).toBe('bonus');
    expect(entry.earnedPoints).toBe(150);
    expect(entry.reason).toBe('streak_login_milestone_7');
    expect(res.monthlyPoints).toBe(630);
    expect(res.lifetimePoints).toBe(630);
    expect(tiers.evaluateUpgrade).toHaveBeenCalled(); // tier re-evaluated after the credit
    expect(typeof res.bonusTxnTimestamp).toBe('number');
  });

  it('sitting-out (dealtIn=false) awards nothing and writes no ledger entry (FR-001)', async () => {
    const res = await service.award({ playerId: 'p1', bigBlind: 5, dealtIn: false });
    expect(res).toMatchObject({ awarded: 0, skipped: 'sitting_out' });
    expect(transactions.append).not.toHaveBeenCalled();
  });

  it('auto-creates a Bronze profile and awards base×1.0 at $5 BB (FR-006, FR-002/003)', async () => {
    const res = await service.award({ playerId: 'p1', bigBlind: 5, dealtIn: true, tableStakes: '2/5' });
    expect(players.put).toHaveBeenCalled(); // profile auto-created
    const entry = transactions.append.mock.calls[0][0] as LedgerEntry;
    expect(entry.basePoints).toBe(5);
    expect(entry.multiplier).toBe(1.0);
    expect(entry.earnedPoints).toBe(5);
    expect(entry.type).toBe('gameplay');
    expect(res.monthlyPoints).toBe(5);
    expect(res.lifetimePoints).toBe(5);
  });

  it('applies the Gold multiplier (1.5) for an existing Gold player at $0.25 BB', async () => {
    stored = {
      playerId: 'p1', displayName: 'P1', currentTier: 3, monthlyPoints: 2000, lifetimePoints: 2000,
      tierFloor: 2, monthKey: '2026-05', milestonesAwarded: [500, 1000], tierOverride: null,
      createdAt: 'x', updatedAt: 'x',
    };
    const res = await service.award({ playerId: 'p1', bigBlind: 0.25, dealtIn: true });
    const entry = transactions.append.mock.calls[0][0] as LedgerEntry;
    expect(entry.basePoints).toBe(1);
    expect(entry.multiplier).toBe(1.5);
    expect(entry.earnedPoints).toBe(1.5);
    expect(res.monthlyPoints).toBe(2001.5);
  });

  it('runs lazy month-rollover before awarding (T065)', async () => {
    stored = {
      playerId: 'p1', displayName: 'P1', currentTier: 4, monthlyPoints: 12000, lifetimePoints: 12000,
      tierFloor: 3, monthKey: '2026-04', milestonesAwarded: [500, 1000, 2500, 5000], tierOverride: null,
      createdAt: 'x', updatedAt: 'x',
    };
    await service.award({ playerId: 'p1', bigBlind: 5, dealtIn: true });
    expect(tiers.ensureCurrentMonth).toHaveBeenCalled();
  });
});
