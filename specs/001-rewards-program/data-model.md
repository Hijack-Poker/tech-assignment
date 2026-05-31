# Phase 1 Data Model: Rewards Program

Maps spec entities (FR-001…FR-026) onto the four pre-provisioned DynamoDB tables. Keys/types
match `docker-compose.yml` `dynamodb-init` exactly so the model runs without schema changes.

---

## Entity: Player Rewards Profile → `rewards-players`

**Key**: PK `playerId` (S)

| Attribute | Type | Required | Description | Source FR |
|-----------|------|----------|-------------|-----------|
| `playerId` | S | yes | Player GUID (PK) | FR-026 |
| `displayName` | S | yes | For leaderboard/admin | FR-011, FR-024 |
| `currentTier` | N | yes | 1–4 (Bronze…Platinum) | FR-006, FR-007 |
| `monthlyPoints` | N | yes | Authoritative current-month total (counter) | FR-005 |
| `lifetimePoints` | N | yes | All-time total | FR-005 |
| `tierFloor` | N | yes | Min tier allowed at next reset (prev-month peak − basis) | FR-009 |
| `monthKey` | S | yes | `YYYY-MM` the counters belong to (detects rollover) | FR-008 |
| `milestonesAwarded` | SS | no | Lifetime milestone markers already fired (idempotency) | FR-018 |
| `tierOverride` | M | no | `{ tier, expiresAt }` admin override | FR-023 |
| `lastTierChangeAt` | S | no | ISO-8601 UTC | FR-010 |
| `createdAt` / `updatedAt` | S | yes | ISO-8601 UTC | — |

**Validation / rules**:
- `currentTier` ∈ {1,2,3,4}; never < 1.
- `monthlyPoints ≥ 0` (debits floor at 0); `lifetimePoints` continuous.
- On read, if `monthKey` ≠ current UTC month, treat monthly counters as stale → reset path.
- New player auto-created at Bronze on first award (FR-026).

**State transitions (tier)**:
```
Bronze(1) →(≥500 monthly)→ Silver(2) →(≥2000)→ Gold(3) →(≥10000)→ Platinum(4)
reset: newTier = max(1, prevPeakTier − 1)        # one-tier-drop floor, never below Bronze
override: effectiveTier = (override.expiresAt > now) ? override.tier : ruleTier
```

---

## Entity: Points Ledger Entry → `rewards-transactions`

**Key**: PK `playerId` (S), SK `timestamp` (N, epoch ms — guarantees sort, newest-first via
`ScanIndexForward:false`). **Append-only — never updated or deleted (FR-004, SC-003).**

| Attribute | Type | Required | Description | Source FR |
|-----------|------|----------|-------------|-----------|
| `playerId` | S | yes | PK | FR-004 |
| `timestamp` | N | yes | SK, epoch ms | FR-004 |
| `type` | S | yes | `gameplay` \| `adjustment` \| `bonus` | FR-004, FR-022 |
| `basePoints` | N | yes | Pre-multiplier | FR-002 |
| `multiplier` | N | yes | Tier multiplier captured at earn time | FR-003 |
| `earnedPoints` | N | yes | `basePoints × multiplier` (or signed adjustment) | FR-003 |
| `monthKey` | S | yes | `YYYY-MM` (UTC) of the entry | FR-005, FR-008 |
| `tableId` | N | no | Origin table (null for adjustments) | FR-001 |
| `tableStakes` | S | no | e.g. `"2/5"` | FR-002 |
| `handId` | S | no | For optional dedup/idempotency (Could-Have) | — |
| `reason` | S | no | Required for `adjustment` | FR-022 |
| `createdAt` | S | yes | ISO-8601 UTC | — |

**Validation / rules**:
- `gameplay` entries require `tableStakes`/`bigBlind`-derived `basePoints` and a positive value;
  sitting-out events produce **no** entry (FR-001).
- `adjustment` entries require `reason`; `earnedPoints` may be negative.
- Writing an entry never mutates a prior one (enforced by put-new-item only).

---

## Entity: Leaderboard Entry → `rewards-leaderboard`

**Key**: PK `monthKey` (S), SK `playerId` (S). Denormalized; upserted on each award.

| Attribute | Type | Required | Description | Source FR |
|-----------|------|----------|-------------|-----------|
| `monthKey` | S | yes | PK, `YYYY-MM` (UTC) | FR-011 |
| `playerId` | S | yes | SK | FR-011 |
| `displayName` | S | yes | Denormalized for display | FR-011 |
| `tier` | N | yes | Current tier | FR-011 |
| `monthlyPoints` | N | yes | Sort key for ranking (in-memory at eval scale) | FR-011, FR-013 |
| `reachedAt` | N | no | Epoch ms total first reached — tie-break basis | FR-013 |

**Query strategy**: `Query(PK = monthKey)` returns all players for the month; sort by
`monthlyPoints` desc, tie-break by `reachedAt` asc (FR-013), slice top 100 (FR-011). A player's
own rank computed from the same result set even when outside top 100 (FR-012).

**Production note**: add GSI `monthKey(PK)+monthlyPoints(SK)` to sort in DynamoDB (research D2).

---

## Entity: Notification → `rewards-notifications`

**Key**: PK `playerId` (S), SK `notificationId` (S, ULID — time-sortable).

| Attribute | Type | Required | Description | Source FR |
|-----------|------|----------|-------------|-----------|
| `playerId` | S | yes | PK | FR-018 |
| `notificationId` | S | yes | SK, ULID | FR-018 |
| `type` | S | yes | `tier_upgrade` \| `tier_downgrade` \| `milestone` | FR-018 |
| `title` | S | yes | Display title | FR-018 |
| `description` | S | yes | Display body | FR-018 |
| `dismissed` | BOOL | yes | Default false | FR-020 |
| `createdAt` | S | yes | ISO-8601 UTC | FR-018 |

**Rules**:
- Unread count = count of `dismissed = false` (FR-019).
- Dismiss is idempotent; count never negative (FR-020, edge case).
- `unread=true` filter returns only `dismissed = false` (FR-019).

---

## Reference data: Tier Definitions (config, not a table)

| Tier | Value | Name | Monthly threshold | Multiplier |
|------|-------|------|-------------------|------------|
| 1 | Bronze | Bronze | 0 | 1.0x |
| 2 | Silver | Silver | 500 | 1.25x |
| 3 | Gold | Gold | 2,000 | 1.5x |
| 4 | Platinum | Platinum | 10,000 | 2.0x |

**Stakes → base points** (contiguous big-blind lower-bound bands, no gaps):
`≥10.00 → 10`, `≥2.00 → 5`, `≥0.50 → 2`, `>0 → 1`.

**Milestones (lifetime)**: 500, 1,000, 2,500, 5,000 (each fires once — `milestonesAwarded`).

---

## Relationships

```
Player (1) ──< (N) Ledger Entry            # playerId
Player (1) ──< (N) Notification            # playerId
Player (1) ──< (N) Leaderboard Entry       # one per (monthKey, playerId)
Tier Definition (ref) ── applies to ── Player.currentTier + Ledger.multiplier
```

All monthly partitioning uses a UTC `YYYY-MM` `monthKey`.
