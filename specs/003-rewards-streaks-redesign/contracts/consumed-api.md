# Consumed API Contract — Rewards & Streaks Redesign (Neon)

This redesign makes **no back-end changes**. It consumes the existing `rewards-api` endpoints
exactly as the current frontend does (see `src/api/rewardsApi.ts`). This file pins the contract
the UI depends on so the redesign is verified against it. All responses use the envelope
`{ data, meta? }` and identity is the `X-Player-Id` header. Base URL: `${VITE_API_URL}/api/v1`.

| Endpoint | Method | Query/Body | Returns (`data`) | Used by |
|---|---|---|---|---|
| `/dashboard/summary` | GET | — | `DashboardSummary` (tier, monthlyPoints, pointsToNextTier, progressPct, leaderboardTop[], ownRank, unreadNotifications) | TierHero, Leaderboard, TierLadder, AppBar badge |
| `/player/rewards/history` | GET | `limit`, `offset` | `HistoryRow[]` + `meta{limit,offset,total}` | PointsHistory |
| `/player/notifications` | GET | `unread` | `NotificationItem[]` + `meta{unreadCount,total}` | NotificationBell popover |
| `/player/notifications/{id}/dismiss` | PATCH | — | `{ unreadCount }` | NotificationBell dismiss |
| `/player/streaks` | GET | — | `StreakState` | StreakHeroes, NextMilestones |
| `/player/streaks/check-in` | POST | — | `StreakActionResult` | Daily check-in action |
| `/player/streaks/calendar` | GET | `month?` | `StreakCalendar` (`days[]` with `activity`) | ActivityHeatmap |
| `/player/streaks/rewards` | GET | — | `StreakReward[]` | StreakRewards |
| `/player/streaks/freezes` | GET | — | `FreezeInfo` | StreakFreezes |

## Removed from the client (dead-code cleanup)

- `GET /player/rewards/timeline` (`getTimeline` / `TimelineEntry`) — was consumed only by the
  retired `TierTimeline`. The **endpoint remains on the server** (no back-end change); the
  client hook and type are removed because the new `TierLadder` derives from the dashboard
  summary + static tier config, leaving no client consumer. (Constitution I: no dead code.)

## Parity notes (data the UI must respect)

- **Tiers are 4, not 5.** The server tier config is Bronze/Silver/Gold/Platinum
  (`rewards-api/src/config/rewards.config.ts`). The prototype's "Diamond" tier is not shipped.
  The client `config/tierLadder.ts` MUST stay in sync with the server config.
- **Activity levels** map 1:1 from `StreakActivity` (`none|login_only|played|freeze|broken`) to
  the heatmap's 5 levels — no transformation beyond the label/color lookup.
- **Pagination** is server-driven via `limit`/`offset` + `meta.total`; the client must not
  fabricate totals.
- **No mock data**: the prototype's `data.js` (`window.HP`) is reference-only and MUST NOT ship.

## Contract verification

- Behavior is verified with the existing Vitest suite (component tests fetch through RTK Query;
  `src/test/setup.ts` stubs fetch with the envelope shape).
- Manual verification against a live `rewards-api` is covered by `quickstart.md`.
