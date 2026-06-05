#!/usr/bin/env bash
#
# Live demo: simulate gameplay and watch streaks feed the rewards economy.
# Run this in front of the team, then open http://localhost:4000 and log in as the demo player.
#
# Usage:  ./scripts/demo.sh [playerId]   (default: demo-live)
#
set -euo pipefail

API=${API_URL:-http://localhost:5050}
P=${1:-demo-live}
HDR_P=(-H "X-Player-Id: $P")

say() { printf "\n\033[1;36m%s\033[0m\n" "$*"; }
ok()  { printf "  \033[1;32m✓\033[0m %s\n" "$*"; }

jq_get() { python3 -c "import sys,json;d=json.load(sys.stdin);print(eval('d'+sys.argv[1]))" "$1"; }

say "Demo player: $P    API: $API"
until curl -s -o /dev/null -w '%{http_code}' "$API/api/v1/health" | grep -q 200; do sleep 1; done
ok "API healthy"

say "1) Daily login check-in (idempotent per UTC day)"
curl -s -X POST "$API/api/v1/player/streaks/check-in" "${HDR_P[@]}" >/dev/null
ok "checked in — login streak started"

say "2) Play a 7-consecutive-day streak (the engine would send these per hand)"
for d in 6 5 4 3 2 1 0; do
  when=$(date -u -v-"${d}"d +%Y-%m-%dT12:00:00.000Z 2>/dev/null || date -u -d "-${d} days" +%Y-%m-%dT12:00:00.000Z)
  resp=$(curl -s -X POST "$API/internal/streaks/hand-completed" -H 'Content-Type: application/json' \
    -d "{\"playerId\":\"$P\",\"handId\":\"d$d\",\"completedAt\":\"$when\"}")
  streak=$(echo "$resp" | jq_get "['data']['playStreak']")
  earned=$(echo "$resp" | jq_get "['data']['rewardsEarned']")
  printf "  %s  playStreak=%s  rewardsEarned=%s\n" "${when%T*}" "$streak" "$earned"
done
ok "7-day play streak — milestones at day 3 (+100) and day 7 (+300) credited to REWARDS points"

say "3) Grind ~60 cash hands today (\$10 BB) to climb the rewards tiers"
for i in $(seq 1 60); do
  curl -s -o /dev/null -X POST "$API/api/v1/points/award" -H 'Content-Type: application/json' \
    -d "{\"playerId\":\"$P\",\"bigBlind\":10,\"tableStakes\":\"5/10\",\"handId\":\"cash-$i\",\"dealtIn\":true}"
done
ok "60 hands played"

say "RESULT — the integration in one view"
echo "  REWARDS:"
curl -s "$API/api/v1/player/rewards" "${HDR_P[@]}" | python3 -c "
import sys,json; d=json.load(sys.stdin)['data']
print(f\"    tier={d['tier']['name']} ({d['tier']['multiplier']}x)  monthlyPoints={d['monthlyPoints']}  -> {d['pointsToNextTier']} to {d['nextTier']['name'] if d['nextTier'] else 'MAX'}\")"
echo "  STREAKS:"
curl -s "$API/api/v1/player/streaks" "${HDR_P[@]}" | python3 -c "
import sys,json; d=json.load(sys.stdin)['data']
print(f\"    play streak={d['playStreak']} (best {d['bestPlayStreak']})  next play milestone={d['nextPlayMilestone']}\")"
echo "  STREAK BONUSES IN THE REWARDS LEDGER (the integration):"
curl -s "$API/api/v1/player/rewards/history?limit=80" "${HDR_P[@]}" | python3 -c "
import sys,json
for r in json.load(sys.stdin)['data']:
    if r['type']=='bonus': print(f\"    +{int(r['earnedPoints'])} pts  reason={r.get('reason')}\")"

say "Now open  http://localhost:4000  and log in as  $P"
echo "  Rewards tab: tier, leaderboard, history (see the streak bonus rows)."
echo "  🔥 Streaks tab: play streak, heat map, milestone progress, reward log."
