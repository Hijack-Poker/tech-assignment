---
description: "Task list for Rewards Program implementation"
---

# Tasks: Rewards Program

**Input**: Design documents from `specs/001-rewards-program/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: INCLUDED — required by constitution Principle II (Testing Standards, NON-NEGOTIABLE)
and the challenge acceptance criteria (unit tests on points/tier logic; integration on the
award flow).

**Organization**: Tasks are grouped by user story (priority order from spec.md) for
independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1–US6 maps to spec.md user stories

## Path Conventions

- **Backend (NestJS)**: `serverless-v2/services/rewards-api/src/...`, tests in
  `serverless-v2/services/rewards-api/test/` (integration) and colocated `*.spec.ts` (unit)
- **Frontend (React)**: `serverless-v2/services/rewards-frontend/src/...`, colocated `*.test.tsx`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Replace the Express/JS stub with a NestJS TypeScript project and tooling.

- [ ] T001 Replace Express stub with NestJS in `serverless-v2/services/rewards-api/package.json` (add `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `serverless-http`, `class-validator`, `class-transformer`, `ulid`, `reflect-metadata`, `rxjs`; keep `serverless`/`serverless-offline` v3; add `@nestjs/testing`, `supertest`, `ts-jest`, `@types/*` dev deps)
- [ ] T002 [P] Add strict `tsconfig.json` + `tsconfig.build.json` + `nest-cli.json` in `serverless-v2/services/rewards-api/` (strict, `experimentalDecorators`, `emitDecoratorMetadata`, target ES2022)
- [ ] T003 [P] Configure ESLint + Prettier in `serverless-v2/services/rewards-api/.eslintrc.cjs` and `.prettierrc`
- [ ] T004 [P] Configure Jest (ts-jest) in `serverless-v2/services/rewards-api/jest.config.js` with unit + e2e projects; wire `test`/`test:e2e` scripts in `package.json`
- [ ] T005 Update `serverless-v2/services/rewards-api/serverless.offline.yml` handler to `dist/main.api` (or ts-node entry) and confirm container `npm install && build && serverless offline` boots on host port 5050

**Checkpoint**: `docker compose --profile rewards up rewards-api` builds and serves `/api/v1/health`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Cross-cutting infrastructure every user story depends on.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

- [ ] T006 [P] Create DynamoDB provider module in `serverless-v2/services/rewards-api/src/common/dynamo/dynamo.module.ts` + `dynamo.service.ts` (typed `DynamoDBDocumentClient` honoring `DYNAMODB_ENDPOINT`, local creds; mirrors `shared/config/dynamo.js`)
- [ ] T007 [P] Create rewards config in `serverless-v2/services/rewards-api/src/config/rewards.config.ts` (TIERS 1–4 with thresholds 0/500/2000/10000 + multipliers 1.0/1.25/1.5/2.0; stakes→base-points bands; milestones 500/1k/2.5k/5k; table names)
- [ ] T008 [P] Pure tier/points helpers in `serverless-v2/services/rewards-api/src/config/rewards.rules.ts` (`tierForMonthlyPoints`, `nextTier`, `basePointsForBigBlind`, `monthKey(dateUtc)`) — no side effects
- [ ] T009 [P] Shared domain interfaces in `serverless-v2/services/rewards-api/src/shared-types/` (`player.ts`, `transaction.ts`, `notification.ts`, `leaderboard-entry.ts`) per data-model.md
- [ ] T010 [P] Auth guard stub + decorator in `serverless-v2/services/rewards-api/src/common/auth/auth.guard.ts` and `current-player.decorator.ts` (reads `X-Player-Id`, 401 if missing)
- [ ] T011 [P] Player-scope guard in `serverless-v2/services/rewards-api/src/common/auth/player-scope.guard.ts` (403 if path/body playerId ≠ identity) and admin guard stub in `admin.guard.ts`
- [ ] T012 [P] Global success-envelope interceptor in `serverless-v2/services/rewards-api/src/common/interceptors/response.interceptor.ts` (`{ data, meta }`)
- [ ] T013 [P] Global exception filter in `serverless-v2/services/rewards-api/src/common/filters/all-exceptions.filter.ts` (`{ error, message }`, ISO-8601 UTC, no internal leakage)
- [ ] T014 [P] Pagination DTO in `serverless-v2/services/rewards-api/src/common/dto/pagination.dto.ts` (`limit` 1–100 default 20, `offset` ≥ 0)
- [ ] T015 Notifications write capability in `serverless-v2/services/rewards-api/src/modules/notifications/notifications.repository.ts` + `notifications.service.ts` (`create()` only; ULID id) — needed by P1 stories for tier/milestone events
- [ ] T016 Bootstrap app in `serverless-v2/services/rewards-api/src/main.ts` (serverless-http wrap, `ValidationPipe` whitelist+transform, global interceptor + filter) and `src/app.module.ts` (imports DynamoModule, config)
- [ ] T017 [P] [Frontend] Add RTK Query base API slice in `serverless-v2/services/rewards-frontend/src/api/rewardsApi.ts` (baseUrl `VITE_API_URL`, `X-Player-Id` header) and register reducer/middleware in existing `src/store.ts`
- [ ] T018 [P] [Frontend] Typed response models in `serverless-v2/services/rewards-frontend/src/api/types.ts` matching contract DTOs

