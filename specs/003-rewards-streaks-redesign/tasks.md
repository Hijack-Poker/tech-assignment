---
description: "Task list for Rewards & Streaks Front-End Redesign (Neon)"
---

# Tasks: Rewards & Streaks Front-End Redesign (Neon)

**Input**: Design documents from `specs/003-rewards-streaks-redesign/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included — Constitution Principle II (Testing Standards, NON-NEGOTIABLE) requires a
test for every new/changed component, and the UI component contracts define test assertions.

**Organization**: Tasks grouped by user story. Frontend-only change; no `rewards-api` changes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1, US2, US3 (Setup/Foundational/Polish carry no story label)

## Path Conventions

All paths are under the existing frontend service:
`serverless-v2/services/rewards-frontend/` (abbreviated **`FE/`** below). The Redux store and
`FE/src/api/` data layer are reused unchanged except for the dead-code removal in Polish.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project chrome and folders for the redesign

- [X] T001 [P] Replace the Inter Google-Fonts `<link>` with **Space Grotesk** + **Plus Jakarta Sans** and update `<title>` in `FE/index.html`
- [X] T002 [P] Ensure ESLint + Prettier are configured and add `lint`/`format` scripts to `FE/package.json` (format/lint quality gate per Constitution I)
- [X] T003 Create the new source folders `FE/src/theme/`, `FE/src/shell/`, `FE/src/components/`, `FE/src/components/states/`, `FE/src/config/`, `FE/src/features/tier/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Token system, theme, motion primitives, and shared shell chrome that BOTH P1
stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 [P] Create design tokens (accent/felt/flame/frost/crimson, surfaces, lines, text, radii, shadows, spacing, gradients) in `FE/src/theme/neonTokens.ts` from the handoff "Design Tokens — Neon" section
- [X] T005 Build the MUI theme (dark palette, Space Grotesk/Plus Jakarta typography with tabular-nums, card/shadow/radius + component `styleOverrides`) in `FE/src/theme/theme.ts` from tokens, and delete the old `FE/src/theme.ts` (depends on T004)
- [X] T006 [P] Create global base styles, keyframes (entrance fade-up, progress grow), the gradient page background, the `prefers-reduced-motion` gate, and a `useReady()` hook (adds `ready` only when motion allowed) in `FE/src/theme/globalStyles.ts`
- [X] T007 Wire `ThemeProvider` + `GlobalStyles` (and remove the old theme import) in `FE/src/main.tsx` (depends on T005, T006)
- [X] T008 [P] Create the client tier-ladder config (4 tiers Bronze/Silver/Gold/Platinum mirroring `rewards-api/src/config/rewards.config.ts`, plus `rungState()`, `maxThreshold`, `trackFillPct()`, tier colors) in `FE/src/config/tierLadder.ts`
- [X] T009 [P] Create shared `LoadingState`, `EmptyState`, and `ErrorState` (human-readable copy, optional retry, no leaked internals) in `FE/src/components/states/`
- [X] T010 [P] Create the `CountUp` component (rAF cubic ease-out; renders final value immediately when reduced-motion or `document.hidden`) in `FE/src/components/CountUp.tsx`
- [X] T011 [P] Create the `ProgressBar` component (gradient variants accent/flame/indigo/felt; grows from 0 only when motion enabled) in `FE/src/components/ProgressBar.tsx`
- [X] T012 [P] Create the `Toast` component (MUI `Snackbar`, bottom-left, ~3.8s auto-dismiss, Neon styling) in `FE/src/components/Toast.tsx`
- [X] T013 [P] Create the dependency-free canvas `confetti.fire()` util (no-op under reduced-motion) in `FE/src/components/confetti.ts`
- [X] T014 [P] Unit test `CountUp` (final value rendered synchronously under reduced-motion default) in `FE/src/components/CountUp.test.tsx`
- [X] T015 [P] Unit test `ProgressBar` (final width reflects `pct` with motion off; clamps 0–100) in `FE/src/components/ProgressBar.test.tsx`
- [X] T016 Create the shared `AppShell` (gradient bg, centered 1240px container, staggered entrance via `useReady`) in `FE/src/shell/AppShell.tsx` (depends on T006, T009)
- [X] T017 Create the presentational `AppBar` (spade brand mark SVG + title, segmented Rewards/Streaks control rendering, notification-bell slot, primary-action slot) in `FE/src/shell/AppBar.tsx` (depends on T004)
- [X] T018 Redesign `NotificationBell` (44×44 button, crimson count badge, 320px popover with tinted item chips, full-viewport scrim, dismiss) in `FE/src/features/notifications/NotificationBell.tsx` (depends on T004)
- [X] T019 [P] Migrate/rewrite the notification test (badge count, popover toggle, scrim/outside-click close, dismiss lowers count) in `FE/src/features/notifications/NotificationBell.test.tsx`

