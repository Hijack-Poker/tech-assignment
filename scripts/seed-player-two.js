#!/usr/bin/env node

/**
 * Curated seed for a single demo player (default: player-002) so every panel on
 * both screens is richly populated and coherent:
 *   - Gold tier with mid-season monthly points + matching leaderboard row
 *   - a varied points-history ledger (gameplay + bonus, across the last ~30 days)
 *   - tier-upgrade / reward notifications for the bell
 *   - a streak profile (login/play streaks, bests, freezes)
 *   - current-month activity for the heatmap (incl. today)
 *   - a streak-rewards ledger and one used freeze (history)
 *
 * Usage: node scripts/seed-player-two.js [playerId]
 *        (run after `docker compose --profile rewards up`)
 */

'use strict';

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');

const ENDPOINT = process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000';
const REGION = process.env.AWS_REGION || 'us-east-1';
const PLAYER_ID = process.argv[2] || 'player-002';
const DISPLAY_NAME = 'RiverRat';

const client = new DynamoDBClient({
  region: REGION,
  endpoint: ENDPOINT,
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
});
const doc = DynamoDBDocumentClient.from(client, { marshallOptions: { removeUndefinedValues: true } });

// Gold tier: value 3, 1.5x, threshold 2000 (next is Platinum @ 10000).
const TIER = { value: 3, name: 'Gold', multiplier: 1.5 };
const MONTHLY_POINTS = 4143;
const LIFETIME_POINTS = 28760;

const now = new Date();
const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
const iso = (d) => new Date(d).toISOString();
const dayStr = (offsetDays) => new Date(now.getTime() - offsetDays * 86400000).toISOString().slice(0, 10);

let _seq = 0;
const ulidish = () =>
  (Date.now().toString(36) + (_seq++).toString(36).padStart(4, '0') + Math.random().toString(36).slice(2, 8)).toUpperCase();

const STAKES = [
  { base: 2, label: '0.50/1' },
  { base: 5, label: '2/5' },
  { base: 10, label: '5/10' },
  { base: 25, label: '10/25' },
];

