# UI Component Contracts — Rewards & Streaks Redesign (Neon)

Contracts for the redesigned/new components. Each lists its props, the data source it reads,
required states (loading/empty/error), and the observable behavior that tests assert. Visual
spec (tokens, sizes, colors) is the handoff `README.md` "Design Tokens" + per-component
sections; this file fixes *behavior and interface*.

---

## Shell

### `AppShell`
- **Props**: `{ active: 'rewards' | 'streaks'; children }`.
- **Renders**: gradient page background, centered container (max-width 1240px, padding per
  tokens), the shared `AppBar`, and a staggered entrance wrapper (motion gated by `ready`).
- **Behavior**: final layout renders identically with motion disabled.

### `AppBar`
- **Props**: `{ active; unreadCount; onNavigate(view); primaryAction: ReactNode }`.
- **Renders**: brand mark + title (title = "Rewards Dashboard" | "Streaks"), segmented
  Rewards/Streaks control, `NotificationBell`, and the contextual primary action slot.
- **Behavior**: selecting the inactive segment calls `onNavigate` (route change). Title and
  primary action reflect `active`. Asserts: segment click navigates; correct title/action per
  `active`.

---

## Rewards panels

### `TierHero`
- **Props**: `{ summary: DashboardSummary['summary']; rank: number | null }`.
- **Renders**: tier badge + name + multiplier pill, count-up monthly-points headline, next-tier
  row + progress bar, three stat tiles (Global Rank, This Month, Multiplier).
- **States**: parent supplies data; top-tier → next-tier row hidden/"Max"; `rank === null` →
  rank tile em-dash.
- **Asserts**: headline equals `monthlyPoints` after count-up (instant under reduced-motion);
  progress bar width reflects `progressPct`; stat tiles show real values.

### `Leaderboard`
- **Props**: `{ top: RankEntry[]; ownRank: OwnRank | null }`.
- **Renders**: ranked rows; medal chip for ranks 1–3, numeral otherwise; pinned highlighted
  "You" row from `ownRank`.
- **States**: empty `top` → empty state; `ownRank === null` → no pinned row.
- **Asserts**: medal styling only on top 3; pinned row shows `ownRank.rank`/points; row count
  matches input. (Migrates existing `LeaderboardWidget.test`.)

### `TierLadder`
- **Props**: `{ tierValue: number; monthlyPoints: number }` (ladder config imported, not
  passed).
- **Renders**: one rung per tier (4) with name/threshold/multiplier; completed/current/locked
  styling; current rung marked "YOU"; track fill = `trackFillPct(monthlyPoints)`.
- **States**: always renders 4 rungs from config; no async data.
- **Asserts**: exactly the rung matching `tierValue` is "current"; lower = completed, higher =
  locked; renders Bronze/Silver/Gold/Platinum (no Diamond). (Replaces `TierTimeline.test`.)

### `PointsHistory`
- **Props**: none (owns its query + pager state).
- **Renders**: table (Date, Type tag, Stakes, Base, Mult, Earned + reason), pager (rows-per-page
  select, "x–y of total", prev/next).
- **States**: loading skeleton/spinner; `total === 0` → empty ledger; error → ErrorState.
- **Asserts**: page-size change resets to page 0 and refetches with new `limit`; next/prev
  update `offset` and the range label; prev disabled on page 0, next disabled on last page.

---

## Streaks panels

### `StreakHeroes`
- **Props**: `{ state: StreakState }`.
- **Renders**: two cells (login / play), each with color-coded big number + personal best.
- **Asserts**: shows `loginStreak`/`bestLoginStreak` and `playStreak`/`bestPlayStreak`.
  (Migrates `StreakSummary.test`.)

### `NextMilestones`
- **Props**: `{ state: StreakState }`.
- **Renders**: login + play milestone rows with target/reward/remaining and a progress bar
  (flame / indigo).
- **States**: `nextLoginMilestone`/`nextPlayMilestone === null` → that row shows maxed/empty.
- **Asserts**: progress reflects `(target - daysRemaining)/target`; remaining-days label
  matches `daysRemaining`.

### `ActivityHeatmap`
- **Props**: none (owns `getStreakCalendar`).
- **Renders**: month label + active-days pill, weekday header, day grid with level colors,
  today ring, legend.
- **States**: loading; empty month → all cells level 0; error → ErrorState.
- **Asserts**: each day cell's level matches its `activity`; today has the accent ring; leading
  blanks before first weekday. (Migrates `CalendarHeatMap.test`.)

### `StreakFreezes`
- **Props**: none (owns `getFreezes`).
- **Renders**: available + used token chips; note copy from counts.
- **Asserts**: renders `available + used` chips, `available` styled active; copy shows both
  counts.

### `StreakRewards`
- **Props**: none (owns `getStreakRewards`).
- **Renders**: table (Date, Type, Milestone, Points).
- **States**: empty → empty state.
- **Asserts**: row count matches data; Login/Play tag keyed off `type`.

---

## Reusable primitives

### `NotificationBell`
- **Props**: `{ unreadCount: number }`.
- **Renders**: 44×44 icon button + red count badge; popover listing notifications; full-viewport
  transparent scrim.
- **Behavior**: click toggles popover; outside/scrim click closes; dismiss updates count.
- **Asserts**: badge shows `unreadCount`; popover toggles; scrim click closes. (Migrates
  `NotificationBell.test`.)

### `CountUp`
- **Props**: `{ value: number; durationMs?: number; format?(n): string }`.
- **Behavior**: animates 0→value via rAF (cubic ease-out) when motion enabled and tab visible;
  otherwise renders `value` immediately.
- **Asserts**: under reduced-motion (jsdom default) renders final `value` synchronously.

### `ProgressBar`
- **Props**: `{ pct: number; gradient?: 'accent' | 'flame' | 'indigo' | 'felt' }`.
- **Behavior**: width = `clamp(0,100,pct)`; grows from 0 only when motion enabled.
- **Asserts**: final width reflects `pct` with motion off.

### `Toast`
- **Props**: `{ toast: { id; title; sub } | null; onClose }`.
- **Behavior**: bottom-left MUI Snackbar, ~3.8s auto-dismiss; Neon styling.

### `confetti.fire()`
- **Behavior**: dependency-free canvas burst; **no-op** under `prefers-reduced-motion: reduce`.

### Shared states (`components/states/`)
- `LoadingState`, `EmptyState({ message })`, `ErrorState({ message, onRetry? })` — human-readable
  copy, no leaked internals; reused across panels (constitution III, FR-020).
