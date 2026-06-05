# Phase 0 Research: Rewards & Streaks Front-End Redesign (Neon)

All Technical Context items were resolvable from the existing codebase and the design handoff;
there are no open `NEEDS CLARIFICATION` items. The decisions below record the approach and the
alternatives weighed.

---

## D1 — Applying the Neon visual system inside MUI/Emotion

**Decision**: Define the Neon design tokens once in `theme/neonTokens.ts` (plain TS
constants), feed them into a single MUI theme (`theme/theme.ts`: dark palette, Space
Grotesk/Plus Jakarta typography, radii, shadows, and targeted component `styleOverrides`), and
build panels with MUI primitives styled via `sx`/`styled` that read from the theme. Global
base rules, keyframes, gradient page background, and the reduced-motion gate live in
`theme/globalStyles.ts` injected via MUI `GlobalStyles`.

**Rationale**: The codebase already uses MUI + Emotion + a `createTheme` dark theme. A single
token source satisfies the constitution's DRY / no-magic-values rules and lets every component
reference the same accent gradient, surfaces, and glows. Keeping tokens in TS (not raw CSS
custom properties) gives type-safety and autocomplete and avoids a parallel styling system.

**Alternatives considered**:
- *Copy the prototype's `styles.css`/`views.css` verbatim and drop MUI* — rejected: the
  handoff explicitly says recreate in the existing environment, not copy; abandoning MUI would
  fork the styling approach and create duplication against the rest of the app.
- *CSS custom properties (`:root { --accent }`) as the single source* — viable and close to
  the prototype, but loses TS type-safety and splits truth between CSS and the MUI theme. We
  expose a few CSS vars only where animation keyframes need them; the theme stays canonical.

---

## D2 — Tier ladder data parity (4 real tiers vs. 5 prototype tiers)

**Decision**: Render the **real** tier system from `rewards-api`: Bronze (0, 1.0×), Silver
(500, 1.25×), Gold (2000, 1.5×), Platinum (10000, 2.0×) — **four** tiers. The prototype's
fifth "Diamond" tier and its different thresholds (750/2000/4000/7500) are design fiction and
are **not** shipped. The thresholds/multipliers/names are kept in a single client config
`config/tierLadder.ts` that mirrors `serverless-v2/services/rewards-api/src/config/rewards.config.ts`,
with a comment pointing at that file as the source of truth.

**Rationale**: Spec FR-019/FR-021 require server-truth values and parity with existing
behavior. The API exposes the player's current tier/points/multiplier (via dashboard summary)
but **not** the full ladder thresholds, and the spec assumes no back-end changes. The existing
front end already mirrors tier metadata client-side (`features/tierMeta.ts`), so extending that
pattern to include thresholds/multipliers is consistent and avoids an API change. The ladder's
track fill uses `min(100, monthlyPoints / maxTierThreshold)` and per-rung state
(completed/current/locked) derived from the player's points and current tier value.

**Alternatives considered**:
- *Ship the prototype's 5-tier ladder as-is* — rejected: shows fictional tiers/thresholds,
  violating server-truth (FR-019) and misleading players.
- *Add a `GET /tiers` endpoint to expose the ladder* — cleanest long-term, but out of scope
  (no back-end changes this feature). Noted as a future follow-up; the client config is the
  pragmatic parity path now.

---

## D3 — Navigation: in-place tab swap vs. routes

**Decision**: Keep route-driven navigation (`/` = Rewards, `/streaks` = Streaks) and render the
segmented control to reflect the active route and navigate between them. The shared `AppShell`
+ `AppBar` give the "single product" feel while preserving deep-links and browser
back/forward.

**Rationale**: The handoff explicitly permits a route-driven implementation of the tab switch
("can be route-driven instead"). The current app is already routed; preserving routes keeps
deep-linking and avoids regressing existing behavior (spec assumption + FR-017). RTK Query's
shared cache means switching routes does not refetch already-loaded data, so the swap feels
instant like the prototype's in-place toggle.

**Alternatives considered**:
- *Single-page in-place `view` state with no routes* — matches the prototype literally but
  drops deep-linking and back-button support and would rewrite `App.tsx` routing for no user
  benefit.

---

## D4 — Motion system (entrance, count-up, progress, confetti) and reduced-motion

**Decision**: Adopt the prototype's "final state is the CSS base; motion is opt-in" pattern.
A `useReady()` hook adds a `ready` class on mount only when
`matchMedia('(prefers-reduced-motion: no-preference)')` matches; entrance fade-up/stagger and
progress-bar growth are CSS transitions gated by that class. A `CountUp` component animates via
`requestAnimationFrame` with a cubic ease-out, and **skips** to the final value when
`document.hidden` or reduced-motion is set. Confetti is a dependency-free canvas burst
(`components/confetti.ts`) that is a no-op under reduced-motion. Toasts use MUI `Snackbar`
styled to the Neon spec, bottom-left, ~3.8s auto-dismiss.

