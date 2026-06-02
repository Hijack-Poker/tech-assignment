# Rewards API

NestJS (TypeScript) loyalty-rewards service running on Lambda via `serverless-offline`, backed
by DynamoDB. Implements the points engine, tier progression, leaderboard, notifications, player
dashboard endpoints, and admin operations.

Full request/response contracts: [`specs/001-rewards-program/contracts/`](../../../specs/001-rewards-program/contracts/).

## Run

```sh
docker compose --profile rewards up        # from repo root
node scripts/seed-rewards.js               # optional sample data
```

API base: `http://localhost:5050` (host port; container listens on 5000).

## Conventions

- **Auth (stub)**: player routes require `X-Player-Id`; admin routes require `X-Admin-Token`
  (matches `ADMIN_API_TOKEN`, default `local-admin`).
- **Success envelope**: `{ "data": ..., "meta": ... }`. **Error envelope**: `{ "error", "message" }`.
- **Timestamps**: ISO-8601 UTC. **Pagination**: `?limit=` (1–100, default 20) `&offset=`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/v1/health` | — | Liveness |
| POST | `/api/v1/points/award` | trusted caller | Award points for a hand (ingestion) |
| GET | `/api/v1/player/rewards` | player | Tier, points, progress |
| GET | `/api/v1/player/rewards/history` | player | Paginated ledger (newest-first) |
| GET | `/api/v1/player/rewards/timeline` | player | Tier per month (6 months) |
| GET | `/api/v1/dashboard/summary` | player | Composed web BFF view |
| GET | `/api/v1/leaderboard` | player | Top-N + own rank |
| GET | `/api/v1/player/notifications` | player | List (optional `?unread=true`) |
| GET | `/api/v1/player/notifications/unread-count` | player | Unread badge value |
| PATCH | `/api/v1/player/notifications/:id/dismiss` | player | Dismiss (idempotent) |
| GET | `/admin/players/:playerId/rewards` | admin | Full profile |
| POST | `/admin/points/adjust` | admin | Manual credit/debit (with reason) |
| POST | `/admin/tier/override` | admin | Force tier until expiry |
| GET | `/admin/leaderboard` | admin | Leaderboard with player id/email |
| POST | `/admin/maintenance/monthly-reset` | admin | Trigger monthly reset |
| GET | `/api/v1/player/streaks` | player | Login/play streaks, bests, next milestones |
| POST | `/api/v1/player/streaks/check-in` | player | Idempotent daily login check-in |
| GET | `/api/v1/player/streaks/calendar` | player | Month activity heat-map data |
| GET | `/api/v1/player/streaks/rewards` | player | Streak reward history |
| GET | `/api/v1/player/streaks/freezes` | player | Freeze balance + history |
| POST | `/internal/streaks/hand-completed` | trusted caller | Advance the play streak |

### Daily Streaks integration

Streak **milestone rewards credit the rewards points ledger**: a milestone calls
`PointsService.creditBonus()`, writing a `bonus` transaction (reason
`streak_<login|play>_milestone_<days>`), bumping monthly/lifetime points and re-evaluating tier —
so a streak can move a player up a rewards tier. Milestones at 3/7/14/30/60/90 days (login and
play schedules differ). One free freeze per month protects a single missed day for both streaks.

## Domain rules

- **Base points by big blind** (contiguous bands): `≥10→10`, `≥2→5`, `≥0.5→2`, `>0→1`.
- **Tiers**: Bronze (0, 1.0×), Silver (500, 1.25×), Gold (2000, 1.5×), Platinum (10000, 2.0×).
- **Earned** = base × current tier multiplier. Ledger is append-only.
- **Monthly reset**: zero monthly points, drop at most one tier (never below Bronze). Applied
  lazily on the next award/read or via the admin trigger.
- **Milestones** (lifetime): 500 / 1,000 / 2,500 / 5,000 — each fires once.

## Tests

```sh
npm test          # unit (rules, points, tiers, leaderboard)
npm run test:e2e  # integration against DynamoDB Local
```
