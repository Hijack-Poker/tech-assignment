# Contract: Leaderboard

Covers FR-011, FR-012, FR-013 (User Story 4).

---

## GET /api/v1/leaderboard?limit=10&month=2026-05

Monthly leaderboard plus the caller's own rank. `month` defaults to current UTC month.

**Auth**: player-scoped (`X-Player-Id`) so `ownRank` can be computed.

| Query | Type | Default | Rules |
|-------|------|---------|-------|
| `limit` | number | 10 | 1–100 (top-100 max, FR-011) |
| `month` | string | current | `YYYY-MM` |

**Response `200`**:
```json
{
  "data": {
    "monthKey": "2026-05",
    "entries": [
      { "rank": 1, "displayName": "Ace_High", "tier": 4, "monthlyPoints": 18000 },
      { "rank": 2, "displayName": "RiverRat", "tier": 4, "monthlyPoints": 15200 }
    ],
    "ownRank": { "rank": 42, "displayName": "BluffMaster", "tier": 3, "monthlyPoints": 2450 }
  },
  "meta": { "limit": 10, "totalRanked": 137 }
}
```

**Rules**:
- Entries ordered by `monthlyPoints` desc; tie-break by earliest `reachedAt` (FR-013).
- `ownRank` returned even when outside the top list (FR-012); `null` only if the player has no
  ranked activity this month.

**Acceptance**: spec US4 scenarios 1–3.
