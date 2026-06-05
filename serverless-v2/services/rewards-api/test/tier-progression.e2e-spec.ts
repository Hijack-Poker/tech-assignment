import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';
import { PlayersRepository } from '../src/modules/points/players.repository';
import { NotificationsRepository } from '../src/modules/notifications/notifications.repository';
import { monthKey } from '../src/config/rewards.rules';

describe('Tier Progression (e2e) — US2', () => {
  let app: INestApplication;
  let players: PlayersRepository;
  let notifications: NotificationsRepository;

  beforeAll(async () => {
    app = await createTestApp();
    players = app.get(PlayersRepository);
    notifications = app.get(NotificationsRepository);
  });

  afterAll(async () => {
    await app.close();
  });

  it('upgrades Bronze→Silver when crossing 500 and notifies; next hand uses 1.25x (US2 #1, FR-007/010)', async () => {
    const playerId = uniquePlayerId('tier');
    // Seed a Bronze player just below the Silver threshold.
    const nowKey = monthKey(new Date());
    await players.put({
      playerId, displayName: 'Climber', currentTier: 1, monthlyPoints: 499, lifetimePoints: 499,
      tierFloor: 1, monthKey: nowKey, milestonesAwarded: [], tierOverride: null,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });

    // Hand at $0.50 BB → 2 base × 1.0 (still Bronze for THIS hand) → monthly 501 → upgrade.
    const res1 = await request(app.getHttpServer())
      .post('/api/v1/points/award')
      .send({ playerId, bigBlind: 0.5, dealtIn: true })
      .expect(201);
    expect(res1.body.data.transaction.multiplier).toBe(1.0);
    expect(res1.body.data.monthlyPoints).toBe(501);
    expect(res1.body.data.currentTier).toBe(2);
    expect(res1.body.data.tierChanged).toBe(true);

    // A tier_upgrade notification exists.
    const notes = await notifications.listForPlayer(playerId);
    expect(notes.some((n) => n.type === 'tier_upgrade')).toBe(true);

    // Next hand at $0.50 BB now earns 2 × 1.25 = 2.5 (Silver multiplier applied).
    const res2 = await request(app.getHttpServer())
      .post('/api/v1/points/award')
      .send({ playerId, bigBlind: 0.5, dealtIn: true })
      .expect(201);
    expect(res2.body.data.transaction.multiplier).toBe(1.25);
    expect(res2.body.data.transaction.earnedPoints).toBe(2.5);
  });

  it('lazily rolls a stale Platinum player down to Gold on next award (US2 #3, FR-008/009)', async () => {
    const playerId = uniquePlayerId('reset');
    // Seed a Platinum player whose counters belong to a PAST month.
    await players.put({
      playerId, displayName: 'Veteran', currentTier: 4, monthlyPoints: 12000, lifetimePoints: 50000,
      tierFloor: 4, monthKey: '2000-01', milestonesAwarded: [500, 1000, 2500, 5000], tierOverride: null,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });

    const res = await request(app.getHttpServer())
      .post('/api/v1/points/award')
      .send({ playerId, bigBlind: 2, dealtIn: true })
      .expect(201);

    // Rolled to Gold (Platinum − 1), monthly reset to 0 then +5 (this hand at Gold 1.5 × 5 base... wait BB2→5 base)
    // BB 2 → 5 base × Gold 1.5 = 7.5; monthly was reset to 0 first.
    expect(res.body.data.currentTier).toBe(3);
    expect(res.body.data.transaction.multiplier).toBe(1.5);
    expect(res.body.data.monthlyPoints).toBe(7.5);

    const notes = await notifications.listForPlayer(playerId);
    expect(notes.some((n) => n.type === 'tier_downgrade')).toBe(true);
  });
});
