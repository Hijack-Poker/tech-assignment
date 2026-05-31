# Contract: Points Ingestion

Covers FR-001, FR-002, FR-003, FR-004, FR-005, FR-007, FR-010, FR-018, FR-026
(User Story 1, parts of 2 & 5).

---

## POST /api/v1/points/award

Trusted upstream caller (game processor) awards points for a played hand. Calculates base
points from stakes, applies the current tier multiplier, writes an immutable ledger entry,
updates player counters, re-evaluates tier, and emits notifications on tier change / milestone.

**Auth**: trusted caller (stub). Not player-scoped.

**Request body**:
```json
{
  "playerId": "abc-123",
  "tableId": 456,
  "tableStakes": "2/5",
  "bigBlind": 5.00,
  "handId": "hand-789",
  "dealtIn": true
}
```

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `playerId` | string | yes | non-empty |
| `tableId` | number | no | — |
| `tableStakes` | string | no | display only |
| `bigBlind` | number | yes | maps to stakes band (FR-002) |
| `handId` | string | no | enables optional dedup (Could-Have) |
| `dealtIn` | boolean | yes | `false` ⇒ no points, no ledger entry (FR-001) |

**Behavior**:
- `dealtIn=false` → `200` with `{ data: { awarded: 0, skipped: "sitting_out" } }`, no writes.
- `bigBlind` → base points via **contiguous lower-bound bands**: `≥10.00→10`, `≥2.00→5`,
  `≥0.50→2`, `>0→1`. No gaps; only `bigBlind ≤ 0` is rejected.
- `earnedPoints = basePoints × currentMultiplier`.
- If the player's stored `monthKey` precedes the current UTC month, roll over first
  (zero monthly + apply FR-009 floor) before applying this award (FR-008 lazy rollover).
- Auto-creates a Bronze profile if `playerId` unknown (FR-026).
- Crossing a threshold upgrades tier immediately and creates a `tier_upgrade` notification.
- Crossing a lifetime milestone creates a `milestone` notification (once).

**Response `201`**:
```json
{
  "data": {
    "playerId": "abc-123",
    "transaction": {
      "timestamp": 1769800000000,
      "type": "gameplay",
      "basePoints": 5,
      "multiplier": 1.5,
      "earnedPoints": 7.5,
      "monthKey": "2026-05"
    },
    "monthlyPoints": 507.5,
    "lifetimePoints": 12345.5,
    "currentTier": 3,
    "tierChanged": true
  }
}
```

**Errors**: `400` (missing `playerId`/`bigBlind` or `bigBlind ≤ 0`).

**Acceptance**: spec US1 scenarios 1–4; US2 scenarios 1–2, 5.
