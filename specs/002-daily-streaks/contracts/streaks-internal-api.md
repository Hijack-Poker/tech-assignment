# Contract: Streaks Internal API

Covers FR-002, FR-022. Trusted upstream caller (game processor) — not player-scoped. Mirrors the
trusted-caller stance of `POST /api/v1/points/award`.

---

## POST /internal/streaks/hand-completed

Report that a player completed a hand. Advances the **play streak** idempotently per UTC day —
the first completed hand of the day advances the streak; later same-day calls are no-ops.

**Request**:
```json
{
  "playerId": "abc-123",
  "tableId": 456,
  "handId": "hand-789",
  "completedAt": "2026-06-02T14:30:00.000Z"
}
```
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `playerId` | string | yes | non-empty |
| `completedAt` | string (ISO-8601) | no | defaults to now; the UTC day is what matters |
| `tableId` / `handId` | — | no | provenance only |

**Behavior**: lazy monthly-freeze grant + play-streak transition (consuming a freeze if a single
day was missed), record/merge today's activity row (`played = true`), evaluate play milestones,
and credit any earned reward to rewards points.

**Response `200`**:
```json
{ "data": { "playStreak": 6, "changed": true, "rewardsEarned": [] } }
```

**Errors**: `400` (missing `playerId`).

> Note: a single upstream may call both `POST /api/v1/points/award` (rewards points for the
> hand) and this endpoint (play-streak). They are independent and each idempotent on its own key.