**Checkpoint**: Theme, tokens, motion primitives, shared shell, and notifications ready — user stories can begin.

---

## Phase 3: User Story 1 - See my rewards standing in the new design (Priority: P1) 🎯 MVP

**Goal**: The Rewards Dashboard renders the player's tier hero, leaderboard, tier ladder, and paginated points history in the Neon design with real data.

**Independent Test**: Load `/` as a player with data; confirm tier hero, leaderboard (with pinned "You"), the 4-rung tier ladder, and paginated points history render real values matching the design.

### Implementation for User Story 1

- [X] T020 [P] [US1] Create `TierHero` (tier badge + multiplier pill, `CountUp` monthly-points headline, next-tier row + `ProgressBar`, three stat tiles) in `FE/src/features/tier/TierHero.tsx` and delete `FE/src/features/summary/SummaryCard.tsx` (depends on T010, T011)
- [X] T021 [P] [US1] Create `Leaderboard` (ranked rows, medal chips for ranks 1–3, plain numerals beyond, pinned highlighted "You" row from `ownRank`, empty state) in `FE/src/features/leaderboard/Leaderboard.tsx` and delete `FE/src/features/leaderboard/LeaderboardWidget.tsx` (depends on T009)
- [X] T022 [P] [US1] Create `TierLadder` (4 rungs from `tierLadder.ts`, completed/current/locked styling, current rung "YOU", track fill = `trackFillPct(monthlyPoints)`) in `FE/src/features/tier/TierLadder.tsx` and delete `FE/src/features/timeline/TierTimeline.tsx` (depends on T008, T011)
- [X] T023 [P] [US1] Create `PointsHistory` (table Date/Type-tag/Stakes/Base/Mult/Earned + reason; pager with `rowsPerPage` 10/25/50, `page`/`offset`, "x–y of total", prev/next clamp+disable; type-tag color map; loading/empty/error) in `FE/src/features/history/PointsHistory.tsx` and delete `FE/src/features/history/HistoryTable.tsx` (depends on T009)
- [X] T024 [US1] Rebuild the Dashboard page to compose `AppShell` + `AppBar` (Rewards active, Log out action, bell badge from dashboard summary) + `TierHero` + `Leaderboard` + `TierLadder` + `PointsHistory`, with loading/empty/error and unchanged auth/redirect + logout-resets-cache behavior, in `FE/src/pages/Dashboard.tsx` (depends on T016, T017, T018, T020, T021, T022, T023)

### Tests for User Story 1

- [X] T025 [P] [US1] Test `TierHero` (headline equals `monthlyPoints`, progress width reflects `progressPct`, stat tiles show real values, `rank===null` → em-dash) in `FE/src/features/tier/TierHero.test.tsx`
- [X] T026 [P] [US1] Test `Leaderboard` (medals only on top 3, pinned "You" rank/points, row count, empty state; migrate old `LeaderboardWidget.test`) in `FE/src/features/leaderboard/Leaderboard.test.tsx`
- [X] T027 [P] [US1] Test `TierLadder` (renders Bronze/Silver/Gold/Platinum and **no Diamond**, exactly one current rung per `tierValue`, lower=completed/higher=locked; replaces `TierTimeline.test`) in `FE/src/features/tier/TierLadder.test.tsx`
- [X] T028 [P] [US1] Test `PointsHistory` (rows-per-page change resets to page 0 and refetches with new limit; next/prev update offset + range label; prev disabled at page 0, next disabled at last page) in `FE/src/features/history/PointsHistory.test.tsx`

**Checkpoint**: Rewards Dashboard fully functional and testable independently — MVP deliverable.

---

## Phase 4: User Story 2 - Track and extend my daily streak in the new design (Priority: P1)

**Goal**: The Streaks screen renders streak heroes, milestones, activity heatmap, freezes, and rewards in the Neon design, and the daily check-in works with toast + confetti.

**Independent Test**: Load `/streaks` with data; confirm all panels render; perform a check-in and confirm the login streak increments, today marks active, and success feedback appears; a second same-day check-in does not double-count.

### Implementation for User Story 2

