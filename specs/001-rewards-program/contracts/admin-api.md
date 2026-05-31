# Contract: Admin / Back-office

Covers FR-021, FR-022, FR-023, FR-024, plus the manual monthly-reset trigger (FR-008, FR-009).
All routes behind an admin guard stub (no player scoping). No UI (out of scope).

**Admin auth (stub)**: requests MUST send `X-Admin-Token: <value>` matching the
`ADMIN_API_TOKEN` env var (set in `.env`/compose; default `local-admin` for local dev). Missing
or mismatched → `403`. This mirrors the player `X-Player-Id` stub pattern; real admin auth is
out of scope.

---

## GET /admin/players/:playerId/rewards

Full rewards profile for any player (FR-021).

**Response `200`**:
```json
{
  "data": {
    "playerId": "abc-123",
    "displayName": "BluffMaster",
    "currentTier": 3,
    "monthlyPoints": 2450,
    "lifetimePoints": 12345,
    "tierFloor": 2,
    "tierOverride": null,
    "recentTransactions": [ { "timestamp": 1769800000000, "type": "gameplay", "earnedPoints": 7.5 } ]
  }
}
```

---

## POST /admin/points/adjust

Manually credit/debit points with a required reason. Writes an immutable `adjustment` ledger
entry and re-evaluates tier (FR-022).

**Request**:
```json
{ "playerId": "abc-123", "points": -50, "reason": "Chargeback correction" }
```
| Field | Type | Rules |
|-------|------|-------|
| `playerId` | string | required |
| `points` | number | required, non-zero (may be negative) |
| `reason` | string | required, non-empty |

**Response `201`**:
```json
{
  "data": {
    "transaction": { "timestamp": 1769800500000, "type": "adjustment", "earnedPoints": -50, "reason": "Chargeback correction" },
    "monthlyPoints": 2400,
    "currentTier": 3,
    "tierChanged": false
  }
}
```
Monthly total floors at 0; never displayed negative (edge case).

---

## POST /admin/tier/override

Force a tier until an expiry; normal rules resume after (FR-023).

**Request**: `{ "playerId": "abc-123", "tier": 4, "expiresAt": "2026-06-30T00:00:00.000Z" }`

**Response `200`**: `{ "data": { "playerId": "abc-123", "tierOverride": { "tier": 4, "expiresAt": "2026-06-30T00:00:00.000Z" } } }`

---

## GET /admin/leaderboard?month=2026-05&limit=100

Player leaderboard plus identifying fields not shown to players (FR-024).

**Response `200`**:
```json
{
  "data": {
    "monthKey": "2026-05",
    "entries": [
      { "rank": 1, "playerId": "p-001", "email": "ace@example.com", "displayName": "Ace_High", "tier": 4, "monthlyPoints": 18000 }
    ]
  }
}
```

---

## POST /admin/maintenance/monthly-reset

Manually invoke the monthly reset (correct logic, manual trigger per spec assumption). Zeroes
monthly points, applies one-tier-drop floor (never below Bronze), emits `tier_downgrade`
notifications (FR-008, FR-009, FR-010).

**Request (optional)**: `{ "month": "2026-05" }` — the month being closed; defaults to prior.

**Response `200`**:
```json
{ "data": { "playersReset": 50, "downgrades": 12, "monthClosed": "2026-05" } }
```

**Errors (all routes)**: `400` (validation), `403` (admin guard), `404` (unknown player).

**Acceptance**: spec US6 scenarios 1–4; US2 scenarios 3–4.