**Checkpoint**: App boots with envelope/filter/guards; config + rules unit-importable; notifications can be written.

---

## Phase 3: User Story 1 - Earn Points from Gameplay (Priority: P1) 🎯 MVP

**Goal**: Award stakes-based, multiplier-scaled points for dealt-in hands as immutable ledger
entries; update monthly/lifetime counters; auto-create profiles; fire milestone notifications.

**Independent Test**: POST `/api/v1/points/award` at varying stakes/tiers → correct ledger
entries + counter updates; `dealtIn:false` → no entry; verify ledger never mutates.

### Tests for User Story 1 ⚠️

- [ ] T019 [P] [US1] Unit tests for base-points/earned-points calc in `serverless-v2/services/rewards-api/src/modules/points/points.service.spec.ts` (all stakes bands × tier multipliers; sitting-out → 0)
- [ ] T020 [P] [US1] Integration test for award flow in `serverless-v2/services/rewards-api/test/points-award.e2e-spec.ts` (award → ledger entry + monthly/lifetime; auto-create; append-only)

### Implementation for User Story 1

- [ ] T021 [P] [US1] Players repository in `serverless-v2/services/rewards-api/src/modules/points/players.repository.ts` (get, putNew at Bronze, atomic counter update with monthlyPoints floor ≥ 0)
- [ ] T022 [P] [US1] Transactions (ledger) repository in `serverless-v2/services/rewards-api/src/modules/points/transactions.repository.ts` (append-only put; query newest-first)
- [ ] T023 [US1] Award DTO in `serverless-v2/services/rewards-api/src/modules/points/dto/award-points.dto.ts` (`playerId`, `bigBlind`, `dealtIn` required; `tableId`/`tableStakes`/`handId` optional; class-validator)
- [ ] T024 [US1] Points service in `serverless-v2/services/rewards-api/src/modules/points/points.service.ts` (calc base→earned, capture multiplier, write ledger, update counters, auto-create profile, milestone check → `notifications.create`) — depends on T015, T021, T022
- [ ] T025 [US1] Points controller `POST /api/v1/points/award` in `serverless-v2/services/rewards-api/src/modules/points/points.controller.ts` + `points.module.ts` (trusted-caller; returns 201 envelope per contracts/points-api.md)
- [ ] T026 [US1] Register PointsModule in `app.module.ts` and verify 201/400 responses against contract

**Checkpoint**: Points award works end-to-end; ledger is append-only; counters correct. MVP demoable.

