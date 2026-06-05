import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniquePlayerId } from './app.factory';
import { TransactionsRepository } from '../src/modules/points/transactions.repository';
import { PlayersRepository } from '../src/modules/points/players.repository';

describe('Points Award (e2e) — US1', () => {
  let app: INestApplication;
  let txRepo: TransactionsRepository;
  let playerRepo: PlayersRepository;

  beforeAll(async () => {
    app = await createTestApp();
    txRepo = app.get(TransactionsRepository);
    playerRepo = app.get(PlayersRepository);
  });

  afterAll(async () => {
    await app.close();
  });

  it('awards base×1.0 for a new Bronze player at $5 BB and auto-creates the profile (FR-002/003/006)', async () => {
    const playerId = uniquePlayerId();
    const res = await request(app.getHttpServer())
      .post('/api/v1/points/award')
      .send({ playerId, bigBlind: 5, dealtIn: true, tableStakes: '2/5', tableId: 1 })
      .expect(201);

    expect(res.body.data.transaction.basePoints).toBe(5);
    expect(res.body.data.transaction.multiplier).toBe(1.0);
    expect(res.body.data.transaction.earnedPoints).toBe(5);
    expect(res.body.data.monthlyPoints).toBe(5);
    expect(res.body.data.lifetimePoints).toBe(5);

    const profile = await playerRepo.get(playerId);
    expect(profile?.currentTier).toBe(1);
  });

  it('does not award or write a ledger entry when sitting out (FR-001)', async () => {
    const playerId = uniquePlayerId();
    const res = await request(app.getHttpServer())
      .post('/api/v1/points/award')
      .send({ playerId, bigBlind: 5, dealtIn: false })
      .expect(201);
    expect(res.body.data.skipped).toBe('sitting_out');

    const { total } = await txRepo.query(playerId, 50, 0);
    expect(total).toBe(0);
  });

  it('keeps an append-only ledger across multiple awards (FR-004/SC-003)', async () => {
    const playerId = uniquePlayerId();
    await request(app.getHttpServer()).post('/api/v1/points/award').send({ playerId, bigBlind: 10, dealtIn: true }).expect(201);
    await request(app.getHttpServer()).post('/api/v1/points/award').send({ playerId, bigBlind: 2, dealtIn: true }).expect(201);

    const { items, total } = await txRepo.query(playerId, 50, 0);
    expect(total).toBe(2);
    // newest-first ordering
    expect(items[0].timestamp).toBeGreaterThanOrEqual(items[1].timestamp);
    const sum = items.reduce((s, e) => s + e.earnedPoints, 0);
    expect(sum).toBe(15); // 10 + 5
  });

  it('rejects a non-positive big blind with 400 (FR-002)', async () => {
    const playerId = uniquePlayerId();
    const res = await request(app.getHttpServer())
      .post('/api/v1/points/award')
      .send({ playerId, bigBlind: 0, dealtIn: true })
      .expect(400);
    expect(res.body.error).toBeDefined();
  });
});
