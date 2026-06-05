#!/usr/bin/env node

/**
 * Seed rewards DynamoDB tables with sample data matching the implemented data model
 * (specs/001-rewards-program/data-model.md).
 *
 * Populates rewards-players, rewards-transactions (ledger), rewards-leaderboard, and
 * rewards-notifications so the dashboard, leaderboard, history, and bell all have content.
 *
 * Usage: node scripts/seed-rewards.js   (run after `docker compose --profile rewards up`)
 */

'use strict';

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');

const ENDPOINT = process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000';
const REGION = process.env.AWS_REGION || 'us-east-1';

const client = new DynamoDBClient({
  region: REGION,
  endpoint: ENDPOINT,
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
});
const doc = DynamoDBDocumentClient.from(client, { marshallOptions: { removeUndefinedValues: true } });

const TIERS = [
  { value: 1, name: 'Bronze', threshold: 0, multiplier: 1.0 },
  { value: 2, name: 'Silver', threshold: 500, multiplier: 1.25 },
  { value: 3, name: 'Gold', threshold: 2000, multiplier: 1.5 },
  { value: 4, name: 'Platinum', threshold: 10000, multiplier: 2.0 },
];

const NAMES = [
  'Ace_High', 'RiverRat', 'PocketKings', 'BluffMaster', 'NutFlush', 'CheckRaise', 'FullBoat',
  'SetMiner', 'OverBet', 'ValueTown', 'FloatPlay', 'TripleBarrel', 'SqueezePot', 'ColdCall',
  'ThreeWay', 'HeadsUp', 'UTG_Open', 'BtnSteal', 'CutOff', 'SmallBlind', 'BigBlind', 'Straddle',
  'RunItTwice', 'AllInPre', 'SuckOut', 'BadBeat', 'CoinFlip', 'Domination', 'DrawingDead',
  'Freeroll', 'Satellite', 'BountyHunt', 'KnockOut', 'FinalTable', 'BubbleBoy', 'ChipLeader',
  'ShortStack', 'BigStack', 'MiddleStack', 'DeepRun', 'GrindMode', 'NitReg', 'LAG_Life',
  'TAG_Player', 'ManiacMode', 'RockSolid', 'LooseCall', 'TightFold', 'MixedGame', 'ActionJunkie',
];

const STAKES = [
  { bb: 0.25, base: 1, label: '0.10/0.25' },
  { bb: 1.0, base: 2, label: '0.50/1' },
  { bb: 5.0, base: 5, label: '2/5' },
  { bb: 10.0, base: 10, label: '5/10' },
];

const rint = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[rint(0, arr.length - 1)];

function tierForPoints(points) {
  let t = TIERS[0];
  for (const tier of TIERS) if (points >= tier.threshold) t = tier;
  return t;
}

function monthKey(d) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

// ULID-ish id good enough for seed data (sortable by time prefix).
function id() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).toUpperCase();
}