---

## Phase 4: User Story 2 - Advance Through Reward Tiers (Priority: P1)

**Goal**: Immediate tier upgrades at thresholds with new multiplier; monthly reset with
one-tier-drop floor (never below Bronze); tier-change notifications.

**Independent Test**: Drive monthly points across thresholds → immediate upgrade; reset a
Platinum player → lands ≥ Gold; every tier change creates a notification.

### Tests for User Story 2 ⚠️

- [ ] T027 [P] [US2] Unit tests for progression + reset/floor in `serverless-v2/services/rewards-api/src/modules/tiers/tiers.service.spec.ts` (each threshold; multi-threshold jump; reset from all 4 tiers; Bronze stays Bronze)
- [ ] T028 [P] [US2] Integration test for tier upgrade on award in `serverless-v2/services/rewards-api/test/tier-progression.e2e-spec.ts` (cross 500 → Silver, next award uses 1.25x; notification created)

### Implementation for User Story 2

- [ ] T029 [P] [US2] Tiers service in `serverless-v2/services/rewards-api/src/modules/tiers/tiers.service.ts` (`evaluate(player)` upgrade detection; `reset(player)` = max(Bronze, prevPeak−1), zero monthly, keep lifetime, set tierFloor) + `tiers.module.ts`
- [ ] T030 [US2] Wire tier evaluation into `points.service.ts` award path: upgrade immediately on threshold, persist `currentTier`/`lastTierChangeAt`, create `tier_upgrade` notification (depends on T024, T029)
- [ ] T031 [US2] Monthly reset operation invokable from a service method (`tiers.service.reset` across players) creating `tier_downgrade` notifications; expose trigger wiring for the admin endpoint in US6

**Checkpoint**: Tiers upgrade live and reset correctly with floor protection; notifications emitted.

---

## Phase 5: User Story 3 - View Personal Rewards Status (Priority: P2)

**Goal**: Player-scoped summary, paginated history, 6-month tier timeline, and a composed
web BFF view; players never see others' data.

**Independent Test**: For a seeded player, load summary/history/timeline → values match
ledger/tier; request another player's data → 403.

### Tests for User Story 3 ⚠️

- [ ] T032 [P] [US3] Integration test for player-scope + summary/history in `serverless-v2/services/rewards-api/test/player-rewards.e2e-spec.ts` (correct shapes; pagination no dup/skip; cross-player → 403)
- [ ] T033 [P] [US3] Frontend test for SummaryCard + HistoryTable in `serverless-v2/services/rewards-frontend/src/features/summary/SummaryCard.test.tsx`

### Implementation for User Story 3

- [ ] T034 [P] [US3] Player rewards service in `serverless-v2/services/rewards-api/src/modules/dashboard/dashboard.service.ts` (summary with pointsToNextTier/progressPct; history via transactions repo; timeline last 6 months)
- [ ] T035 [US3] Player controller endpoints `GET /api/v1/player/rewards`, `/rewards/history`, `/rewards/timeline` in `serverless-v2/services/rewards-api/src/modules/dashboard/player.controller.ts` (auth + player-scope guards)
- [ ] T036 [US3] Web BFF `GET /api/v1/dashboard/summary` in `serverless-v2/services/rewards-api/src/modules/dashboard/dashboard.controller.ts` + `dashboard.module.ts` (composes summary + top-10 + ownRank + unreadCount)
- [ ] T037 [P] [US3] RTK Query endpoints (rewards, history, timeline, dashboardSummary) in `serverless-v2/services/rewards-frontend/src/api/rewardsApi.ts`
- [ ] T038 [P] [US3] SummaryCard component in `serverless-v2/services/rewards-frontend/src/features/summary/SummaryCard.tsx` (tier badge, monthly points, progress bar)
- [ ] T039 [P] [US3] HistoryTable (paginated) in `serverless-v2/services/rewards-frontend/src/features/history/HistoryTable.tsx`
- [ ] T040 [P] [US3] TierTimeline (6 months) in `serverless-v2/services/rewards-frontend/src/features/timeline/TierTimeline.tsx`
- [ ] T041 [US3] Wire components into `serverless-v2/services/rewards-frontend/src/pages/Dashboard.tsx`

