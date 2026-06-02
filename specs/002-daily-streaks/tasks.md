---
description: "Task list for Daily Streaks implementation"
---

# Tasks: Daily Streaks

**Input**: Design documents from `specs/002-daily-streaks/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: INCLUDED — required by constitution Principle II and the challenge acceptance
criteria (unit tests on streak mechanics; integration on check-in → streak → reward flow).

**Context**: Built as new modules inside the existing **`rewards-api`** (NestJS) and a Streaks
tab in the existing **`rewards-frontend`**. Runs under the existing `rewards` Docker profile;
the four `streaks-*` tables are already provisioned. Reuses the existing auth guards, response
envelope, exception filter, and DynamoDB provider.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Different files, no incomplete dependencies → parallelizable
- **[Story]**: US1–US6 from spec.md

## Path Conventions

- **Backend**: `serverless-v2/services/rewards-api/src/...`; tests in `.../test/` (e2e) and
  colocated `*.spec.ts` (unit)
- **Frontend**: `serverless-v2/services/rewards-frontend/src/...`; colocated `*.test.tsx`

---

## Phase 1: Setup

**Purpose**: Streak domain constants and pure rules (no new tooling — rewards-api is set up).

- [ ] T001 [P] Create streak config in `serverless-v2/services/rewards-api/src/config/streaks.config.ts` (MILESTONES [3,7,14,30,60,90]; login/play REWARDS schedule; FREE_FREEZE_PER_MONTH=1; STREAK_DISPLAY_CAP=365; streaks table names with env defaults `streaks-players`/`streaks-activity`/`streaks-rewards`/`streaks-freeze-history`)
- [ ] T002 [P] Create pure streak rules in `serverless-v2/services/rewards-api/src/config/streaks.rules.ts` (`dayKey(date)`→YYYY-MM-DD UTC, `daysBetween(a,b)`, `nextStreak(prev,lastKey,todayKey,freezeAvailable)`→{streak,usedFreeze,broken}, `milestonesCrossed(prev,next)`, `monthOf(date)`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Streak data access + module wiring every story depends on.

**⚠️ CRITICAL**: No user-story work begins until this phase is complete.

- [ ] T003 [P] Add streak domain interfaces in `serverless-v2/services/rewards-api/src/shared-types/streaks.ts` (StreakProfile, DailyActivity, StreakReward, FreezeRecord) per data-model.md
- [ ] T004 Streaks repository in `serverless-v2/services/rewards-api/src/modules/streaks/streaks.repository.ts` (streaks-players get/put/update; streaks-activity put/get/queryMonth via PK+SK-between)
- [ ] T005 StreaksModule scaffold in `serverless-v2/services/rewards-api/src/modules/streaks/streaks.module.ts` and register it in `src/app.module.ts` (imports PointsModule for the integration seam)

**Checkpoint**: Streak profile/activity can be read/written; module loads in the app.

---

## Phase 3: User Story 1 - Build a Daily Login Streak (Priority: P1) 🎯 MVP

**Goal**: Idempotent daily check-in that increments/resets the login streak on UTC days and
tracks the personal best.

**Independent Test**: Check in across consecutive days → climbs; twice same day → unchanged;
skip a day → resets to 1; best retained.

### Tests for User Story 1 ⚠️

- [ ] T006 [P] [US1] Unit tests for streak transition + dayKey in `serverless-v2/services/rewards-api/src/config/streaks.rules.spec.ts` (consecutive/missed/same-day/gap>2/new-player; UTC boundary)
- [ ] T007 [P] [US1] Integration test for check-in across days in `serverless-v2/services/rewards-api/test/streaks-checkin.e2e-spec.ts` (increment, idempotent same-day, reset, best update)

### Implementation for User Story 1

- [ ] T008 [US1] `StreaksService.checkIn(playerId, now)` in `serverless-v2/services/rewards-api/src/modules/streaks/streaks.service.ts` (idempotent per day; apply login transition; update best; write/merge daily activity row; **on reset, backfill a streak-broken activity row for each missed day** per FR-006; new player → 1)
- [ ] T009 [US1] Check-in DTO + StreaksController `POST /api/v1/player/streaks/check-in` and `GET /api/v1/player/streaks` (state + next login/play milestones; **cap returned streak values at 365** per FR-004) in `serverless-v2/services/rewards-api/src/modules/streaks/streaks.controller.ts` (AuthGuard + player scope)

**Checkpoint**: Login streak works end-to-end and is independently demoable.

---

## Phase 4: User Story 2 - Build a Play Streak from Hands (Priority: P1)

**Goal**: A completed hand advances the play streak idempotently per UTC day, tracked
independently with its own best.

**Independent Test**: Hand on consecutive days → climbs; multiple hands same day → one
increment; skipped day → reset.

### Tests for User Story 2 ⚠️

- [ ] T010 [P] [US2] Integration test for hand-completed → play streak in `serverless-v2/services/rewards-api/test/streaks-play.e2e-spec.ts` (advance once/day, idempotent, reset)

### Implementation for User Story 2

- [ ] T011 [US2] `StreaksService.recordHand(playerId, completedAt)` in `streaks.service.ts` (idempotent per day; play transition; best; activity row `played=true`)
- [ ] T012 [US2] Hand-completed DTO + `StreaksInternalController` `POST /internal/streaks/hand-completed` in `serverless-v2/services/rewards-api/src/modules/streaks/streaks-internal.controller.ts` (trusted caller; not player-scoped)

**Checkpoint**: Play streak advances from hand events independently of login.

---

## Phase 5: User Story 3 - Earn Streak Rewards into the Rewards System (Priority: P1)

**Goal**: Milestones grant rewards that are recorded AND credited into the rewards points ledger
(monthly/lifetime + tier), once per streak cycle.

**Independent Test**: Drive a streak to each milestone → one correct reward, a `bonus` entry in
`rewards-transactions`, and the player's rewards monthly/lifetime increase by the reward.

### Tests for User Story 3 ⚠️

- [ ] T013 [P] [US3] Regression test for the seam in `serverless-v2/services/rewards-api/src/modules/points/points.service.spec.ts` (`creditBonus` writes a bonus entry, bumps monthly+lifetime, triggers tier eval)
- [ ] T014 [P] [US3] Unit test milestone detection + once-per-cycle in `serverless-v2/services/rewards-api/src/modules/streaks/streaks.service.spec.ts` (each threshold; no duplicate in a cycle; re-earn after reset)
- [ ] T015 [P] [US3] Integration test the full linkage in `serverless-v2/services/rewards-api/test/streaks-rewards.e2e-spec.ts` (milestone → streaks-rewards row + bonus in rewards-transactions + rewards balance increase + tier re-eval per contracts/integration.md; **assert a repeat same-day check-in does NOT credit a second bonus** — guards the once-per-cycle/idempotency seam, SC-003)

### Implementation for User Story 3

- [ ] T016 [US3] Add `creditBonus(playerId, points, reason)` to `serverless-v2/services/rewards-api/src/modules/points/points.service.ts` (append `bonus` ledger entry, update counters, tier eval, leaderboard upsert; export for streaks) — the integration seam
- [ ] T017 [P] [US3] Streak rewards repository in `serverless-v2/services/rewards-api/src/modules/streaks/streak-rewards.repository.ts` (append-only streaks-rewards; list newest-first)
- [ ] T018 [US3] Wire milestone handling into `streaks.service.ts` (on check-in/hand: detect crossed milestones not in the cycle set → write reward row → call `PointsService.creditBonus` with reason `streak_<type>_milestone_<days>` → track cycle sets, clear on reset) and add `GET /api/v1/player/streaks/rewards` to the controller (depends on T008, T011, T016, T017)

**Checkpoint**: Streaks feed the rewards economy — the core integration is provable.

---

## Phase 6: User Story 4 - Protect a Streak with a Freeze (Priority: P2)

**Goal**: One free freeze per calendar month protects a single missed day for both streaks;
two consecutive missed days still reset.

**Independent Test**: Miss one day with a freeze → preserved + consumed; miss two → reset.

### Tests for User Story 4 ⚠️

- [ ] T019 [P] [US4] Unit test freeze grant/consume + one-day-only rule in `serverless-v2/services/rewards-api/src/modules/streaks/freeze.service.spec.ts`
- [ ] T020 [P] [US4] Integration test freeze preserve vs reset in `serverless-v2/services/rewards-api/test/streaks-freeze.e2e-spec.ts`

### Implementation for User Story 4

- [ ] T021 [P] [US4] Freeze repository in `serverless-v2/services/rewards-api/src/modules/streaks/freeze.repository.ts` (streaks-freeze-history append + list)
- [ ] T022 [US4] FreezeService in `serverless-v2/services/rewards-api/src/modules/streaks/freeze.service.ts` (lazy monthly grant by `lastFreezeGrantMonth`; consume → decrement balance + history row + `freezesUsedThisMonth`)
- [ ] T023 [US4] Integrate freeze into the streak transition in `streaks.service.ts` (consume **at most one freeze per missed calendar day** — free-monthly before purchased — protecting any streak whose one-day gap ends on that day; mark/backfill that activity row `freezeUsed`; gaps > 1 day reset regardless) and add `GET /api/v1/player/streaks/freezes`

**Checkpoint**: Freezes preserve streaks correctly within the one-day rule.

---

## Phase 7: User Story 5 - View the Streak Dashboard (Priority: P2)

**Goal**: A Streaks tab in the existing dashboard: current/best streaks, 30-day heat map, next
milestones, freeze panel, reward log.

**Independent Test**: For a player with activity, every figure/heat-map color/milestone/freeze/
reward matches underlying records; cross-player read → 403.

### Tests for User Story 5 ⚠️

- [ ] T024 [P] [US5] Integration test calendar + scope in `serverless-v2/services/rewards-api/test/streaks-dashboard.e2e-spec.ts` (calendar heat-map states; 401/403)
- [ ] T025 [P] [US5] Frontend tests for StreakSummary + CalendarHeatMap in `serverless-v2/services/rewards-frontend/src/features/streaks/StreakSummary.test.tsx` and `CalendarHeatMap.test.tsx`

### Implementation for User Story 5

- [ ] T026 [US5] Add `GET /api/v1/player/streaks/calendar?month=YYYY-MM` to the controller + service (month-partition query → days with `activity` state; **fill any day with no activity row as `activity: none`** so all month days render, per FR-017)
- [ ] T027 [P] [US5] Add streak endpoints to `serverless-v2/services/rewards-frontend/src/api/rewardsApi.ts` (streaks, check-in, calendar, rewards, freezes) + types
- [ ] T028 [P] [US5] StreakSummary component in `serverless-v2/services/rewards-frontend/src/features/streaks/StreakSummary.tsx` (login/play streaks + bests)
- [ ] T029 [P] [US5] CalendarHeatMap component in `serverless-v2/services/rewards-frontend/src/features/streaks/CalendarHeatMap.tsx` (30-day color grid: none/login_only/played/freeze/broken)
- [ ] T030 [P] [US5] MilestoneProgress component in `serverless-v2/services/rewards-frontend/src/features/streaks/MilestoneProgress.tsx`
- [ ] T031 [P] [US5] FreezePanel + StreakRewardLog components in `serverless-v2/services/rewards-frontend/src/features/streaks/`
- [ ] T032 [US5] Streaks page + `/streaks` route in `serverless-v2/services/rewards-frontend/src/pages/Streaks.tsx` and `src/App.tsx`; add a nav link from the rewards Dashboard

**Checkpoint**: Players can see and understand their streaks in the UI.

---

## Phase 8: User Story 6 - Access Streaks from the Mobile Client (Priority: P3)

**Goal**: Lean, player-scoped, consistently shaped endpoints suitable for the Unity client.

**Independent Test**: Through the mobile-facing interface, check in and read state/calendar/
rewards/freezes for a player; shapes are stable and scoped.

### Tests for User Story 6 ⚠️

- [ ] T033 [P] [US6] Integration test mobile access pattern in `serverless-v2/services/rewards-api/test/streaks-mobile.e2e-spec.ts` (check-in idempotent + reads return lean scoped payloads; cross-player 403)

### Implementation for User Story 6

- [ ] T034 [US6] Verify the streak endpoints meet the mobile contract (lean payloads, consistent envelope) and document them in `serverless-v2/services/rewards-api/README.md` (Streaks section) + confirm against `specs/002-daily-streaks/contracts/streaks-player-api.md`

**Checkpoint**: All six user stories independently functional.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T035 [P] Extend `scripts/seed-rewards.js` (or add `scripts/seed-streaks.js`) to seed streak profiles, recent activity rows, and a few streak rewards for demo players
- [ ] T036 [P] Update `serverless-v2/services/rewards-api/README.md` endpoint table with the streak routes
- [ ] T037 Performance check: confirm calendar uses a single month-partition query and profile reads are O(1) (no hot-path Scans; constitution IV)
- [ ] T038 Run full backend (`npm test` + `npm run test:e2e`) and frontend (`npm test`) suites to green; coverage of streak/freeze/milestone logic intact
- [ ] T039 Run `specs/002-daily-streaks/quickstart.md` validation, including the rewards-integration spot-check

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → user stories.
- **US1 (P1)** and **US2 (P1)** are independent of each other (login vs play), both build on
  Foundational; **US3 (P1)** depends on US1/US2 producing streaks AND on the `creditBonus` seam.
- **US4 (P2)** modifies the transition used by US1/US2 (freeze branch) — additive.
- **US5 (P2)** depends on streak data existing (US1–US4); **US6 (P3)** layers on the same endpoints.

### Critical path

Setup → Foundational → US1/US2 (streaks) → US3 (rewards integration) → US4 (freeze) → US5 (UI) → US6

### Within Each User Story

- Tests first and failing → repositories → service logic → endpoints → frontend wiring.
- The money/engagement math (streak transition, milestone, freeze) gets deterministic unit tests.

### Parallel Opportunities

- Setup T001/T002 parallel; Foundational T003 parallel with planning of T004.
- US3 tests T013/T014/T015 parallel; US5 frontend components T028–T031 are independent files.
- US1 and US2 can proceed in parallel after Foundational.

---

## Parallel Example: User Story 3 (the integration)

```bash
# Tests first (parallel):
Task: "Regression test creditBonus in points.service.spec.ts"
Task: "Unit test milestone detection in streaks.service.spec.ts"
Task: "Integration test milestone → streaks-rewards + rewards bonus in streaks-rewards.e2e-spec.ts"
```

---

## Implementation Strategy

### MVP First (US1 + US2 + US3 — all P1)

1. Setup + Foundational
2. US1 login streak + US2 play streak (the engagement engine)
3. US3 — milestones credit the rewards ledger (**the integration payoff**)
4. **STOP and VALIDATE**: a streak milestone shows up as bonus points in the rewards balance and
   can move the player's tier

### Incremental Delivery

Setup+Foundational → US1+US2 → US3 (MVP, integration proven) → US4 freeze → US5 dashboard →
US6 mobile. Each adds value without breaking prior stories.

### Notes

- The only change to existing code is the additive `PointsService.creditBonus()` (T016) and a
  nav link (T032) — keep these isolated so the rewards feature stays intact.
- UTC day math and idempotency are the highest-risk areas — cover them first.
- Commit after each task or logical group; verify tests fail before implementing.
