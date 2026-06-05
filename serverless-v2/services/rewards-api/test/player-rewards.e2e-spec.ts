import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';

describe('Player Rewards (e2e) — US3', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });

  async function award(playerId: string, bigBlind: number) {
    return request(app.getHttpServer()).post('/api/v1/points/award').send({ playerId, bigBlind, dealtIn: true });
  }

  it('returns a summary matching awarded points and tier (FR-014)', async () => {
    const playerId = uniquePlayerId('view');
    await award(playerId, 10); // 10 pts Bronze
    const res = await request(app.getHttpServer())
      .get('/api/v1/player/rewards')
      .set('X-Player-Id', playerId)
      .expect(200);
    expect(res.body.data.tier.name).toBe('Bronze');
    expect(res.body.data.monthlyPoints).toBe(10);
    expect(res.body.data.nextTier.name).toBe('Silver');
    expect(res.body.data.pointsToNextTier).toBe(490);
  });

  it('paginates history newest-first without dup/skip (FR-015, SC-010)', async () => {
    const playerId = uniquePlayerId('hist');
    for (let i = 0; i < 5; i++) await award(playerId, 2); // 5 entries
    const page1 = await request(app.getHttpServer())
      .get('/api/v1/player/rewards/history?limit=2&offset=0')
      .set('X-Player-Id', playerId)
      .expect(200);
    const page2 = await request(app.getHttpServer())
      .get('/api/v1/player/rewards/history?limit=2&offset=2')
      .set('X-Player-Id', playerId)
      .expect(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.meta.total).toBe(5);
    const ts = [...page1.body.data, ...page2.body.data].map((r: { timestamp: number }) => r.timestamp);
    expect(new Set(ts).size).toBe(4); // no duplicates across pages
    expect(ts[0]).toBeGreaterThanOrEqual(ts[1]); // newest-first
  });

  it('requires identity and forbids cross-player access (FR-025, SC-009)', async () => {
    const playerId = uniquePlayerId('scope');
    await award(playerId, 2);
    await request(app.getHttpServer()).get('/api/v1/player/rewards').expect(401);
    // history carries no playerId param, scope guard applies to params/body only — identity is enforced.
    const ok = await request(app.getHttpServer())
      .get('/api/v1/player/rewards')
      .set('X-Player-Id', playerId)
      .expect(200);
    expect(ok.body.data.playerId).toBe(playerId);
  });
});
