import { TiersService } from './tiers.service';
import { PlayersRepository } from '../points/players.repository';
import { NotificationsService } from '../notifications/notifications.service';
import { PlayerProfile } from '../../shared-types';

function makePlayer(overrides: Partial<PlayerProfile> = {}): PlayerProfile {
  return {
    playerId: 'p1',
    displayName: 'P1',
    currentTier: 1,
    monthlyPoints: 0,
    lifetimePoints: 0,
    tierFloor: 1,
    monthKey: '2026-05',
    milestonesAwarded: [],
    tierOverride: null,
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('TiersService', () => {
  let players: jest.Mocked<Pick<PlayersRepository, 'update' | 'scanAll' | 'put' | 'get'>>;
  let notifications: jest.Mocked<Pick<NotificationsService, 'create'>>;
  let service: TiersService;

  beforeEach(() => {
    players = { update: jest.fn(), scanAll: jest.fn(), put: jest.fn(), get: jest.fn() } as never;
    notifications = { create: jest.fn() } as never;
    service = new TiersService(players as never, notifications as never);
  });

  const now = new Date('2026-05-15T12:00:00.000Z');

  describe('evaluateUpgrade (FR-007)', () => {
    it('upgrades Bronze→Silver when crossing 500 and notifies', async () => {
      const p = makePlayer({ monthlyPoints: 500, currentTier: 1 });
      const change = await service.evaluateUpgrade(p, now);
      expect(change).toMatchObject({ changed: true, from: 1, to: 2 });
      expect(p.currentTier).toBe(2);
      expect(notifications.create).toHaveBeenCalledWith('p1', 'tier_upgrade', expect.any(String), expect.any(String));
    });

    it('jumps multiple thresholds at once (Bronze→Platinum)', async () => {
      const p = makePlayer({ monthlyPoints: 10000, currentTier: 1 });
      const change = await service.evaluateUpgrade(p, now);
      expect(change.to).toBe(4);
      expect(p.currentTier).toBe(4);
    });

    it('does not change or notify when below next threshold', async () => {
      const p = makePlayer({ monthlyPoints: 499, currentTier: 1 });
      const change = await service.evaluateUpgrade(p, now);
      expect(change.changed).toBe(false);
      expect(notifications.create).not.toHaveBeenCalled();
    });
  });

  describe('ensureCurrentMonth (FR-008/FR-009 rollover + floor)', () => {
    it('rolls a stale Platinum player to Gold with monthly 0 and downgrade notice', async () => {
      const p = makePlayer({ monthKey: '2026-04', currentTier: 4, monthlyPoints: 12000 });
      const rolled = await service.ensureCurrentMonth(p, now);
      expect(rolled).toBe(true);
      expect(p.monthlyPoints).toBe(0);
      expect(p.currentTier).toBe(3); // Platinum → Gold (one-tier drop)
      expect(p.monthKey).toBe('2026-05');
      expect(notifications.create).toHaveBeenCalledWith('p1', 'tier_downgrade', expect.any(String), expect.any(String));
    });

    it('keeps a stale Bronze player at Bronze (no downgrade notice)', async () => {
      const p = makePlayer({ monthKey: '2026-04', currentTier: 1, monthlyPoints: 100 });
      await service.ensureCurrentMonth(p, now);
      expect(p.currentTier).toBe(1);
      expect(p.monthlyPoints).toBe(0);
      expect(notifications.create).not.toHaveBeenCalled();
    });

    it('is a no-op within the current month', async () => {
      const p = makePlayer({ monthKey: '2026-05', currentTier: 3, monthlyPoints: 2500 });
      const rolled = await service.ensureCurrentMonth(p, now);
      expect(rolled).toBe(false);
      expect(p.currentTier).toBe(3);
      expect(p.monthlyPoints).toBe(2500);
    });
  });

  describe('effectiveTier (FR-023 override)', () => {
    it('honors an unexpired override and ignores an expired one', () => {
      const active = makePlayer({ currentTier: 1, tierOverride: { tier: 4, expiresAt: '2026-06-01T00:00:00.000Z' } });
      expect(service.effectiveTier(active, now)).toBe(4);
      const expired = makePlayer({ currentTier: 2, tierOverride: { tier: 4, expiresAt: '2026-05-01T00:00:00.000Z' } });
      expect(service.effectiveTier(expired, now)).toBe(2);
    });
  });
});
