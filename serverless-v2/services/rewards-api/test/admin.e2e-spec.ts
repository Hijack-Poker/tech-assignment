import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';

const ADMIN = process.env.ADMIN_API_TOKEN || 'local-admin';

describe('Admin (e2e) — US6', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });

  async function seed(playerId: string, bigBlind: number) {
    await request(app.getHttpServer()).post('/api/v1/points/award').send({ playerId, bigBlind, dealtIn: true });
  }

  it('rejects requests without a valid admin token (403)', async () => {
    await request(app.getHttpServer()).get('/admin/players/nobody/rewards').expect(403);
  });

  it('returns a player profile (FR-021)', async () => {
    const playerId = uniquePlayerId('adm');
    await seed(playerId, 10);
    const res = await request(app.getHttpServer())
      .get(`/admin/players/${playerId}/rewards`)
      .set('X-Admin-Token', ADMIN)
      .expect(200);
    expect(res.body.data.playerId).toBe(playerId);
    expect(res.body.data.recentTransactions.length).toBeGreaterThan(0);
  });

  it('adjusts points with a reason, writing an adjustment ledger entry and re-evaluating tier (FR-022)', async () => {
    const playerId = uniquePlayerId('adj');
    await seed(playerId, 10); // monthly 10
    const res = await request(app.getHttpServer())
      .post('/admin/points/adjust')
      .set('X-Admin-Token', ADMIN)
      .send({ playerId, points: 600, reason: 'goodwill' })
      .expect(201);
    expect(res.body.data.transaction.type).toBe('adjustment');
    expect(res.body.data.transaction.reason).toBe('goodwill');
    expect(res.body.data.monthlyPoints).toBe(610);
    expect(res.body.data.currentTier).toBe(2); // crossed 500 → Silver
  });

  it('floors monthly points at 0 on a large debit (edge case)', async () => {
    const playerId = uniquePlayerId('debit');
    await seed(playerId, 10); // monthly 10
    const res = await request(app.getHttpServer())
      .post('/admin/points/adjust')
      .set('X-Admin-Token', ADMIN)
      .send({ playerId, points: -999, reason: 'correction' })
      .expect(201);
    expect(res.body.data.monthlyPoints).toBe(0);
  });

  it('overrides a tier until expiry (FR-023)', async () => {
    const playerId = uniquePlayerId('ovr');
    await seed(playerId, 2);
    const res = await request(app.getHttpServer())
      .post('/admin/tier/override')
      .set('X-Admin-Token', ADMIN)
      .send({ playerId, tier: 4, expiresAt: '2999-01-01T00:00:00.000Z' })
      .expect(200);
    expect(res.body.data.tierOverride.tier).toBe(4);

    // Summary should now reflect the override tier (Platinum).
    const summary = await request(app.getHttpServer())
      .get('/api/v1/player/rewards')
      .set('X-Player-Id', playerId)
      .expect(200);
    expect(summary.body.data.tier.name).toBe('Platinum');
  });
});
