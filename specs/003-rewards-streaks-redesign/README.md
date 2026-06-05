# Hijack Poker — Submission: Rewards + Streaks (with Neon redesign)

This is the submission README for the Hijack Poker technical assignment. The repo-root
[`README.md`](../../README.md) is the original skeleton documentation.

---

## 1. Which option(s) I chose and why

I implemented **Option A — Rewards System** and **Option C — Daily Streaks**, unified into a
single `rewards-frontend` + `rewards-api`, and then delivered a **high-fidelity front-end
redesign** ("Neon" direction) of both screens.

**Why:** Rewards and Streaks are the same product surface for a player — tier/points and
daily engagement reinforce each other (a streak milestone credits the rewards ledger). Building
them as one API + one frontend (rather than two siloed apps) mirrors how this would ship in
production and let a streak milestone call `PointsService.creditBonus()` directly. The Neon
redesign then re-skins both screens to a polished, consistent design system from the provided
`design_handoff_rewards_streaks_neon/` handoff — **frontend-only, no back-end changes** — which
is the most realistic "second iteration" of a feature: the data layer is proven, the UX gets
leveled up.

Spec-driven artifacts for each phase live under `specs/`:
- `specs/001-rewards-program/` — Rewards (points engine, tiers, leaderboard, history, notifications)
- `specs/002-daily-streaks/` — Daily Streaks (login/play streaks, milestones, calendar, freezes)
- `specs/003-rewards-streaks-redesign/` — the Neon redesign (this PR's headline feature)

---

## 2. Setup

Works with `docker compose` + a couple of commands. Requires Docker Desktop + Node 22 (for the
seed script).

```bash
cp .env.example .env                       # ports: API 5050, frontend 4000

# Start the full rewards+streaks stack (DynamoDB Local + table init + API + frontend)
docker compose --profile rewards up -d

# Seed demo data (50 players, ledgers, leaderboard, streak profiles + activity)
node scripts/seed-rewards.js

# Optional: a curated Gold-tier demo player with rich history + streaks
node scripts/seed-player-two.js            # → log in as player-002
```

Then open **http://localhost:4000** and log in with a seeded player ID (e.g. `player-001`,
`player-002`). The app bar switches between **Rewards** and **Streaks**.

> The seed scripts talk to DynamoDB Local on `localhost:8000` and use the AWS SDK already
> installed in `serverless-v2/services/rewards-api`. If running them outside Docker, prefix with
> `NODE_PATH=serverless-v2/services/rewards-api/node_modules DYNAMODB_ENDPOINT=http://localhost:8000`.

### Tests (single command)

```bash
cd serverless-v2/services/rewards-frontend && npm test     # frontend (Vitest) — 33 tests
cd serverless-v2/services/rewards-api && npm test          # backend (Jest) — business logic
```

---

## 3. What's implemented vs. stubbed/deferred

### Implemented

**Rewards (Option A)** — points engine (base × tier multiplier), 4-tier progression
(Bronze/Silver/Gold/Platinum), monthly leaderboard with the player's own pinned rank, paginated
points-history ledger, tier-upgrade/milestone notifications.

**Daily Streaks (Option C)** — login & play streaks with personal bests, next-milestone
progress, monthly activity calendar, streak-freeze protection (auto-applied on a missed day),
streak-reward ledger, and a daily check-in that credits the rewards ledger on milestones.

**Neon redesign (this PR)** — both screens rebuilt to the design handoff:
- Single design-token source + MUI theme; shared `AppShell` / `AppBar` with segmented
  Rewards⇄Streaks navigation, notification popover, contextual primary action.
- Rewards: `TierHero` (count-up headline), medal `Leaderboard` with pinned "You",
  data-driven `TierLadder`, paginated `PointsHistory`.
- Streaks: `StreakHeroes`, `NextMilestones`, `ActivityHeatmap`, `StreakFreezes`,
  `StreakRewards`, daily check-in with toast + confetti.
- Motion (entrance/count-up/progress/confetti) is opt-in and gated on
  `prefers-reduced-motion` + tab visibility — the final state renders correctly with no JS.
- Explicit loading / empty / error states on every panel.

### Stubbed / deferred (with rationale)

- **Authentication** — login is a player-ID stub (`X-Player-Id` header), as in the skeleton.
  Real auth/session is out of scope; the UI reuses the existing identity flow unchanged.
- **Tier ladder thresholds are mirrored client-side** (`config/tierLadder.ts`) from the API's
  `rewards.config.ts`. The API exposes the player's *current* tier but not the full ladder, and
  the redesign is no-back-end-change. A future `GET /tiers` endpoint would remove the mirror —
  noted in `research.md` (D2).
- **The prototype's 5th "Diamond" tier is intentionally not shipped** — the real config has 4
  tiers, and the UI renders server truth, not the prototype's fiction.