async function seed() {
  console.log(`Seeding curated Gold-tier profile for "${PLAYER_ID}" → ${ENDPOINT}`);

  // 1) Player profile (Gold).
  await doc.send(
    new PutCommand({
      TableName: 'rewards-players',
      Item: {
        playerId: PLAYER_ID,
        displayName: DISPLAY_NAME,
        email: `${DISPLAY_NAME.toLowerCase()}@example.com`,
        currentTier: TIER.value,
        monthlyPoints: MONTHLY_POINTS,
        lifetimePoints: LIFETIME_POINTS,
        tierFloor: 2,
        monthKey,
        milestonesAwarded: [500, 1000, 2500, 5000].filter((m) => LIFETIME_POINTS >= m),
        tierOverride: null,
        createdAt: iso(now.getTime() - 220 * 86400000),
        updatedAt: iso(now),
      },
    }),
  );

  // 2) Leaderboard projection for the current month.
  await doc.send(
    new PutCommand({
      TableName: 'rewards-leaderboard',
      Item: {
        monthKey,
        playerId: PLAYER_ID,
        displayName: DISPLAY_NAME,
        tier: TIER.value,
        monthlyPoints: MONTHLY_POINTS,
        reachedAt: now.getTime() - 500000,
      },
    }),
  );

  // 3) Points history — gameplay + bonus entries across the last ~30 days.
  let txns = 0;
  const putTxn = (item) =>
    doc.send(new PutCommand({ TableName: 'rewards-transactions', Item: { playerId: PLAYER_ID, monthKey, ...item } }));

  // 22 gameplay hands at varied stakes.
  for (let j = 0; j < 22; j++) {
    const s = STAKES[j % STAKES.length];
    const offsetDays = (j * 1.3) % 30;
    const ts = now.getTime() - Math.round(offsetDays * 86400000) - j;
    await putTxn({
      timestamp: ts,
      type: 'gameplay',
      basePoints: s.base,
      multiplier: TIER.multiplier,
      earnedPoints: +(s.base * TIER.multiplier).toFixed(2),
      tableId: 100 + j,
      tableStakes: s.label,
      createdAt: iso(ts),
    });
    txns++;
  }

  // A handful of streak/login bonuses (type 'bonus', with a reason).
  const bonuses = [
    { days: 2, reason: '7-day login streak', points: 150 },
    { days: 9, reason: '3-day play streak', points: 100 },
    { days: 16, reason: '7-day play streak', points: 300 },
    { days: 24, reason: '3-day login streak', points: 50 },
  ];
  for (const b of bonuses) {
    const ts = now.getTime() - b.days * 86400000;
    await putTxn({
      timestamp: ts,
      type: 'bonus',
      basePoints: b.points,
      multiplier: 1.0,
      earnedPoints: b.points,
      reason: b.reason,
      createdAt: iso(ts),
    });
    txns++;
  }

  // 4) Notifications (3 → bell badge shows 3).
  const notifications = [
    { type: 'tier_upgrade', title: "You've reached Gold tier", description: 'Your earning multiplier is now 1.5x.' },
    { type: 'milestone', title: 'Login streak reward', description: '7-day login streak — +150 points credited.' },
    { type: 'milestone', title: 'Play streak reward', description: '7-day play streak — +300 points credited.' },
  ];
  for (const n of notifications) {
    await doc.send(
      new PutCommand({
        TableName: 'rewards-notifications',
        Item: { playerId: PLAYER_ID, notificationId: ulidish(), dismissed: false, createdAt: iso(now), ...n },
      }),
    );
  }

  // 5) Streak profile.
  const loginStreak = 12;
  const playStreak = 8;
  await doc.send(
    new PutCommand({
      TableName: 'streaks-players',
      Item: {
        playerId: PLAYER_ID,
        loginStreak,
        playStreak,
        bestLoginStreak: 28,
        bestPlayStreak: 19,
        lastLoginDate: dayStr(0),
        lastPlayDate: dayStr(0),
        freezesAvailable: 2,
        freezesUsedThisMonth: 1,
        lastFreezeGrantMonth: monthKey,
        loginMilestonesThisCycle: [3, 7].filter((m) => loginStreak >= m),
        playMilestonesThisCycle: [3, 7].filter((m) => playStreak >= m),
        updatedAt: iso(now),
      },
    }),
  );

  // 6) Current-month activity for the heatmap (day 1 .. today). 'today' is offset 0.
  const todayDom = now.getUTCDate();
  let activityRows = 0;
  // pattern keyed by day-of-month → activity
  const pattern = { played: [1, 2, 4, 5], login_only: [3], freeze: [], broken: [] };
  for (let dom = 1; dom <= todayDom; dom++) {
    let activity = 'played';
    if (pattern.login_only.includes(dom)) activity = 'login_only';
    else if (dom === 3) activity = 'login_only';
    const date = `${monthKey}-${String(dom).padStart(2, '0')}`;
    await doc.send(
      new PutCommand({
        TableName: 'streaks-activity',
        Item: {
          playerId: PLAYER_ID,
          date,
          loggedIn: true,
          played: activity === 'played',
          freezeUsed: false,
          streakBroken: false,
          loginStreakAtDay: loginStreak - (todayDom - dom),
          playStreakAtDay: Math.max(0, playStreak - (todayDom - dom)),
        },
      }),
    );
    activityRows++;
  }

  // 7) Streak rewards ledger.
  const rewards = [
    { type: 'login_milestone', milestone: 3, points: 50, streakCount: 3, daysAgo: 24 },
    { type: 'play_milestone', milestone: 3, points: 100, streakCount: 3, daysAgo: 16 },
    { type: 'play_milestone', milestone: 7, points: 300, streakCount: 7, daysAgo: 9 },
    { type: 'login_milestone', milestone: 7, points: 150, streakCount: 7, daysAgo: 2 },
  ];
  for (const r of rewards) {
    await doc.send(
      new PutCommand({
        TableName: 'streaks-rewards',
        Item: {
          playerId: PLAYER_ID,
          rewardId: ulidish(),
          type: r.type,
          milestone: r.milestone,
          points: r.points,
          streakCount: r.streakCount,
          createdAt: iso(now.getTime() - r.daysAgo * 86400000),
        },
      }),
    );
  }

  // 8) One used freeze this month (history).
  await doc.send(
    new PutCommand({
      TableName: 'streaks-freeze-history',
      Item: {
        playerId: PLAYER_ID,
        date: dayStr(6),
        source: 'free_monthly',
        createdAt: iso(now.getTime() - 6 * 86400000),
      },
    }),
  );

  console.log(`Done. ${PLAYER_ID}: Gold tier, ${MONTHLY_POINTS} monthly pts, ${txns} ledger entries,`);
  console.log(`3 notifications, login/play streak 12/8, ${activityRows} activity days, 4 streak rewards, 1 freeze used.`);
  console.log(`Log in as "${PLAYER_ID}".`);
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