- [X] T029 [P] [US2] Create `StreakHeroes` (2-cell split, color-coded 52px login/play numbers, personal bests) in `FE/src/features/streaks/StreakHeroes.tsx` and delete `FE/src/features/streaks/StreakSummary.tsx`
- [X] T030 [P] [US2] Create `NextMilestones` (login + play rows: target/reward/remaining + `ProgressBar` flame/indigo; null-milestone maxed state) in `FE/src/features/streaks/NextMilestones.tsx` and delete `FE/src/features/streaks/MilestoneProgress.tsx` (depends on T011)
- [X] T031 [P] [US2] Create `ActivityHeatmap` (month label + active-days pill, weekday header, day grid with the 5 level colors mapped from `StreakActivity`, today accent ring, leading blanks, legend; loading/empty/error) in `FE/src/features/streaks/ActivityHeatmap.tsx` and delete `FE/src/features/streaks/CalendarHeatMap.tsx` (depends on T009)
- [X] T032 [P] [US2] Create `StreakFreezes` (available + used token chips, note copy from counts) in `FE/src/features/streaks/StreakFreezes.tsx` and delete `FE/src/features/streaks/FreezePanel.tsx` (depends on T009)
- [X] T033 [P] [US2] Create `StreakRewards` (table Date/Type/Milestone/Points, Login/Play tag from `type`, empty state) in `FE/src/features/streaks/StreakRewards.tsx` and delete `FE/src/features/streaks/StreakRewardLog.tsx` (depends on T009)
- [X] T034 [US2] Rebuild the Streaks page to compose `AppShell` + `AppBar` (Streaks active) + the five panels, and implement the daily check-in handler (`checkIn` mutation → on `changed`: `Toast` success + `confetti.fire()` + mark today active + `checkedIn` guard; else "already checked in" toast, no double count), in `FE/src/pages/Streaks.tsx` (depends on T012, T013, T016, T017, T029, T030, T031, T032, T033)

### Tests for User Story 2

- [X] T035 [P] [US2] Test `StreakHeroes` (login/play counters + bests; migrate `StreakSummary.test`) in `FE/src/features/streaks/StreakHeroes.test.tsx`
- [X] T036 [P] [US2] Test `NextMilestones` (progress = `(target-daysRemaining)/target`, remaining-days label, null milestone state) in `FE/src/features/streaks/NextMilestones.test.tsx`
- [X] T037 [P] [US2] Test `ActivityHeatmap` (each cell level matches its `activity`, today ring, leading blanks; migrate `CalendarHeatMap.test`) in `FE/src/features/streaks/ActivityHeatmap.test.tsx`
- [X] T038 [US2] Test check-in flow (first click increments login streak + shows success toast + marks today; second same-day click shows "already checked in" and does not double-count) in `FE/src/pages/Streaks.test.tsx`

**Checkpoint**: Streaks screen + check-in fully functional and testable independently. US1 + US2 both work.

---

## Phase 5: User Story 3 - Move between Rewards and Streaks and act from the app bar (Priority: P2)

**Goal**: The shared app bar switches screens, swaps the contextual primary action, and exposes notifications across both screens.

**Independent Test**: With both screens built, click the segmented control to switch screens (title + action update), open/close the notification popover, and confirm the primary action is "Log out" on Rewards and "Daily check-in" on Streaks.

### Implementation for User Story 3

- [X] T039 [US3] Wire the segmented control to route between `/` and `/streaks`, reflecting the active route and updating the app-bar title, in `FE/src/shell/AppBar.tsx` (depends on T017, T024, T034)
- [X] T040 [US3] Wire the contextual primary-action slot: "Log out" on Rewards, "Daily check-in" (triggers US2 check-in) on Streaks, passed from each page in `FE/src/pages/Dashboard.tsx` and `FE/src/pages/Streaks.tsx` (depends on T024, T034)
- [X] T041 [US3] Ensure the notification popover operates within the shell on both screens (badge fed from dashboard summary; dismiss updates the count via cache invalidation) in `FE/src/pages/Dashboard.tsx` and `FE/src/pages/Streaks.tsx` (depends on T018, T024, T034)
- [X] T042 [P] [US3] Integration test for the app bar (segment click navigates to the other route, title + primary action correct per active screen, bell badge shows unread count) in `FE/src/shell/AppBar.test.tsx`

**Checkpoint**: All three user stories independently functional; the two screens behave as one product.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Dead-code removal, remaining screens, responsive/a11y QA, and gate runs

