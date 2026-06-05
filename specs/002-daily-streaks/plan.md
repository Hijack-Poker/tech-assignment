# Implementation Plan: Daily Streaks

**Branch**: `001-rewards-program` (continued) | **Date**: 2026-06-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-daily-streaks/spec.md`

## Summary

Add Daily Streaks on top of the implemented Rewards Program: login and play streaks tracked on
UTC days, freeze protection, and milestone rewards. The defining requirement (FR-009) is that
streak milestone rewards **credit points into the existing rewards ledger** as `bonus`
transactions, increasing monthly/lifetime points and feeding tier progression.

Technical approach (per user decision): build streaks as **new NestJS modules inside the
existing `rewards-api`** so a milestone calls the already-tested points engine directly via a
new `PointsService.creditBonus()` method — no cross-service call, no duplicated points logic.
The streak dashboard is added as a **new route/tab in the existing `rewards-frontend`**. The
whole feature runs under the existing **`rewards` Docker profile** (which already provisions
the `streaks-*` tables). The skeleton's separate `streaks-api`/`streaks-frontend` and `streaks`
profile go unused.

## Technical Context

**Language/Version**: TypeScript 5.4 (strict) on Node.js 22 (shared with rewards-api/frontend)

**Primary Dependencies**: No new ones. Backend reuses NestJS 10, AWS SDK v3, class-validator,
`ulid`; frontend reuses React 18, RTK Query, MUI, react-router (all already installed).

**Storage**: DynamoDB Local, 4 pre-provisioned tables — `streaks-players`, `streaks-activity`
(PK playerId, SK date), `streaks-rewards` (PK playerId, SK rewardId), `streaks-freeze-history`
(PK playerId, SK date). Plus writes to the existing `rewards-transactions` / `rewards-players`
via `PointsService.creditBonus()`.

**Testing**: Jest + supertest (unit on streak/freeze/milestone logic; integration on
check-in → streak → reward → rewards-points-credit); Vitest + RTL for the streak UI.

**Target Platform**: Local Docker Compose `--profile rewards`; API on host port 5050,
frontend on 4000.

**Project Type**: Web application (extends the existing serverless backend + React frontend).

**Performance Goals**: Streak reads < 1s (SC-008); O(1) profile reads; calendar = single
month-partition query; no full-table Scans on hot paths (constitution IV).

**Constraints**: UTC day boundaries; idempotent check-in / hand events per day; freeze covers
one day; lazy reset/freeze evaluation on next activity; auth stubbed via `X-Player-Id`.

**Scale/Scope**: Evaluation scale; 6 user stories, 24 functional requirements; streak rewards
share the player identity and ledger with rewards.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Evaluated against Hijack Poker Constitution v1.0.0:

| Principle | Gate | Status |
|-----------|------|--------|
| I. Code Quality | TS strict; reuse points engine instead of copying; streak rules in one config module | ✅ PASS — integration via a single new `creditBonus()` seam; no duplicated points/tier logic (DRY) |
| II. Testing | Unit on streak/freeze/milestone math; integration on check-in→reward→points credit; regression tests | ✅ PASS — pure date/streak functions are deterministic; integration proves the rewards linkage |
| III. UX Consistency | Same response envelope + error filter; streak UI reuses the rewards design language and RTK Query patterns | ✅ PASS — streaks endpoints share the rewards envelope/guards; dashboard tab matches existing components |
| IV. Performance | Profile O(1); calendar = one PK query; no Scans on hot reads | ✅ PASS — only the (optional/admin) monthly freeze grant enumerates players, same documented exception as rewards reset |

**Data integrity (§Technology & Security Standards)**: streak rewards are server-authoritative,
idempotent per milestone-cycle and per day; reward + ledger writes are append-only; player
scoping enforced. No client trust on the hand-completed signal (trusted-caller assumption).

No unjustified violations. The integration intentionally couples streaks to the rewards points
module — which is the goal — through one explicit method rather than data duplication.

## Project Structure

### Documentation (this feature)

```text
specs/002-daily-streaks/
├── plan.md, spec.md, research.md, data-model.md, quickstart.md
├── contracts/   (streaks-player-api.md, streaks-internal-api.md, integration.md)
└── checklists/requirements.md
```

### Source Code (extends existing services)

```text
serverless-v2/services/rewards-api/src/
├── modules/
│   ├── points/                 # EXISTING — add PointsService.creditBonus()
│   ├── tiers/ leaderboard/ notifications/ dashboard/ admin/   # existing
│   └── streaks/                # NEW
│       ├── streaks.module.ts
│       ├── streaks.service.ts            # check-in, play-event, streak math, milestone detection
│       ├── streaks.controller.ts         # player endpoints (/api/v1/player/streaks*)
│       ├── streaks-internal.controller.ts# /internal/streaks/hand-completed
│       ├── freeze.service.ts             # grant/consume freeze logic
│       ├── streaks.repository.ts         # streaks-players + streaks-activity
│       ├── streak-rewards.repository.ts  # streaks-rewards
│       ├── freeze.repository.ts          # streaks-freeze-history
│       └── dto/ (check-in, hand-completed)
├── config/streaks.config.ts    # NEW — milestone schedule, reward table, freeze rules, table names
└── config/streaks.rules.ts     # NEW — pure: dayKey, diffDays, streak transition, milestone hits

serverless-v2/services/rewards-frontend/src/
├── api/rewardsApi.ts           # EXISTING — add streaks endpoints to the slice
├── features/streaks/           # NEW: StreakSummary, CalendarHeatMap, MilestoneProgress,
│                               #      FreezePanel, StreakRewardLog
└── pages/Streaks.tsx           # NEW route /streaks (tab from Dashboard)
```

**Structure Decision**: Extend the existing `rewards-api` and `rewards-frontend` rather than the
skeleton's standalone streaks services. This is the tightest integration with the rewards points
economy and keeps one service, one test suite, one design system — directly serving the user's
"integrate well into the rewards system" goal.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| New `PointsService.creditBonus()` seam in points module | FR-009 requires streak rewards to credit the rewards ledger + re-evaluate tier; one method reuses the tested award tail | A separate streaks-api writing the rewards tables directly (shared DB) duplicates counter/tier logic or needs a shared package; an HTTP call adds cross-service coupling — both rejected for DRY + simplicity |
| Streaks live in rewards-api (not the skeleton streaks-api) | Single service avoids cross-service calls and shares guards/envelope/identity | Standalone service is the challenge-canonical layout but conflicts with the integration goal; user chose integration |
| Monthly free-freeze grant computed lazily on next activity | Avoids a scheduler (out of scope); grant when `lastFreezeGrantMonth` ≠ current month | A scheduled Lambda is a documented Could-Have, not required at eval scale |