**Rationale**: Directly satisfies FR-004/SC-006 (correct static render with no animation) and
the constitution's 60 fps / transform-opacity-only performance rule. Keeping the final state as
the base also makes tests deterministic — under jsdom reduced-motion is the default, so values
and widths are final immediately.

**Alternatives considered**:
- *A motion library (Framer Motion)* — rejected: new dependency for effects the prototype
  already achieves with CSS transitions + a tiny rAF count-up; heavier bundle.
- *Animate from zero as the base state with JS setting final values* — rejected: breaks
  no-JS/print/SSR and risks showing zeros if JS fails (the exact pitfall the handoff warns
  against).

---

## D5 — Activity-level mapping (calendar heatmap)

**Decision**: Map the API's `StreakActivity` union directly to the design's five levels:
`none → 0`, `login_only → 1 (logged-in)`, `played → 2`, `freeze → 3 (freeze-used)`,
`broken → 4 (streak-broken)`, using the Neon level colors. "Today" is the calendar day
matching the current date and gets the accent ring; leading blanks before the first weekday are
empty cells.

**Rationale**: The real `getStreakCalendar` already returns exactly these five states per day
(see `api/types.ts`), so the design's heatmap is a 1:1 data fit — no new data needed.

**Alternatives considered**: none needed — the contract already matches.

---

## D6 — Points-history pagination

**Decision**: Reuse the existing `getHistory({ limit, offset })` query. The pager holds
`rowsPerPage` (10/25/50, default 10) and `page` (0-based); `offset = page * rowsPerPage`.
Changing rows-per-page resets to page 0. Prev/next clamp to `[0, ceil(total/rows) - 1]` and
disable at the bounds; the "x–y of total" label is computed from `meta.total`, `offset`, and
returned row count.

**Rationale**: The endpoint is already limit/offset paginated and returns `meta.total`
(FR-008/FR-009/SC-005). No new data or endpoint required.

**Alternatives considered**:
- *Client-side pagination over a full fetch* — rejected: defeats server pagination and scales
  poorly for the 60+ row ledger; the server already supports paging.

---

## D7 — Fonts and icons

**Decision**: Add **Space Grotesk** (display/numbers) and **Plus Jakarta Sans** (body/UI) via
the existing Google Fonts `<link>` in `index.html` (replacing the Inter link), and set them in
the MUI theme. Icons use `@mui/icons-material` (already a dependency) chosen to match the
Lucide-style set in the handoff (trophy, flame, snowflake, bell, logout, chevrons, bolt,
target, star, clock); the brand spade is a small inline SVG mark.

**Rationale**: Matches the handoff typography spec with no new dependency; MUI icons are
already present and Lucide-equivalent. The handoff itself says fonts/icons may be swapped for
bundled/library equivalents.

**Alternatives considered**:
- *Bundle font files locally* — better for offline determinism but heavier setup; the app
  already loads fonts via Google Fonts and the dev environment has network. Local bundling is a
  noted optional follow-up if strict offline font rendering is required.

---

## D8 — Component migration & dead-code removal

**Decision**: Each existing panel is redesigned in place under a clearer name and its test
migrated with it; the old file is removed. Mapping:

| Old | New | Notes |
|---|---|---|
| `summary/SummaryCard` | `tier/TierHero` | adds badge, count-up bignum, stat tiles |
| `leaderboard/LeaderboardWidget` | `leaderboard/Leaderboard` | medals + pinned "You" |
| `timeline/TierTimeline` | `tier/TierLadder` | **replaces**; ladder from client tier config |
| `history/HistoryTable` | `history/PointsHistory` | + pager controls |
| `notifications/NotificationBell` | (redesigned) | popover + full-screen scrim |
| `streaks/StreakSummary` | `streaks/StreakHeroes` | 2-cell split, color-coded |
| `streaks/MilestoneProgress` | `streaks/NextMilestones` | flame/indigo bars |
| `streaks/CalendarHeatMap` | `streaks/ActivityHeatmap` | level colors + legend |
| `streaks/FreezePanel` | `streaks/StreakFreezes` | token chips + copy |
| `streaks/StreakRewardLog` | `streaks/StreakRewards` | table |

The `getTimeline` RTK Query endpoint and `TimelineEntry` type become unused once
`TierTimeline` is gone; they are **removed** from `api/rewardsApi.ts`/`api/types.ts` to avoid
dead code (constitution I). `features/tierMeta.ts` is folded into `config/tierLadder.ts`.

**Rationale**: FR-022 requires removing superseded UI; the constitution forbids dead code and
encourages the Boy Scout Rule. Migrating tests alongside keeps the suite green (constitution
II).

**Alternatives considered**:
- *Keep old components/endpoints behind a flag* — rejected: leaves dead code and two design
  languages in the tree.
