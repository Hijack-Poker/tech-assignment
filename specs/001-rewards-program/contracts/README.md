# API Contracts: Rewards Program

REST contracts for the NestJS backend. Two audiences share one set of DTOs (constitution III):

- **Mobile / Unity client** — `/api/v1/...` (lean, stable payloads)
- **Web dashboard BFF** — `/api/v1/dashboard/...` (composed views for the React app)
- **Game processor ingestion** — `/api/v1/points/award` (trusted upstream caller)
- **Admin / back-office** — `/admin/...`

## Conventions

- **Base URL (local)**: `http://localhost:5050` (host port; container listens on 5000).
- **Auth**: stub — identity via `X-Player-Id` header (player routes); admin routes behind an
  admin guard stub. No real JWT (out of scope).
- **Timestamps**: ISO-8601 UTC (e.g. `2026-05-30T21:00:00.000Z`).
- **Success envelope**:
  ```json
  { "data": { /* payload */ }, "meta": { /* optional: pagination */ } }
  ```
- **Error envelope** (global exception filter):
  ```json
  { "error": "BadRequest", "message": "human-readable reason" }
  ```
- **Pagination**: `?limit=` (default 20, max 100) `&offset=` (default 0); `meta.total` returned.
- **Validation**: `class-validator` on all request DTOs; invalid input → `400` with message.

## Status codes

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created (award, adjustment, notification) |
| 400 | Validation error |
| 401 | Missing/invalid identity header |
| 403 | Player-scope or admin-scope violation |
| 404 | Resource not found |

## Files

| Contract | Endpoints |
|----------|-----------|
| [player-api.md](./player-api.md) | player rewards summary, history, tier timeline |
| [points-api.md](./points-api.md) | award ingestion |
| [leaderboard-api.md](./leaderboard-api.md) | monthly leaderboard + own rank |
| [notifications-api.md](./notifications-api.md) | list / unread count / dismiss |
| [admin-api.md](./admin-api.md) | profile, points adjust, tier override, admin leaderboard, reset |

Each maps to acceptance scenarios in [../spec.md](../spec.md) and FRs noted inline.
