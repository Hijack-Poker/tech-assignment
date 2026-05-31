import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';

describe('Notifications (e2e) — US5', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });

  /** Drive a player across 500 monthly points → produces a tier_upgrade notification. */
  async function makeUpgradeNotification(playerId: string) {
    for (let i = 0; i < 51; i++) {
      await request(app.getHttpServer()).post('/api/v1/points/award').send({ playerId, bigBlind: 10, dealtIn: true });
    }
  }

  it('lists unread, exposes a correct unread count, and dismisses idempotently (FR-019/020, SC-006)', async () => {
    const playerId = uniquePlayerId('notif');
    await makeUpgradeNotification(playerId); // tier_upgrade (+ possible milestones)

    const list = await request(app.getHttpServer())
      .get('/api/v1/player/notifications?unread=true')
      .set('X-Player-Id', playerId)
      .expect(200);
    expect(list.body.data.length).toBeGreaterThan(0);
    expect(list.body.meta.unreadCount).toBe(list.body.data.length);
    expect(list.body.data.some((n: { type: string }) => n.type === 'tier_upgrade')).toBe(true);

    const before = list.body.meta.unreadCount as number;
    const first = list.body.data[0].notificationId as string;

    const dismiss1 = await request(app.getHttpServer())
      .patch(`/api/v1/player/notifications/${first}/dismiss`)
      .set('X-Player-Id', playerId)
      .expect(200);
    expect(dismiss1.body.data.unreadCount).toBe(before - 1);

    // Idempotent: dismissing again does not drive the count negative or below the same value.
    const dismiss2 = await request(app.getHttpServer())
      .patch(`/api/v1/player/notifications/${first}/dismiss`)
      .set('X-Player-Id', playerId)
      .expect(200);
    expect(dismiss2.body.data.unreadCount).toBe(before - 1);
  });

  it('404s when dismissing an unknown notification', async () => {
    const playerId = uniquePlayerId('notif404');
    await request(app.getHttpServer())
      .patch('/api/v1/player/notifications/01DOESNOTEXIST/dismiss')
      .set('X-Player-Id', playerId)
      .expect(404);
  });
});
