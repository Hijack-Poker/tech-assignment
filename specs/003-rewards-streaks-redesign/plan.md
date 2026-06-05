# Implementation Plan: Rewards & Streaks Front-End Redesign (Neon)

**Branch**: `003-rewards-streaks-redesign` | **Date**: 2026-06-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-rewards-streaks-redesign/spec.md`

## Summary

Re-skin the existing Rewards Dashboard and Streaks screens to the high-fidelity **Neon**
design from `design_handoff_rewards_streaks_neon/`, rebuilt inside the existing
`rewards-frontend` app (React 18 + Vite + MUI/Emotion + Redux Toolkit/RTK Query). The data
layer and `rewards-api` endpoints are reused unchanged; only presentation, layout,
interaction, and the client-side tier-ladder config change. The redesign introduces a shared
app-bar shell with a segmented Rewards/Streaks control, a tier hero with count-up headline,
a medal-styled leaderboard with a pinned "You" row, a data-driven **Tier Ladder** (replacing
the old Tier Timeline), a paginated points-history table, redesigned streak heroes,
milestones, activity heatmap, freeze tokens, streak-rewards ledger, and a daily check-in with
toast + confetti. All motion is opt-in and gated behind `prefers-reduced-motion` and tab
visibility so the static final state always renders correctly.

## Technical Context

**Language/Version**: TypeScript 5.4 (strict), React 18.3

**Primary Dependencies**: Vite 5, MUI 5 (`@mui/material`, `@mui/icons-material`) with Emotion,
Redux Toolkit 2 + RTK Query, React Router 6. No new runtime dependencies required (confetti
is hand-rolled canvas; fonts via Google Fonts link as today).

**Storage**: N/A (client app). Consumes `rewards-api` over HTTP; auth identity via
`localStorage` `playerId` + `X-Player-Id` header (unchanged).

**Testing**: Vitest + Testing Library (jsdom), as configured in `vite.config.ts`.

**Target Platform**: Modern evergreen browsers, desktop-first responsive down to ~360px.
Frontend served on host port 4000 under the `rewards` Docker profile.

**Project Type**: Web application — frontend-only change within an existing service.

**Performance Goals**: 60 fps entrance/count-up/progress animations (transform/opacity only);
no layout thrash; reuse RTK Query cache across the two screens (no redundant refetch on tab
switch).

**Constraints**: No `rewards-api`/back-end changes. Final visual state must render with zero
JS/animation (reduced-motion, hidden tab, no-JS/print). No mock/placeholder player data in
the shipped build. Must run fully offline via Docker Compose (`rewards` profile).

**Scale/Scope**: 2 screens, ~12 components (most are redesigns of existing ones), 1 shared
app shell, a small set of reusable motion primitives. Single signed-in player at a time.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Evaluated against `.specify/memory/constitution.md` v1.1.0:

- **I. Code Quality (NON-NEGOTIABLE)** — PASS (by design):
  - ESLint + Prettier gate applies; components kept small and single-purpose.
  - Design tokens live in **one** source (`theme/neonTokens.ts` + MUI theme), not duplicated
    per component (DRY). No magic numbers on rules paths — tier thresholds/multipliers and
    milestone targets come from a single client tier-config module mirroring
    `rewards.config.ts`.
  - Superseded components and any now-unused data hooks (e.g. `getTimeline`/`TierTimeline`)
    are **removed**, not left as dead code (FR-022 + Boy Scout Rule).
  - Self-documenting names; comments explain *why* (e.g. the `ready`-gated motion pattern).

- **II. Testing Standards (NON-NEGOTIABLE)** — PASS:
  - Each new/changed component ships with a Vitest + Testing Library test; the existing suite
    stays green (tests updated alongside renamed components).
  - Deterministic interaction tests for the high-value flows: points-history pagination
    bounds, daily check-in (first vs. repeat same-day), tab switch, notification popover
    open/scrim-dismiss. Animations are disabled/instant under test (reduced-motion default).

- **III. User Experience Consistency** — PASS (a core goal of this feature):
  - One shared shell + token system across both screens; explicit loading, empty, and error
    states per panel; human-readable errors with no leaked internals; all values reflect
    server truth; check-in updates optimistically and reconciles to the mutation result.

- **IV. Performance Requirements** — PASS:
  - Animations use transform/opacity only and target 60 fps; count-ups skipped when hidden or
    reduced-motion; RTK Query cache shared across screens avoids refetch on tab switch.

- **Technology & Security Standards** — PASS: no secrets added; no new trust of client input;
  runs offline under the existing `rewards` Docker profile; stack boundaries respected
  (frontend-only).

- **Development Workflow & Quality Gates** — PASS: feature branch, reviewed PR, gates
  format/lint → unit → (no integration/API change) → review.

**Result: PASS. No violations — Complexity Tracking not required.**

## Project Structure

### Documentation (this feature)

```text
specs/003-rewards-streaks-redesign/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output (view models + client tier config)
├── quickstart.md        # Phase 1 output (run + verify)
├── contracts/           # Phase 1 output (UI component + consumed-API contracts)
│   ├── ui-components.md
│   └── consumed-api.md
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

