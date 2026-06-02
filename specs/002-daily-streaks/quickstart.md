# Quickstart: Daily Streaks

Daily Streaks runs inside the existing rewards stack (no separate profile/service).

## 1. Start (same profile as rewards)

```bash
cd /Users/james/Poker
docker compose --profile rewards up -d     # provisions streaks-* tables too
```

API on `:5050`, frontend on `:4000`. The `streaks-*` tables are created by `dynamodb-init`.

## 2. Exercise the streak flows

```bash
P="streak-demo"
# Daily login check-in (idempotent per UTC day)
curl -s -X POST http://localhost:5050/api/v1/player/streaks/check-in -H "X-Player-Id: $P"; echo
# Record a completed hand (advances the play streak)
curl -s -X POST http://localhost:5050/internal/streaks/hand-completed \
  -H 'Content-Type: application/json' \
  -d "{\"playerId\":\"$P\",\"handId\":\"h1\"}"; echo
# Streak state
curl -s http://localhost:5050/api/v1/player/streaks -H "X-Player-Id: $P"; echo
# Calendar heat-map data
curl -s "http://localhost:5050/api/v1/player/streaks/calendar?month=2026-06" -H "X-Player-Id: $P"; echo
# Streak rewards + freezes
curl -s http://localhost:5050/api/v1/player/streaks/rewards -H "X-Player-Id: $P"; echo
curl -s http://localhost:5050/api/v1/player/streaks/freezes -H "X-Player-Id: $P"; echo
```

## 3. Verify the rewards integration (the point of this feature)

After a streak hits a milestone, the reward must also appear in the **rewards** balance:

```bash
# Streak reward history
curl -s http://localhost:5050/api/v1/player/streaks/rewards -H "X-Player-Id: $P"
# Same player's rewards balance — monthly/lifetime should include the streak bonus
curl -s http://localhost:5050/api/v1/player/rewards -H "X-Player-Id: $P"
# Rewards history should show a `bonus` entry with reason streak_*_milestone_*
curl -s "http://localhost:5050/api/v1/player/rewards/history?limit=5" -H "X-Player-Id: $P"
```

## 4. Open the dashboard

`http://localhost:4000` → log in as the player → **Streaks** tab (heat map, milestones, freezes).

## 5. Tests

```bash
cd serverless-v2/services/rewards-api && npm test && npm run test:e2e
cd serverless-v2/services/rewards-frontend && npm test
```

## Acceptance spot-checks

| Flow | Expected | Spec |
|------|----------|------|
| Check-in 2 consecutive days | login streak 1 → 2 | US1, SC-001 |
| Check-in twice same day | unchanged | US1 #3, SC-002 |
| Hand completed | play streak advances once/day | US2, SC-002 |
| Reach a milestone | streak reward + **bonus in rewards balance** + tier re-eval | US3, SC-004/005 |
| Miss one day with freeze | streak preserved, freeze consumed | US4, SC-006 |
| Cross-player read | 403 | US6, SC-009 |