- **Fonts via Google Fonts CDN** (matches skeleton); bundling locally for strict offline
  rendering is a noted optional follow-up.
- **Live-data manual QA (quickstart checklist)** is the one remaining manual step; everything
  else is covered by the automated suite + production build.

---

## 4. Key architectural decisions & trade-offs

- **One rewards-api + one rewards-frontend for both features.** Streaks is built as modules
  inside the rewards-api so a milestone can credit the ledger in-process via
  `PointsService.creditBonus()`, instead of a cross-service call. Trade-off: the two domains
  share a deployable; benefit: transactional simplicity and one design system.
- **Redesign reuses the existing RTK Query data layer unchanged.** No endpoints changed, so the
  blast radius is the view layer only. Trade-off: where the design implied data the API doesn't
  provide, the UI falls back to an empty state rather than inventing fields.
- **Single design-token source (`theme/neonTokens.ts`) feeding the MUI theme.** Keeps the
  re-skin DRY and type-safe; no parallel CSS system. Trade-off: a few CSS vars only where
  keyframes need them.
- **"Final state is the base; motion is opt-in."** Entrance/count-up/progress/confetti activate
  only via a `data-ready` body flag set when motion is allowed, so SSR/print/reduced-motion/
  paused-tab all render the correct static result. This also makes component tests deterministic.
- **Tier-ladder fill aligns to rung geometry, not raw points.** The rungs are evenly spaced, so
  fill is computed to reach the current tier node + intra-tier progress (a Gold player visibly
  reaches the Gold node) rather than `points / maxThreshold`.
- **Dead code removed, not flagged.** Superseded components and the now-unused
  `getTimeline`/`TimelineEntry`/`tierMeta` were deleted (the server endpoint is untouched).

---

## 5. API documentation

**This PR (the Neon redesign) adds no REST endpoints** — it is a frontend re-skin that consumes
the existing `rewards-api` contract. The full consumed contract (request/response shapes, the
`{ data, meta? }` envelope, identity header, and parity notes) is documented in:

- **[`contracts/consumed-api.md`](./contracts/consumed-api.md)** — the 9 endpoints the UI calls.
- Underlying endpoint specs: `specs/001-rewards-program/contracts/` and
  `specs/002-daily-streaks/contracts/` (rewards + streaks REST definitions, error codes).

Summary of the contract the UI depends on (base `${API_URL}/api/v1`, identity via
`X-Player-Id`, all responses enveloped as `{ data, meta? }`):

| Method | Path | Returns | Notes |
|---|---|---|---|
| GET | `/dashboard/summary` | tier, monthlyPoints, pointsToNextTier, progressPct, leaderboardTop[], ownRank, unreadNotifications | Rewards home |
| GET | `/player/rewards/history?limit&offset` | `HistoryRow[]` + `meta{limit,offset,total}` | server pagination |
| GET | `/player/notifications?unread` | `NotificationItem[]` + `meta{unreadCount,total}` | bell popover |
| PATCH | `/player/notifications/{id}/dismiss` | `{ unreadCount }` | |
| GET | `/player/streaks` | `StreakState` | streak summary + next milestones |
| POST | `/player/streaks/check-in` | `StreakActionResult` (`changed`, `loginStreak`, `rewardsEarned[]`) | daily action; idempotent per day |
| GET | `/player/streaks/calendar?month` | `StreakCalendar` (`days[]` w/ `activity`) | heatmap |
| GET | `/player/streaks/rewards` | `StreakReward[]` | streak-reward ledger |
| GET | `/player/streaks/freezes` | `FreezeInfo` | available/used + history |

> **Unity mobile client note:** these are plain REST + JSON with a stable `{ data }` envelope,
> ISO-8601 timestamps, and an `X-Player-Id` header — directly consumable from a Unity C# client
> via `UnityWebRequest` + `JsonUtility`/Newtonsoft, with no GraphQL or websocket dependency for
> these read/action flows.

---

## 6. Tests

- **Frontend:** `npm test` in `serverless-v2/services/rewards-frontend` — **33 Vitest tests**
  across 13 files. Beyond happy paths, they cover: points-history **pagination bounds** (reset
  on page-size change, prev/next disabled at the ends), daily check-in **first vs. repeat
  same-day** (no double-count), tab navigation, notification **popover open + scrim-dismiss**,
  tier-ladder **parity** (4 tiers, no Diamond) and **fill geometry** (reaches the current node),
  milestone progress math, and **reduced-motion** rendering of count-ups/progress.
- **Backend:** `npm test` in `serverless-v2/services/rewards-api` — Jest unit/integration over
  the points/tier/streak business logic (multipliers, tier transitions, milestone crediting,
  freeze protection).
- **Build gate:** `npm run build` (strict `tsc` + Vite) and `npm run lint`/`format` are green.
