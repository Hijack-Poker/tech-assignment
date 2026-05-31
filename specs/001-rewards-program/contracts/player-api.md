# Contract: Player Rewards (mobile + web BFF)

Covers FR-014, FR-015, FR-016, FR-017, FR-025 (User Story 3). All routes player-scoped via
`X-Player-Id`; a player can never read another player's data (`403` on mismatch).

---

## GET /api/v1/player/rewards

Current tier, points, and progress (lean — Unity client).

**Response `200`**:
```json
{
  "data": {
    "playerId": "abc-123",
    "tier": { "value": 3, "name": "Gold", "multiplier": 1.5 },
    "monthlyPoints": 2450,
    "lifetimePoints": 12345,
    "nextTier": { "value": 4, "name": "Platinum", "threshold": 10000 },
    "pointsToNextTier": 7550,
    "progressPct": 24.5
  }
}
```
At Platinum: `nextTier=null`, `pointsToNextTier=0`, `progressPct=100`.

---

## GET /api/v1/player/rewards/history?limit=20&offset=0

Point-transaction history, newest-first, paginated (FR-015).

**Response `200`**:
```json
{
  "data": [
    {
      "timestamp": 1769800000000,
      "date": "2026-05-30T21:00:00.000Z",
      "type": "gameplay",
      "tableStakes": "2/5",
      "basePoints": 5,
      "multiplier": 1.5,
      "earnedPoints": 7.5
    }
  ],
  "meta": { "limit": 20, "offset": 0, "total": 134 }
}
```
**Validation**: `limit` 1–100 (default 20), `offset` ≥ 0. Pages never duplicate/skip (SC-010).

---

## GET /api/v1/player/rewards/timeline

Tier per month for the last 6 months (FR-017), for the dashboard tier timeline.

**Source**: derived from the player's `rewards-leaderboard` rows (one per `monthKey`, carrying
`tier` + `monthlyPoints`). Months with no activity (no row) are returned with
`tier: null, monthlyPoints: 0` rather than omitted, so the timeline always has 6 contiguous
entries.

**Response `200`**:
```json
{
  "data": [
    { "monthKey": "2025-12", "tier": 2, "name": "Silver", "monthlyPoints": 900 },
    { "monthKey": "2026-05", "tier": 3, "name": "Gold", "monthlyPoints": 2450 }
  ]
}
```

---

## GET /api/v1/dashboard/summary (web BFF)

Composed view for the React dashboard: summary + top-10 leaderboard slice + own rank + unread
count, in one call (reduces round-trips; constitution IV).

**Response `200`**:
```json
{
  "data": {
    "summary": { "tier": { "value": 3, "name": "Gold" }, "monthlyPoints": 2450, "pointsToNextTier": 7550, "progressPct": 24.5 },
    "leaderboardTop": [ { "rank": 1, "displayName": "Ace_High", "tier": 4, "monthlyPoints": 18000 } ],
    "ownRank": { "rank": 42, "monthlyPoints": 2450 },
    "unreadNotifications": 3
  }
}
```

**Errors (all routes)**: `401` (no `X-Player-Id`), `403` (scope violation), `404` (no profile).

**Acceptance**: spec US3 scenarios 1–4.
