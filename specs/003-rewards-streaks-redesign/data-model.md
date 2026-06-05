# Phase 1 Data Model: Rewards & Streaks Front-End Redesign (Neon)

This is a presentation-layer feature: there are **no persisted entities and no schema
changes**. The "model" here is (a) the client-side tier-ladder config that is new, and (b) the
view models the redesigned components consume — all derived from existing `api/types.ts`
responses, which are unchanged. Field names below reuse the existing API types verbatim where
applicable.

---

## New client config

### TierLadderRung (`config/tierLadder.ts`)

Mirrors `rewards-api/src/config/rewards.config.ts` (the source of truth). One static array.

| Field | Type | Value(s) |
|---|---|---|
| `value` | `number` | 1, 2, 3, 4 |
| `name` | `string` | Bronze, Silver, Gold, Platinum |
| `threshold` | `number` | 0, 500, 2000, 10000 (min monthly points) |
| `multiplier` | `number` | 1.0, 1.25, 1.5, 2.0 |
| `color` | `string` | tier accent hex (from `tierMeta`) |

Derived helpers:
- `maxThreshold = max(threshold)` → ladder track fill denominator.
- `rungState(rung, currentTierValue) → 'completed' | 'current' | 'locked'`
  (`< current` = completed, `=== current` = current, `> current` = locked).
- `trackFillPct(monthlyPoints) = min(100, monthlyPoints / maxThreshold * 100)`.

**Validation/invariants**: thresholds strictly increasing; exactly one rung matches the
player's `tier.value`; multipliers match the API config (kept in sync — comment links the file).

---

## View models (derived from existing API types — no new persistence)

### TierHeroVM ← `DashboardSummary.summary`

| Field | Source |
|---|---|
| tier name / value / multiplier | `summary.tier.{name,value,multiplier}` |
| monthly points (count-up headline) | `summary.monthlyPoints` |
| points to next tier | `summary.pointsToNextTier` |
| progress to next tier (%) | `summary.progressPct` |
| stat tiles: Global Rank | `ownRank.rank` (from `DashboardSummary.ownRank`) |
| stat tiles: This Month | `summary.monthlyPoints` |
| stat tiles: Multiplier | `summary.tier.multiplier` |

Empty/edge: `ownRank === null` → rank tile shows an em-dash / "unranked"; top tier → next-tier
row hidden or shows "Max tier".

### LeaderboardVM ← `DashboardSummary.leaderboardTop` + `ownRank`

| Field | Source |
|---|---|
| rows[] (rank, displayName, monthlyPoints) | `leaderboardTop[]` (`RankEntry`) |
| medal treatment | rank ∈ {1,2,3} |
| pinned "You" row | `ownRank` (`OwnRank`); rendered separately, highlighted |

Empty/edge: empty `leaderboardTop` → friendly empty state; `ownRank === null` → no pinned row.

### TierLadderVM ← `TierLadderRung[]` + `DashboardSummary.summary`

Combines the static ladder config with `summary.tier.value` and `summary.monthlyPoints` to
compute per-rung state and the track fill. No API call of its own (removes dependency on the
former `getTimeline`).

### PointsHistoryVM ← `getHistory({ limit, offset })`

| Field | Source |
|---|---|
| rows[] (date, type, tableStakes, basePoints, multiplier, earnedPoints, reason) | `HistoryRow[]` |
| type tag color | keyed off `type` (gameplay/bonus/tourney/streak → felt/gold/frost/flame) |
| total / range label | `meta.total`, `meta.offset`, returned row count |

Pager state (component-local): `rowsPerPage ∈ {10,25,50}` (default 10), `page` (0-based),
`offset = page * rowsPerPage`. Reset to page 0 on rows-per-page change; clamp page to bounds.

Empty/edge: `total === 0` → empty ledger state; pager disabled.

### StreakHeroesVM / NextMilestonesVM ← `StreakState`

| Field | Source |
|---|---|
| login streak / best | `loginStreak`, `bestLoginStreak` |
| play streak / best | `playStreak`, `bestPlayStreak` |
| freezes available | `freezesAvailable` |
| next login milestone (target/reward/remaining) | `nextLoginMilestone` (`MilestoneInfo`) |
| next play milestone (target/reward/remaining) | `nextPlayMilestone` (`MilestoneInfo`) |
| milestone progress % | `(target - daysRemaining) / target` |

Empty/edge: `nextLoginMilestone === null` (or play) → that milestone row shows a "maxed"/empty
state.

### ActivityHeatmapVM ← `getStreakCalendar(month?)`

| Field | Source |
|---|---|
| month label | `StreakCalendar.month` |
| day cells (date, level) | `days[]` (`CalendarDay`), `activity` → level 0–4 (see D5) |
| today marker | day whose `date` === current date |
| active-days count pill | count of days with `activity !== 'none'` |
| leading blanks | weekday of first day-of-month |

Level mapping: `none→0`, `login_only→1`, `played→2`, `freeze→3`, `broken→4`.

### StreakFreezesVM ← `getFreezes()`

| Field | Source |
|---|---|
| available tokens | `freezesAvailable` |
| used this month | `freezesUsedThisMonth` |
| total chips rendered | available + used |
| note copy | composed from the two counts |

### StreakRewardsVM ← `getStreakRewards()`

| Field | Source |
|---|---|
| rows[] (createdAt→date, type, milestone, points) | `StreakReward[]` |
| type tag (Login/Play) | `type` (`login_milestone`/`play_milestone`) |

Empty/edge: empty list → friendly empty state.

### NotificationsVM ← `getNotifications({ unread })` + dismiss

| Field | Source |
|---|---|
| unread badge count | `DashboardSummary.unreadNotifications` / `NotificationsMeta.unreadCount` |
| popover items (title, description, type icon) | `NotificationItem[]` |
| dismiss → updated count | `dismissNotification(id)` → `{ unreadCount }` |

### CheckInResult ← `checkIn()` mutation (`StreakActionResult`)

| Field | Source | UI effect |
|---|---|---|
| changed | `changed` | true → confetti + success toast + mark today active; false → "already checked in" toast |
| login streak | `loginStreak` | update hero (optimistic, reconciled to result) |
| rewards earned | `rewardsEarned[]` | summarized in the success toast |

---

## Component-local UI state (not persisted)

- `page`, `rowsPerPage` — points-history pager.
- `notifOpen` — notification popover open/closed (+ scrim).
- `toast` — `{ id, title, sub } | null` for the Snackbar.
- `checkedIn` — same-day guard derived from the last `checkIn` result for the session.
- `ready` — motion-enabled flag (from `useReady()`), gating entrance/progress animations.

These live in component/page state or are derived from RTK Query cache; none introduce new
global store slices beyond the existing `auth` slice and `rewardsApi`.
