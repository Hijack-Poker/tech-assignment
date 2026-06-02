import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';

describe('Streaks Mobile access (e2e) — US6', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => app.close());

  it('supports idempotent check-in and lean, player-scoped reads via the mobile interface', async () => {
    const p = uniquePlayerId('mob');
    const hdr = { 'X-Player-Id': p };

    const ci1 = await request(app.getHttpServer()).post('/api/v1/player/streaks/check-in').set(hdr).expect(200);
    expect(ci1.body.data.loginStreak).toBe(1);
    const ci2 = await request(app.getHttpServer()).post('/api/v1/player/streaks/check-in').set(hdr).expect(200);
    expect(ci2.body.data.changed).toBe(false); // idempotent per day

    // Lean, consistent, scoped reads
    const state = await request(app.getHttpServer()).get('/api/v1/player/streaks').set(hdr).expect(200);
    expect(state.body.data).toHaveProperty('loginStreak');
    expect(state.body.data).toHaveProperty('nextLoginMilestone');

    await request(app.getHttpServer()).get('/api/v1/player/streaks/calendar').set(hdr).expect(200);
    await request(app.getHttpServer()).get('/api/v1/player/streaks/rewards').set(hdr).expect(200);
    await request(app.getHttpServer()).get('/api/v1/player/streaks/freezes').set(hdr).expect(200);
  });

  it('rejects unauthenticated access (401) — data is scoped to the identity', async () => {
    await request(app.getHttpServer()).get('/api/v1/player/streaks').expect(401);
    await request(app.getHttpServer()).get('/api/v1/player/streaks/freezes').expect(401);
  });
});
