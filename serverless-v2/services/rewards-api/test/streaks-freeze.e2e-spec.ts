import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';
import { StreaksRepository } from '../src/modules/streaks/streaks.repository';
import { dayKey, addDays, monthOf } from '../src/config/streaks.rules';

const today = dayKey(new Date());
const twoDaysAgo = addDays(today, -2);
const threeDaysAgo = addDays(today, -3);
const thisMonth = monthOf(new Date());

describe('Streaks Freeze (e2e) — US4', () => {
  let app: INestApplication;
  let repo: StreaksRepository;

  beforeAll(async () => {
    app = await createTestApp();
    repo = app.get(StreaksRepository);
  });
  afterAll(async () => app.close());

  function seed(playerId: string, freezesAvailable: number, lastLoginDate: string) {
    return repo.putProfile({
      playerId, loginStreak: 5, playStreak: 0, bestLoginStreak: 5, bestPlayStreak: 0,
      lastLoginDate, freezesAvailable, freezesUsedThisMonth: 0, lastFreezeGrantMonth: thisMonth,
      loginMilestonesThisCycle: [], playMilestonesThisCycle: [], updatedAt: new Date().toISOString(),
    });
  }
  const checkIn = (p: string) => request(app.getHttpServer()).post('/api/v1/player/streaks/check-in').set('X-Player-Id', p);

  it('a freeze preserves the streak across one missed day and is consumed (FR-012/014)', async () => {
    const p = uniquePlayerId('frz');
    await seed(p, 1, twoDaysAgo); // exactly one missed day
    const res = await checkIn(p).expect(200);
    expect(res.body.data.loginStreak).toBe(6); // preserved
    expect(res.body.data.freezeConsumed).toBe(true);

    const freezes = await request(app.getHttpServer()).get('/api/v1/player/streaks/freezes').set('X-Player-Id', p).expect(200);
    expect(freezes.body.data.freezesAvailable).toBe(0);
    expect(freezes.body.data.history.length).toBe(1);
  });

  it('resets when no freeze is available for a missed day (FR-003)', async () => {
    const p = uniquePlayerId('frz');
    await seed(p, 0, twoDaysAgo);
    const res = await checkIn(p).expect(200);
    expect(res.body.data.loginStreak).toBe(1);
    expect(res.body.data.freezeConsumed).toBe(false);
  });

  it('resets after two consecutive missed days even with a freeze (FR-014)', async () => {
    const p = uniquePlayerId('frz');
    await seed(p, 1, threeDaysAgo); // two missed days
    const res = await checkIn(p).expect(200);
    expect(res.body.data.loginStreak).toBe(1); // freeze covers only one day
  });
});
