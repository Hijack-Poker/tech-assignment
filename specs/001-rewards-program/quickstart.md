# Quickstart: Rewards Program

How to run, seed, and exercise the rewards feature locally. Assumes Docker Desktop is running.

## 1. Start the stack

```bash
cd /Users/james/Poker
docker compose --profile rewards up -d
```

Brings up: `mysql`, `redis`, `dynamodb-local`, `dynamodb-init` (creates the 4 rewards tables),
`rewards-api`, `rewards-frontend`.

> **Port note**: the API host port is remapped to **5050** (macOS AirPlay holds 5000).
> `.env` has `REWARDS_API_PORT=5050`; the frontend's `VITE_API_URL` points to
> `http://localhost:5050`.

## 2. Verify health

```bash
curl http://localhost:5050/api/v1/health      # → { "service": "rewards-api", "status": "ok", ... }
open http://localhost:4000                     # React dashboard
```

## 3. Seed sample data

```bash
node scripts/seed-rewards.js                   # ~50 players across tiers + ledger + leaderboard
```

## 4. Exercise the core flows

```bash
# Award points (game-processor ingestion) — Gold player at $2/$5
curl -s -X POST http://localhost:5050/api/v1/points/award \
  -H 'Content-Type: application/json' \
  -d '{"playerId":"abc-123","tableId":456,"tableStakes":"2/5","bigBlind":5.00,"handId":"hand-1","dealtIn":true}'

# Player rewards summary (player-scoped via X-Player-Id)
curl -s http://localhost:5050/api/v1/player/rewards -H 'X-Player-Id: abc-123'

# Paginated history
curl -s 'http://localhost:5050/api/v1/player/rewards/history?limit=20&offset=0' -H 'X-Player-Id: abc-123'

# Leaderboard + own rank
curl -s 'http://localhost:5050/api/v1/leaderboard?limit=10' -H 'X-Player-Id: abc-123'

# Notifications + unread count
curl -s 'http://localhost:5050/api/v1/player/notifications?unread=true' -H 'X-Player-Id: abc-123'

# Admin: adjust points
curl -s -X POST http://localhost:5050/admin/points/adjust \
  -H 'Content-Type: application/json' \
  -d '{"playerId":"abc-123","points":-50,"reason":"correction"}'

# Admin: trigger monthly reset
curl -s -X POST http://localhost:5050/admin/maintenance/monthly-reset \
  -H 'Content-Type: application/json' -d '{"month":"2026-05"}'
```

## 5. Run tests

```bash
# Backend (NestJS) — unit + integration
docker compose exec rewards-api npm test
# or locally:
cd serverless-v2/services/rewards-api && npm install && npm test

# Frontend
cd serverless-v2/services/rewards-frontend && npm install && npm test
```

## 6. Validate against acceptance criteria

| Flow | Expected | Spec |
|------|----------|------|
| Award at $2/5 to Bronze | +5 earned, monthly+5, lifetime+5, ledger entry | US1 #1, SC-001 |
| Sitting-out hand (`dealtIn:false`) | no ledger entry, no change | US1 #3, FR-001 |
| Cross 500 monthly | immediate Silver, 1.25x next | US2 #1, SC-002 |
| Monthly reset of Platinum | lands ≥ Gold, monthly=0 | US2 #3, SC-007 |
| Leaderboard | top-100 ordered; own rank when outside | US4, SC-004 |
| Dismiss notification | unread count decrements, idempotent | US5 #3, SC-006 |
| Cross-player read | `403` | US3 #4, SC-009 |

## Troubleshooting

- **API container exits on start**: ensure Serverless Framework v3 is pinned (v4 requires a
  paid login). See `serverless-v2/services/rewards-api/package.json`.
- **Port 5000 in use**: macOS AirPlay Receiver — already remapped to 5050.
- **Table not found**: re-run `dynamodb-init` (`docker compose --profile rewards up -d dynamodb-init`).
- **Full reset**: `docker compose --profile rewards down -v && docker compose --profile rewards up -d`.
