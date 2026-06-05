# Contract: Streaks Player API (web + mobile)

Covers FR-001, FR-016–FR-021, FR-023. All routes player-scoped via `X-Player-Id`; same success
envelope `{ data, meta }` / error `{ error, message }` and conventions as the rewards API
(`http://localhost:5050`). Cross-player access → 403; missing identity → 401.

---

## GET /api/v1/player/streaks

Current streak state, freeze availability, next milestones (FR-016/FR-018).

**Response `200`**:
```json
{
  "data": {
    "loginStreak": 12,
    "playStreak": 5,
    "bestLoginStreak": 45,
    "bestPlayStreak": 22,
    "freezesAvailable": 2,
    "nextLoginMilestone": { "days": 14, "reward": 400, "daysRemaining": 2 },
    "nextPlayMilestone": { "days": 7, "reward": 300, "daysRemaining": 2 },
    "lastLoginDate": "2026-06-02",
    "lastPlayDate": "2026-06-01"
  }
}
```
Streak values are capped at 365 for display. `nextLoginMilestone`/`nextPlayMilestone` are `null`
past the 90-day milestone.

---

## POST /api/v1/player/streaks/check-in

Record a login for today (UTC). **Idempotent per day** — re-check-in returns current state.
Performs lazy monthly-freeze grant + streak transition before recording today.

**Response `200`**:
```json
{
  "data": {
    "loginStreak": 13,
    "changed": true,
    "freezeConsumed": false,
    "rewardsEarned": [{ "type": "login_milestone", "milestone": 14, "points": 400 }]
  }
}
```
`rewardsEarned` lists any milestone(s) hit this check-in (each also credited to rewards points).

---

## GET /api/v1/player/streaks/calendar?month=YYYY-MM

Daily activity for a month with heat-map state (FR-017). `month` defaults to current UTC month.

**Response `200`**:
```json
{
  "data": {
    "month": "2026-06",
    "days": [
      { "date": "2026-06-01", "activity": "played", "loginStreak": 8, "playStreak": 3 },
      { "date": "2026-06-02", "activity": "login_only", "loginStreak": 9, "playStreak": 0 },
      { "date": "2026-06-03", "activity": "freeze", "loginStreak": 9, "playStreak": 0 }
    ]
  }
}
```
`activity` ∈ `none | login_only | played | freeze | broken`.

---

## GET /api/v1/player/streaks/rewards

Earned streak-reward history, newest-first (FR-020).

**Response `200`**:
```json
{
  "data": [
    { "rewardId": "01J...", "type": "play_milestone", "milestone": 30, "points": 2000, "streakCount": 30, "createdAt": "2026-06-01T00:00:00.000Z" }
  ]
}
```

---

## GET /api/v1/player/streaks/freezes

Freeze balance and consumption history (FR-019).

**Response `200`**:
```json
{
  "data": {
    "freezesAvailable": 2,
    "freezesUsedThisMonth": 1,
    "history": [{ "date": "2026-05-18", "source": "free_monthly", "createdAt": "2026-05-19T01:00:00.000Z" }]
  }
}
```

**Errors (all routes)**: `401` (no identity), `403` (cross-player), `400` (bad `month`).
