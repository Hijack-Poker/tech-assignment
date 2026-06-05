import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';

describe('Leaderboard (e2e) — US4', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });

  async function award(playerId: string, bigBlind: number, times = 1) {
    for (let i = 0; i < times; i++) {
      await request(app.getHttpServer()).post('/api/v1/points/award').send({ playerId, bigBlind, dealtIn: true });
    }
  }

  it('ranks players by monthly points and returns own rank even outside the top (FR-011/012)', async () => {
    const whale = uniquePlayerId('whale');
    const minnow = uniquePlayerId('minnow');
    await award(whale, 10, 3); // 30 pts
    await award(minnow, 0.5, 1); // 2 pts

    const res = await request(app.getHttpServer())
      .get('/api/v1/leaderboard?limit=50')
      .set('X-Player-Id', minnow)
      .expect(200);

    const entries = res.body.data.entries as { displayName: string; monthlyPoints: number }[];
    // ranking is monotonic non-increasing
    for (let i = 1; i < entries.length; i++) {
      expect(entries[i - 1].monthlyPoints).toBeGreaterThanOrEqual(entries[i].monthlyPoints);
    }
    // own rank present for the caller
    expect(res.body.data.ownRank).not.toBeNull();
    expect(res.body.data.ownRank.monthlyPoints).toBe(2);
  });

  it('caps the returned list at the requested limit', async () => {
    const p = uniquePlayerId('lim');
    await award(p, 2, 1);
    const res = await request(app.getHttpServer())
      .get('/api/v1/leaderboard?limit=1')
      .set('X-Player-Id', p)
      .expect(200);
    expect(res.body.data.entries.length).toBeLessThanOrEqual(1);
  });
});