**Checkpoint**: Authenticated player sees accurate rewards status on web + mobile endpoints.

---

## Phase 6: User Story 4 - Compete on the Monthly Leaderboard (Priority: P2)

**Goal**: Top-100 monthly leaderboard ordered by points with deterministic tie-break; caller's
own rank even when outside top 100.

**Independent Test**: Seed known monthly totals → correct ordering + tie-break; player ranked
250th sees own rank.

### Tests for User Story 4 ⚠️

- [ ] T042 [P] [US4] Unit tests for ranking + tie-break in `serverless-v2/services/rewards-api/src/modules/leaderboard/leaderboard.service.spec.ts` (sort desc; equal points → earliest reachedAt; ownRank outside top)
- [ ] T043 [P] [US4] Integration test in `serverless-v2/services/rewards-api/test/leaderboard.e2e-spec.ts` (top-N + ownRank for out-of-top player)

### Implementation for User Story 4

- [ ] T044 [P] [US4] Leaderboard repository in `serverless-v2/services/rewards-api/src/modules/leaderboard/leaderboard.repository.ts` (upsert per (monthKey, playerId); query by monthKey)
- [ ] T045 [US4] Leaderboard service in `serverless-v2/services/rewards-api/src/modules/leaderboard/leaderboard.service.ts` (in-memory sort + tie-break, rank assignment, ownRank) + `leaderboard.module.ts`
- [ ] T046 [US4] `GET /api/v1/leaderboard` controller in `serverless-v2/services/rewards-api/src/modules/leaderboard/leaderboard.controller.ts` (player-scoped for ownRank)
- [ ] T047 [US4] Wire leaderboard projection update into `points.service.ts` award path (upsert leaderboard row with monthlyPoints + reachedAt; additive — depends on T024, T044)
- [ ] T048 [P] [US4] RTK Query leaderboard endpoint + LeaderboardWidget in `serverless-v2/services/rewards-frontend/src/features/leaderboard/LeaderboardWidget.tsx` (top-10 + own rank); wire into Dashboard

**Checkpoint**: Leaderboard accurate and ranked; own rank visible outside top 100.

---

## Phase 7: User Story 6 - Administer Player Rewards (Priority: P2)

**Goal**: Admin profile view, manual points adjustment (with reason → ledger + tier re-eval),
tier override with expiry, enriched admin leaderboard, and the manual monthly-reset trigger.

**Independent Test**: Retrieve a player profile; apply an adjustment with reason → ledger entry
+ totals/tier update; override tier; trigger reset.

### Tests for User Story 6 ⚠️

- [ ] T049 [P] [US6] Integration test in `serverless-v2/services/rewards-api/test/admin.e2e-spec.ts` (adjust → adjustment ledger + tier re-eval + monthly floor ≥ 0; override reflects until expiry; reset downgrades)

### Implementation for User Story 6

- [ ] T050 [P] [US6] Adjust + override DTOs in `serverless-v2/services/rewards-api/src/modules/admin/dto/` (`adjust-points.dto.ts` non-zero points + required reason; `tier-override.dto.ts` tier + expiresAt)
- [ ] T051 [US6] Admin service in `serverless-v2/services/rewards-api/src/modules/admin/admin.service.ts` (profile read; adjust via ledger + counter + tier eval; override persist; enriched leaderboard; invoke monthly reset) — depends on T024, T029, T031, T045
- [ ] T052 [US6] Admin controller in `serverless-v2/services/rewards-api/src/modules/admin/admin.controller.ts` + `admin.module.ts` (`GET /admin/players/:id/rewards`, `POST /admin/points/adjust`, `POST /admin/tier/override`, `GET /admin/leaderboard`, `POST /admin/maintenance/monthly-reset`; admin guard)
- [ ] T053 [US6] Apply tier override in summary/award reads (`effectiveTier` honors unexpired override) in `dashboard.service.ts` and `points.service.ts`

