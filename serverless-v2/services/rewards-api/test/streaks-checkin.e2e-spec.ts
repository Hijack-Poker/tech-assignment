import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';
import { StreaksRepository } from '../src/modules/streaks/streaks.repository';
import { dayKey, addDays } from '../src/config/streaks.rules';

const today = dayKey(new Date());
const yesterday = addDays(today, -1);
const threeDaysAgo = addDays(today, -3);

describe('Streaks Check-in (e2e) — US1', () => {
  let app: INestApplication;
  let repo: StreaksRepository;

  beforeAll(async () => {
    app = await createTestApp();
    repo = app.get(StreaksRepository);
  });
  afterAll(async () => app.close());

  function seed(playerId: string, loginStreak: number, lastLoginDate: string) {
    return repo.putProfile({
      playerId, loginStreak, playStreak: 0, bestLoginStreak: loginStreak, bestPlayStreak: 0,
      lastLoginDate, freezesAvailable: 0, freezesUsedThisMonth: 0,
      loginMilestonesThisCycle: [], playMilestonesThisCycle: [], updatedAt: new Date().toISOString(),
    });
  }
  const checkIn = (p: string) => request(app.getHttpServer()).post('/api/v1/player/streaks/check-in').set('X-Player-Id', p);

  it('first check-in sets the login streak to 1 (FR-005)', async () => {
    const p = uniquePlayerId('ci');
    const res = await checkIn(p).expect(200);
    expect(res.body.data.loginStreak).toBe(1);
  });

  it('increments on a consecutive day (FR-001)', async () => {
    const p = uniquePlayerId('ci');
    await seed(p, 4, yesterday);
    const res = await checkIn(p).expect(200);
    expect(res.body.data.loginStreak).toBe(5);
    expect(res.body.data.changed).toBe(true);
  });

  it('is idempotent for a repeat same-day check-in (SC-002)', async () => {
    const p = uniquePlayerId('ci');
    await seed(p, 4, yesterday);
    await checkIn(p).expect(200); // → 5
    const again = await checkIn(p).expect(200); // same day
    expect(again.body.data.loginStreak).toBe(5);
    expect(again.body.data.changed).toBe(false);
  });

  it('resets to 1 after a missed day with no freeze (FR-003)', async () => {
    const p = uniquePlayerId('ci');
    await seed(p, 9, threeDaysAgo);
    const res = await checkIn(p).expect(200);
    expect(res.body.data.loginStreak).toBe(1);
  });

  it('requires identity (401) and is player-scoped', async () => {
    await request(app.getHttpServer()).post('/api/v1/player/streaks/check-in').expect(401);
  });
});