async function seed() {
  console.log(`Seeding rewards data to ${ENDPOINT}...`);
  const now = new Date();
  const mk = monthKey(now);
  let players = 0,
    txns = 0,
    boards = 0,
    notes = 0;

  for (let i = 0; i < 50; i++) {
    const playerId = `player-${String(i + 1).padStart(3, '0')}`;
    const displayName = NAMES[i];
    const monthlyPoints = rint(0, 18000);
    const lifetimePoints = monthlyPoints + rint(0, 40000);
    const tier = tierForPoints(monthlyPoints);

    await doc.send(
      new PutCommand({
        TableName: 'rewards-players',
        Item: {
          playerId,
          displayName,
          email: `${displayName.toLowerCase()}@example.com`,
          currentTier: tier.value,
          monthlyPoints,
          lifetimePoints,
          tierFloor: Math.max(1, tier.value - 1),
          monthKey: mk,
          milestonesAwarded: [500, 1000, 2500, 5000].filter((m) => lifetimePoints >= m),
          tierOverride: null,
          createdAt: new Date(now - rint(30, 365) * 86400000).toISOString(),
          updatedAt: now.toISOString(),
        },
      }),
    );
    players++;

    // Leaderboard projection for the current month.
    await doc.send(
      new PutCommand({
        TableName: 'rewards-leaderboard',
        Item: { monthKey: mk, playerId, displayName, tier: tier.value, monthlyPoints, reachedAt: now.getTime() - rint(0, 1e6) },
      }),
    );
    boards++;

    // Ledger: 5-15 recent gameplay entries.
    for (let j = 0; j < rint(5, 15); j++) {
      const stakes = pick(STAKES);
      const earned = stakes.base * tier.multiplier;
      await doc.send(
        new PutCommand({
          TableName: 'rewards-transactions',
          Item: {
            playerId,
            timestamp: now.getTime() - rint(0, 28 * 86400000) + j,
            type: 'gameplay',
            basePoints: stakes.base,
            multiplier: tier.multiplier,
            earnedPoints: earned,
            monthKey: mk,
            tableId: rint(100, 999),
            tableStakes: stakes.label,
            createdAt: new Date(now - rint(0, 28 * 86400000)).toISOString(),
          },
        }),
      );
      txns++;
    }

    // A couple of notifications for higher-tier players.
    if (tier.value >= 2) {
      await doc.send(
        new PutCommand({
          TableName: 'rewards-notifications',
          Item: {
            playerId,
            notificationId: id(),
            type: 'tier_upgrade',
            title: `Congratulations! You've reached ${tier.name} tier`,
            description: `Your earning multiplier is now ${tier.multiplier}x.`,
            dismissed: false,
            createdAt: now.toISOString(),
          },
        }),
      );
      notes++;
    }
  }

  // --- Daily Streaks: seed streak profiles + recent activity for the first 20 players ---
  let streakProfiles = 0,
    activityRows = 0;
  const mkDay = (d) => new Date(now - d * 86400000).toISOString().slice(0, 10);
  for (let i = 0; i < 20; i++) {
    const playerId = `player-${String(i + 1).padStart(3, '0')}`;
    const loginStreak = rint(0, 40);
    const playStreak = rint(0, 25);
    await doc.send(
      new PutCommand({
        TableName: 'streaks-players',
        Item: {
          playerId,
          loginStreak,
          playStreak,
          bestLoginStreak: loginStreak + rint(0, 60),
          bestPlayStreak: playStreak + rint(0, 40),
          lastLoginDate: mkDay(0),
          lastPlayDate: mkDay(rint(0, 2)),
          freezesAvailable: rint(0, 2),
          freezesUsedThisMonth: rint(0, 1),
          lastFreezeGrantMonth: mk,
          loginMilestonesThisCycle: [3, 7].filter((m) => loginStreak >= m),
          playMilestonesThisCycle: [3, 7].filter((m) => playStreak >= m),
          updatedAt: now.toISOString(),
        },
      }),
    );
    streakProfiles++;
    for (let d = 0; d < 14; d++) {
      const roll = Math.random();
      await doc.send(
        new PutCommand({
          TableName: 'streaks-activity',
          Item: {
            playerId,
            date: mkDay(d),
            loggedIn: roll > 0.2,
            played: roll > 0.5,
            freezeUsed: roll > 0.92,
            streakBroken: roll < 0.08,
            loginStreakAtDay: Math.max(0, loginStreak - d),
            playStreakAtDay: Math.max(0, playStreak - d),
          },
        }),
      );
      activityRows++;
    }
  }

  console.log(`Seeded ${players} players, ${txns} ledger entries, ${boards} leaderboard rows, ${notes} notifications.`);
  console.log(`Seeded ${streakProfiles} streak profiles and ${activityRows} activity rows.`);
  console.log('Done! Open the dashboard and log in as e.g. "player-001" (Rewards + Streaks tabs).');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