**Checkpoint**: Operators can inspect, adjust, override, and run monthly reset.

---

## Phase 8: User Story 5 - Receive Reward Notifications (Priority: P3)

**Goal**: Players list notifications (filter unread), see an unread count, and dismiss
(idempotent). Creation already wired in P1/P2.

**Independent Test**: Trigger tier/milestone events → notifications retrievable; unread count
matches non-dismissed; dismiss decrements and is idempotent.

### Tests for User Story 5 ⚠️

- [ ] T054 [P] [US5] Unit/integration test in `serverless-v2/services/rewards-api/test/notifications.e2e-spec.ts` (unread filter; unread count = non-dismissed; dismiss idempotent, count never negative)
- [ ] T055 [P] [US5] Frontend test for NotificationBell in `serverless-v2/services/rewards-frontend/src/features/notifications/NotificationBell.test.tsx`

### Implementation for User Story 5

- [ ] T056 [US5] Extend notifications service/repo with `list(unread?)`, `unreadCount()`, `dismiss(id)` (idempotent) in `serverless-v2/services/rewards-api/src/modules/notifications/notifications.service.ts`
- [ ] T057 [US5] Notifications controller `GET /api/v1/player/notifications`, `/unread-count`, `PATCH /:id/dismiss` in `serverless-v2/services/rewards-api/src/modules/notifications/notifications.controller.ts` (auth + player-scope)
- [ ] T058 [P] [US5] RTK Query notification endpoints + NotificationBell (unread badge, list, dismiss) in `serverless-v2/services/rewards-frontend/src/features/notifications/NotificationBell.tsx`; wire into Dashboard

**Checkpoint**: All six user stories independently functional.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T059 [P] Extend `scripts/seed-rewards.js` to seed ledger entries, leaderboard rows, and sample notifications (not just player records)
- [ ] T060 [P] Document API contracts as servable reference (OpenAPI via `@nestjs/swagger` or update `specs/001-rewards-program/contracts/`) and link from `serverless-v2/services/rewards-api/README.md`
- [ ] T061 [P] Frontend Login/identity wiring in `serverless-v2/services/rewards-frontend/src/pages/Login.tsx` (set `X-Player-Id` for RTK Query)
- [ ] T062 Performance pass: confirm no DynamoDB `Scan` on hot reads; player counter reads are O(1) (constitution IV)
- [ ] T063 [P] Run ESLint/Prettier + `npm test` (backend) and frontend tests to green; ensure coverage of points/tier logic does not decrease
- [ ] T064 Run `specs/001-rewards-program/quickstart.md` validation end-to-end against the acceptance table

---

## Phase 10: Remediation Tasks (added post `/speckit-analyze`)

**Purpose**: Close correctness/coverage gaps found in analysis. Each is annotated with the
phase it should be executed within (not at the end) so story independence is preserved.

