# Phase 1 Data Model: Daily Streaks

Maps spec entities onto the four pre-provisioned `streaks-*` tables (keys match
`docker-compose.yml` exactly), plus the integration write into the existing rewards ledger.

---

## Entity: Player Streak Profile → `streaks-players`

**Key**: PK `playerId` (S). Same identifier as the rewards profile.

| Attribute | Type | Req | Description | FR |
|-----------|------|-----|-------------|----|
| `playerId` | S | yes | PK (shared with rewards) | FR-023 |
| `loginStreak` | N | yes | Current consecutive login days | FR-001 |
| `playStreak` | N | yes | Current consecutive play days | FR-002 |
| `bestLoginStreak` | N | yes | Personal record | FR-004 |
| `bestPlayStreak` | N | yes | Personal record | FR-004 |
| `lastLoginDate` | S | no | `YYYY-MM-DD` UTC | FR-001 |
| `lastPlayDate` | S | no | `YYYY-MM-DD` UTC | FR-002 |
| `freezesAvailable` | N | yes | Current freeze balance | FR-013 |
| `freezesUsedThisMonth` | N | yes | Monthly usage counter | FR-015 |
| `lastFreezeGrantMonth` | S | no | `YYYY-MM` of last free grant | FR-011 |
| `loginMilestonesThisCycle` | NS | no | Login milestones already earned in the current streak cycle | FR-008 |
| `playMilestonesThisCycle` | NS | no | Play milestones already earned in the current cycle | FR-008 |
| `updatedAt` | S | yes | ISO-8601 UTC | — |

**Rules**: streaks ≥ 0, displayed capped at 365 (FR-004). On reset, the corresponding
`*MilestonesThisCycle` set is cleared so milestones can be earned again (FR-008). New player
created at streak 0 then set to 1 on first activity (FR-005).

**State transition (per streak type)**:
```
gap = daysBetween(lastDate, today)
gap == 0            -> unchanged (idempotent)
gap == 1            -> streak += 1
gap == 2 & freeze   -> streak += 1; consume 1 freeze (free-monthly first); mark missed day
                       freezeUsed (one freeze per missed day covers BOTH streaks' 1-day gaps)
gap == 2 & !freeze  -> streak = 1; backfill missed day as broken
gap  > 2            -> streak = 1; backfill missed days as broken   (freeze covers one day only)
best = max(best, streak)
```

---

## Entity: Daily Activity Record → `streaks-activity`

**Key**: PK `playerId` (S), SK `date` (S, `YYYY-MM-DD`). One row per player per day.

| Attribute | Type | Req | Description | FR |
|-----------|------|-----|-------------|----|
| `playerId` | S | yes | PK | FR-006 |
| `date` | S | yes | SK, UTC day | FR-006 |
| `loggedIn` | BOOL | yes | Checked in that day | FR-006 |
| `played` | BOOL | yes | Completed ≥1 hand | FR-006 |
| `freezeUsed` | BOOL | yes | A freeze protected this day | FR-014 |
| `streakBroken` | BOOL | yes | A streak reset on/for this day | FR-003 |
| `loginStreakAtDay` | N | no | Snapshot for heat map | FR-017 |
| `playStreakAtDay` | N | no | Snapshot for heat map | FR-017 |

**Heat-map color (FR-017)** derived from flags: `streakBroken`→red, `freezeUsed`→blue,
`played`→dark green, `loggedIn && !played`→light green, none→gray.

**Backfill (FR-006)**: on reset or freeze consumption, write an activity row for each affected
missed day (`streakBroken` or `freezeUsed`), so missed days appear in the calendar.

**Calendar query (FR-017/FR-021)**: `Query(playerId, date BETWEEN '<mk>-01' AND '<mk>-31')`,
then fill any day in the month with no row as `activity: none` so the heat map has every day.

---

## Entity: Streak Reward → `streaks-rewards`

**Key**: PK `playerId` (S), SK `rewardId` (S, ULID). Append-only (FR-010).

| Attribute | Type | Req | Description | FR |
|-----------|------|-----|-------------|----|
| `playerId` | S | yes | PK | FR-010 |
| `rewardId` | S | yes | SK, ULID | FR-010 |
| `type` | S | yes | `login_milestone` \| `play_milestone` | FR-007 |
| `milestone` | N | yes | 3/7/14/30/60/90 | FR-007 |
| `points` | N | yes | Awarded amount (per schedule) | FR-007 |
| `streakCount` | N | yes | Streak value at earning | FR-010 |
| `bonusTxnTimestamp` | N | no | Links to the `rewards-transactions` bonus entry | FR-009 |
| `createdAt` | S | yes | ISO-8601 UTC | FR-010 |

---

## Entity: Freeze Consumption Record → `streaks-freeze-history`

**Key**: PK `playerId` (S), SK `date` (S, `YYYY-MM-DD` protected). Append-only.

| Attribute | Type | Req | Description | FR |
|-----------|------|-----|-------------|----|
| `playerId` | S | yes | PK | FR-015 |
| `date` | S | yes | SK, protected day | FR-014 |
| `source` | S | yes | `free_monthly` \| `purchased` | FR-015 |
| `createdAt` | S | yes | ISO-8601 UTC | FR-015 |

---

## Integration: Rewards Points Ledger (existing tables)

When a milestone is earned, `PointsService.creditBonus()` writes to the **existing** rewards
tables (no new schema):

- `rewards-transactions`: a `bonus` ledger entry — `{ type: 'bonus', basePoints: <reward>,
  multiplier: 1, earnedPoints: <reward>, reason: 'streak_<type>_<milestone>', monthKey }`
  (append-only, FR-009/SC-004).
- `rewards-players`: `monthlyPoints += reward`, `lifetimePoints += reward`, then tier
  re-evaluation (FR-009/SC-005) and leaderboard upsert.

This is the single coupling point between streaks and rewards.

---

## Reference data: streak config

```
MILESTONES = [3, 7, 14, 30, 60, 90]
REWARDS = { 3:{login:50,play:100}, 7:{login:150,play:300}, 14:{login:400,play:800},
            30:{login:1000,play:2000}, 60:{login:2500,play:5000}, 90:{login:5000,play:10000} }
FREE_FREEZE_PER_MONTH = 1 ; STREAK_DISPLAY_CAP = 365
```

## Relationships

```
Player (shared id) ──1:1── Streak Profile ──1:N── Daily Activity (by date)
                                          ──1:N── Streak Reward (by rewardId)
                                          ──1:N── Freeze Consumption (by date)
Streak Reward ──credits──> Rewards Points Ledger (bonus entry) ──> Rewards tier
```
