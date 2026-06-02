import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';
import { StreaksRepository } from '../src/modules/streaks/streaks.repository';
import { dayKey, addDays } from '../src/config/streaks.rules';

const today = dayKey(new Date());
const yesterday = addDays(today, -1);

describe('Streaks Play (e2e) — US2', () => {
  let app: INestApplication;
  let repo: StreaksRepository;

  beforeAll(async () => {
    app = await createTestApp();
    repo = app.get(StreaksRepository);
  });
  afterAll(async () => app.close());

  const hand = (playerId: string) =>
    request(app.getHttpServer()).post('/internal/streaks/hand-completed').send({ playerId, handId: 'h1' });

  it('first completed hand sets the play streak to 1 (FR-005)', async () => {
    const p = uniquePlayerId('play');
    const res = await hand(p).expect(200);
    expect(res.body.data.playStreak).toBe(1);
  });

  it('advances on a consecutive day and is idempotent within a day (FR-002/SC-002)', async () => {
    const p = uniquePlayerId('play');
    await repo.putProfile({
      playerId: p, loginStreak: 0, playStreak: 2, bestLoginStreak: 0, bestPlayStreak: 2,
      lastPlayDate: yesterday, freezesAvailable: 0, freezesUsedThisMonth: 0,
      loginMilestonesThisCycle: [], playMilestonesThisCycle: [], updatedAt: new Date().toISOString(),
    });
    const r1 = await hand(p).expect(200); // → 3
    expect(r1.body.data.playStreak).toBe(3);
    const r2 = await hand(p).expect(200); // same day → unchanged
    expect(r2.body.data.playStreak).toBe(3);
    expect(r2.body.data.changed).toBe(false);
  });

  it('login and play streaks are independent', async () => {
    const p = uniquePlayerId('play');
    await request(app.getHttpServer()).post('/api/v1/player/streaks/check-in').set('X-Player-Id', p).expect(200);
    const res = await hand(p).expect(200);
    expect(res.body.data.loginStreak).toBe(1);
    expect(res.body.data.playStreak).toBe(1);
  });
});