- [ ] T065 [US2] **Lazy month-rollover** (do during Phase 4): on every award and player read, if the player's stored `monthKey` precedes the current UTC month, roll over first — zero `monthlyPoints`, apply FR-009 floor, set new `monthKey` — before applying the operation. Implement once in `serverless-v2/services/rewards-api/src/modules/tiers/tiers.service.ts` (`ensureCurrentMonth(player)`) and call it from `points.service.ts` and `dashboard.service.ts`. Add a unit test that a stale-month player is rolled over correctly. (fixes U1 / FR-008)
- [ ] T066 [US6] **Leaderboard upsert on admin changes** (do during Phase 7): after `POST /admin/points/adjust` and `POST /admin/tier/override` mutate points/tier, upsert the player's `rewards-leaderboard` row so rankings don't go stale, in `serverless-v2/services/rewards-api/src/modules/admin/admin.service.ts` (reuse `leaderboard.repository`). (fixes F2)
- [ ] T067 [P] **Admin auth header** (do during Phase 2, before T052): implement `X-Admin-Token` check against `ADMIN_API_TOKEN` env var in `serverless-v2/services/rewards-api/src/common/auth/admin.guard.ts` (403 on missing/mismatch); add `ADMIN_API_TOKEN=local-admin` to `.env.example` and the `rewards-api` service env in `docker-compose.yml`. (fixes U2)
- [ ] T068 [US3] **Tier-timeline source** (do during Phase 5, refines T034): build the 6-month timeline from the player's `rewards-leaderboard` rows; emit `tier: null, monthlyPoints: 0` for months with no row so 6 contiguous entries always return, in `serverless-v2/services/rewards-api/src/modules/dashboard/dashboard.service.ts`. (fixes U3)
- [ ] T069 [P] **Frontend widget tests** (do during Phases 5–6): add React Testing Library tests for `TierTimeline.test.tsx` and `LeaderboardWidget.test.tsx` under `serverless-v2/services/rewards-frontend/src/features/`. (fixes E1, Constitution II)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: depends on Setup — BLOCKS all user stories
- **User Stories (Phases 3–8)**: depend on Foundational
  - US1 (P1) → US2 (P1) have a real ordering: US2 hooks into the US1 award path (T030, T047)
  - US3, US4, US6 (P2) depend on US1 data existing; US4/US6 touch the award path additively
  - US5 (P3) depends on notification creation wired in US1/US2 (T015, T030, T031)
- **Polish (Phase 9)**: after desired stories complete

### Critical path

Setup → Foundational → US1 (award + ledger) → US2 (tiers) → US3/US4/US6 (reads + admin) → US5 (notif API)

### Within Each User Story

- Tests written first and FAIL before implementation
- Repositories → services → controllers/modules → frontend wiring
- Money/state paths (points, tiers, adjustments) get deterministic unit tests

### Parallel Opportunities

- Setup: T002, T003, T004 in parallel
- Foundational: T006–T014, T017, T018 mostly parallel (different files); T015/T016 after T006–T009
- US1: T019/T020 (tests) parallel; T021/T022 (repos) parallel before T024
- US3: backend (T034–T036) and frontend (T037–T040) parallel after contracts fixed
- Frontend feature components across stories (T038, T039, T040, T048, T058) are independent files

---

## Parallel Example: User Story 1

```bash
# Tests first (parallel):
Task: "Unit tests for points calc in src/modules/points/points.service.spec.ts"
Task: "Integration test for award flow in test/points-award.e2e-spec.ts"

# Repositories (parallel) before the service:
Task: "Players repository in src/modules/points/players.repository.ts"
Task: "Transactions repository in src/modules/points/transactions.repository.ts"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 — both P1)

1. Phase 1: Setup
2. Phase 2: Foundational (CRITICAL)
3. Phase 3: US1 — points earning + immutable ledger
4. Phase 4: US2 — tier progression + reset
5. **STOP and VALIDATE**: award at each stakes/tier, threshold upgrades, reset floor
6. Demo the points engine (the core the challenge grades pass/fail on)

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. US1 + US2 → **MVP** (points engine + tiers): validate → demo
3. US3 → personal dashboard: validate → demo
4. US4 → leaderboard: validate → demo
5. US6 → admin ops: validate → demo
6. US5 → notification surface: validate → demo

### Notes

- [P] = different files, no incomplete dependencies
- US2/US4/US6 make **additive** edits to the US1 award path (T030, T047, T053) — keep these
  changes isolated so US1 remains independently testable
- Commit after each task or logical group; verify tests fail before implementing
- Money/game-state correctness (points, tiers, adjustments) is non-negotiable per constitution