All work is within the existing frontend service:

```text
serverless-v2/services/rewards-frontend/
├── index.html                       # add Space Grotesk + Plus Jakarta Sans fonts
└── src/
    ├── main.tsx                     # ThemeProvider with new Neon theme + global styles
    ├── App.tsx                      # routes (/ , /streaks, /login) — unchanged shape
    ├── theme/
    │   ├── neonTokens.ts            # NEW single source of design tokens (color/space/radii…)
    │   ├── theme.ts                 # MUI theme built from tokens (replaces src/theme.ts)
    │   └── globalStyles.ts          # NEW base/keyframes/reduced-motion + body.ready gating
    ├── config/
    │   └── tierLadder.ts            # NEW client tier config (mirrors rewards.config.ts: 4 tiers)
    ├── shell/
    │   ├── AppShell.tsx             # NEW shared page shell (bg, container, entrance stagger)
    │   └── AppBar.tsx               # NEW brand + segmented nav + bell + contextual action
    ├── components/                  # NEW reusable primitives
    │   ├── CountUp.tsx              # number count-up (reduced-motion/hidden aware)
    │   ├── ProgressBar.tsx          # token-driven gradient progress bar
    │   ├── Toast.tsx                # wraps MUI Snackbar to the Neon toast spec
    │   ├── confetti.ts              # hand-rolled canvas burst (no dependency)
    │   └── states/                  # Loading / Empty / ErrorState shared panels
    ├── features/
    │   ├── tier/TierHero.tsx        # was summary/SummaryCard
    │   ├── leaderboard/Leaderboard.tsx        # redesigned LeaderboardWidget
    │   ├── tier/TierLadder.tsx      # NEW — replaces timeline/TierTimeline
    │   ├── history/PointsHistory.tsx          # redesigned HistoryTable + pager
    │   ├── notifications/NotificationBell.tsx  # redesigned popover + scrim
    │   └── streaks/
    │       ├── StreakHeroes.tsx     # was StreakSummary
    │       ├── NextMilestones.tsx   # was MilestoneProgress
    │       ├── ActivityHeatmap.tsx  # was CalendarHeatMap
    │       ├── StreakFreezes.tsx    # was FreezePanel
    │       └── StreakRewards.tsx    # was StreakRewardLog
    ├── pages/
    │   ├── Dashboard.tsx            # composes AppShell + Rewards panels
    │   ├── Streaks.tsx              # composes AppShell + Streaks panels + check-in
    │   └── Login.tsx               # restyled to Neon (minimal)
    └── api/                          # UNCHANGED (rewardsApi.ts, types.ts)
```

**Structure Decision**: Web application, frontend-only. We keep the existing
`rewards-frontend` service, its routing (`/`, `/streaks`, `/login`), Redux store, and the
`api/` data layer untouched. Visual/structural changes are organized into a single token
source (`theme/`), a shared shell (`shell/`), reusable motion primitives (`components/`), and
redesigned feature panels (`features/`). Old component files are renamed/replaced and removed
to avoid dead code.

## Complexity Tracking

> No constitution violations — this section intentionally left empty.
