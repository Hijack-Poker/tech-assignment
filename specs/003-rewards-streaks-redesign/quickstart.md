# Quickstart — Rewards & Streaks Redesign (Neon)

How to run and verify the redesigned Rewards Dashboard and Streaks screens. The redesign is
frontend-only; the `rewards-api` and its data are unchanged.

## Prerequisites

- Docker + Docker Compose (for the full offline stack), or Node 18+ for the frontend alone.
- Repo root: `/Users/james/Poker`.

## Run the full stack (recommended)

The frontend and API share the `rewards` Docker profile:

```bash
docker compose --profile rewards up
```

- API: http://localhost:5050
- Frontend: http://localhost:4000

## Run the frontend alone (against a running API)

```bash
cd serverless-v2/services/rewards-frontend
npm install
VITE_API_URL=http://localhost:5050 npm run dev   # serves on http://localhost:4000
```

## Sign in

1. Open http://localhost:4000 → redirected to `/login`.
2. Enter a seeded player ID (e.g. `p1-uuid-0001`) and submit. The ID is stored and sent as the
   `X-Player-Id` header.

## Verify — Rewards Dashboard (`/`)

- [ ] App bar shows brand, segmented **Rewards | Streaks** control (Rewards active), bell with
      unread badge, and a **Log out** action.
- [ ] **Tier hero**: tier name/badge, monthly points headline (counts up once, then static),
      next-tier row + filled progress bar, three stat tiles (Global Rank, This Month,
      Multiplier) — all real values.
- [ ] **Leaderboard**: top rows with medals for ranks 1–3, your **pinned** highlighted row with
      your rank/points (or no pinned row if unranked).
- [ ] **Tier Ladder**: exactly **four** rungs — Bronze, Silver, Gold, Platinum (no Diamond);
      your current tier marked "YOU"; lower tiers completed, higher locked; track fill matches
      your points.
- [ ] **Points History**: table with Date/Type tag/Stakes/Base/Mult/Earned (+reason). Change
      rows-per-page (10/25/50) → resets to first page; next/prev update rows and the
      "x–y of total" label; prev disabled on page 1, next disabled on the last page.
- [ ] **Notifications**: bell opens a popover; clicking outside (scrim) closes it; dismissing an
      item lowers the badge count.

## Verify — Streaks (`/streaks`)

- [ ] Switching the segmented control navigates here; title becomes **Streaks**; primary action
      becomes **Daily check-in**.
- [ ] **Streak heroes**: login and play counters with personal bests.
- [ ] **Next milestones**: login + play rows with target/reward, progress bar, and
      remaining-days.
- [ ] **Activity heatmap**: current month, each day at its correct level (none/logged/played/
      freeze/broken), today ringed, legend present, active-days pill correct.
- [ ] **Streak freezes**: available + used token chips and explanatory copy.
- [ ] **Streak rewards**: table of recent milestone rewards.
- [ ] **Daily check-in**: first click → login streak +1, today marked active, success toast
      (and confetti if motion enabled), action shows "checked in". Second click same day →
      "already checked in", no double count.

## Verify — states & accessibility

- [ ] Each panel shows a clear **loading**, **empty** (new player with no data), and **error**
      (stop the API) state — errors are human-readable, no stack traces.
- [ ] OS "reduce motion" on (or DevTools emulate `prefers-reduced-motion: reduce`): both screens
      render their **final** state with no animation, no zeros, no confetti.
- [ ] Resize below ~900px: multi-column rows collapse to one column, the headline figure scales
      down, tables scroll horizontally; nothing clipped/overlapping.
- [ ] Re-login as a different player: data refreshes to that player (no stale cache).

## Tests

```bash
cd serverless-v2/services/rewards-frontend
npm test          # Vitest — component + interaction tests must pass
npm run build     # tsc (strict) + vite build must succeed
```

## Done criteria (maps to spec Success Criteria)

- Both screens match the Neon handoff visually (SC-001), show only real data (SC-002).
- Tab switch always lands on the right screen/title/action (SC-003).
- Check-in increments once per day, never double (SC-004).
- Pagination correct and bounded (SC-005).
- Reduced-motion renders final state (SC-006); narrow widths usable (SC-007); every panel has
  loading/empty/error (SC-008).
