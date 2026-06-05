import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';
import { StreaksRepository } from '../src/modules/streaks/streaks.repository';
import { monthOf } from '../src/config/streaks.rules';

const thisMonth = monthOf(new Date());

describe('Streaks Calendar / Dashboard (e2e) — US5', () => {
  let app: INestApplication;
  let repo: StreaksRepository;

  beforeAll(async () => {
    app = await createTestApp();
    repo = app.get(StreaksRepository);
  });
  afterAll(async () => app.close());

  it('returns a full month with the correct heat-map state per day (FR-017)', async () => {
    const p = uniquePlayerId('cal');
    const base = { playerId: p, loggedIn: false, played: false, freezeUsed: false, streakBroken: false };
    await repo.putActivity({ ...base, date: `${thisMonth}-02`, played: true, playStreakAtDay: 3 });
    await repo.putActivity({ ...base, date: `${thisMonth}-03`, loggedIn: true, loginStreakAtDay: 4 });
    await repo.putActivity({ ...base, date: `${thisMonth}-04`, freezeUsed: true });
    await repo.putActivity({ ...base, date: `${thisMonth}-05`, streakBroken: true });

    const res = await request(app.getHttpServer())
      .get(`/api/v1/player/streaks/calendar?month=${thisMonth}`)
      .set('X-Player-Id', p)
      .expect(200);

    const days: { date: string; activity: string }[] = res.body.data.days;
    const find = (d: string) => days.find((x) => x.date === `${thisMonth}-${d}`)?.activity;
    expect(find('01')).toBe('none'); // absent day filled
    expect(find('02')).toBe('played');
    expect(find('03')).toBe('login_only');
    expect(find('04')).toBe('freeze');
    expect(find('05')).toBe('broken');
    expect(days.length).toBeGreaterThanOrEqual(28); // full month
  });

  it('requires identity (401)', async () => {
    await request(app.getHttpServer()).get('/api/v1/player/streaks/calendar').expect(401);
  });
});