- [X] T043 [P] Remove dead code: delete the `getTimeline` endpoint + `useGetTimelineQuery` from `FE/src/api/rewardsApi.ts` and `TimelineEntry` from `FE/src/api/types.ts`; delete `FE/src/features/tierMeta.ts` (folded into `config/tierLadder.ts`); remove the now-empty `FE/src/features/summary/`, `FE/src/features/timeline/` folders and any orphaned imports
- [X] T044 [P] Restyle the Login page to the Neon tokens (surface card, accent button) in `FE/src/pages/Login.tsx`
- [X] T045 [P] Responsive pass on both pages: collapse multi-column rows to one column below ~900px, scale the bignum 80→64px, enable horizontal table scroll on overflow (verify in `FE/src/pages/Dashboard.tsx` and `FE/src/pages/Streaks.tsx`)
- [X] T046 [P] Reduced-motion/visibility verification across both screens: entrance/count-up/progress/confetti are skipped under `prefers-reduced-motion` or `document.hidden` and the final static state renders correctly
- [X] T047 Run quality gates in `FE/`: `npm run lint`, `npm run build` (tsc strict + vite), and `npm test` (Vitest) all green; fix any failures
- [ ] T048 Run `specs/003-rewards-streaks-redesign/quickstart.md` manual validation against a live `rewards-api` under the `rewards` Docker profile

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Stories (Phases 3–5)**: All depend on Foundational completion.
  - US1 (P1) and US2 (P1) are independent of each other and can run in parallel.
  - US3 (P2) depends on US1 and US2 pages existing (it wires cross-screen behavior).
- **Polish (Phase 6)**: Depends on the desired user stories being complete.

### User Story Dependencies

- **US1 (P1)**: Starts after Foundational. No dependency on US2/US3.
- **US2 (P1)**: Starts after Foundational. No dependency on US1/US3.
- **US3 (P2)**: Starts after US1 + US2 (needs both pages to wire navigation and the contextual action).

### Within Each User Story

- Components (different files, `[P]`) can be built in parallel.
- The page-composition task (T024 / T034) depends on its panels.
- Tests can be written alongside or after each component; the suite must pass at the checkpoint.

### Parallel Opportunities

- Setup: T001, T002 in parallel.
- Foundational: T004, T006, T008, T009, T010, T011, T012, T013 in parallel; then T005→T007; T014/T015 in parallel; T016/T017/T018 (T019 in parallel).
- US1: T020, T021, T022, T023 in parallel → T024 → tests T025–T028 in parallel.
- US2: T029, T030, T031, T032, T033 in parallel → T034 → tests T035–T038 (T035–T037 parallel).
- With two developers, US1 and US2 can proceed simultaneously after Foundational.

---

## Parallel Example: User Story 1

```bash
# After Foundational, build all four Rewards panels in parallel:
Task: "Create TierHero in FE/src/features/tier/TierHero.tsx"
Task: "Create Leaderboard in FE/src/features/leaderboard/Leaderboard.tsx"
Task: "Create TierLadder in FE/src/features/tier/TierLadder.tsx"
Task: "Create PointsHistory in FE/src/features/history/PointsHistory.tsx"

# Then compose the page (T024), then run the tests in parallel:
Task: "Test TierHero in FE/src/features/tier/TierHero.test.tsx"
Task: "Test Leaderboard in FE/src/features/leaderboard/Leaderboard.test.tsx"
Task: "Test TierLadder in FE/src/features/tier/TierLadder.test.tsx"
Task: "Test PointsHistory in FE/src/features/history/PointsHistory.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational) — theme, tokens, motion primitives, shell.
2. Complete Phase 3 (US1) — the redesigned Rewards Dashboard.
3. **STOP and VALIDATE**: load `/`, verify the dashboard against the Neon design with real data.
4. Demo/deploy if ready — this is a coherent, shippable MVP.

### Incremental Delivery

1. Setup + Foundational → shared design system ready.
2. US1 → Rewards Dashboard redesigned → validate → demo (MVP).
3. US2 → Streaks redesigned + check-in → validate → demo.
4. US3 → unified app-bar navigation + notifications → validate → demo.
5. Polish → dead-code removal, Login restyle, responsive/a11y, gate runs.

### Parallel Team Strategy

After Foundational: Developer A takes US1, Developer B takes US2 (both P1, independent). US3 is
picked up once both pages exist. Polish is shared.

---

## Notes

- `[P]` = different files, no incomplete dependencies.
- Each "create new component" task also deletes the file it supersedes and migrates its test, satisfying FR-022 and the Constitution's no-dead-code rule.
- The `rewards-api` and the `FE/src/api/` data layer are unchanged except the T043 dead-code removal of the now-unused `getTimeline`/`TimelineEntry`.
- Tier ladder renders the real 4 tiers (Bronze/Silver/Gold/Platinum) — never the prototype's 5-tier "Diamond" fiction.
- No mock/`window.HP` data ships; all values come from RTK Query.
- Commit after each task or logical group; keep the Vitest suite green at every checkpoint.
