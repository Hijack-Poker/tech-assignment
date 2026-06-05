# Feature Specification: Rewards & Streaks Front-End Redesign (Neon)

**Feature Branch**: `003-rewards-streaks-redesign`

**Created**: 2026-06-04

**Status**: Draft

**Input**: User description: "I added a folder called \"design_handoff..\" This is the new front end and the instructions for it. replace our front end for rewards and streaks with this."

## Overview

The player-facing Rewards Dashboard and Streaks screens are being re-skinned to the
high-fidelity **Neon** design direction delivered in `design_handoff_rewards_streaks_neon/`.
This replaces the current visual presentation of both screens while preserving the data the
player already sees (tier, points, leaderboard, tier progression, points history, streak
counters, milestones, activity calendar, freeze tokens, streak rewards, notifications, and
the daily check-in action). The handoff HTML/React prototype is the source of truth for
*appearance and interaction*; the existing data integration is the source of truth for
*content and behavior*.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my rewards standing in the new design (Priority: P1)

A signed-in player opens the Rewards Dashboard and sees their loyalty standing in the new
Neon presentation: current tier with monthly points as a prominent figure, progress toward
the next tier, key stats (global rank, points this month, multiplier), the season
leaderboard with their own pinned position, the full tier-progression ladder, and a
paginated history of points earned.

**Why this priority**: This is the primary loyalty home and the most-visited screen. It must
deliver the redesigned standing view on its own to be valuable, even before Streaks is
updated.

**Independent Test**: Load the Rewards Dashboard as a player with existing data and confirm
tier hero, leaderboard (with pinned "You" row), tier ladder, and paginated points history
all render with real values and match the Neon design.

**Acceptance Scenarios**:

1. **Given** a signed-in player with points and a tier, **When** they open the Rewards
   Dashboard, **Then** they see their tier, monthly points as the headline figure, points
   remaining to the next tier, a filled progress bar, and the stat tiles (rank, this-month
   points, multiplier) reflecting their real values.
2. **Given** the season leaderboard, **When** the dashboard loads, **Then** the top ranks
   show medal styling for positions 1–3, all other ranks show plain numerals, and the
   player's own row is pinned and highlighted with their actual rank and points.
3. **Given** the tier thresholds, **When** the tier ladder renders, **Then** completed,
   current, and locked tiers are visually distinguished, the current tier is marked as the
   player's, and the track fill reflects the player's progress.
4. **Given** more points-history entries than fit on one page, **When** the player changes
   rows-per-page or pages forward/back, **Then** the visible rows, the "x–y of total"
   label, and the prev/next enabled state update correctly, and controls disable at the
   first and last page.

---

### User Story 2 - Track and extend my daily streak in the new design (Priority: P1)

A signed-in player opens the Streaks screen and sees their login and play streaks, the next
milestones with progress, a monthly activity calendar, available streak-freeze protections,
and recent streak rewards — then performs the daily check-in.

**Why this priority**: Streaks drives daily return visits and the check-in is the screen's
core conversion action. It is co-equal with the rewards view in this redesign.

**Independent Test**: Load the Streaks screen with existing data, confirm all panels render
to the Neon design, and perform a check-in to confirm the streak increments, the calendar
updates, and the success feedback appears.

**Acceptance Scenarios**:

1. **Given** a signed-in player, **When** they open Streaks, **Then** they see login and
   play streak counters with personal bests, the next login and play milestones with
   progress toward each target, and the count of available freeze tokens.
2. **Given** the current month's activity, **When** the calendar renders, **Then** each day
   is shown at its correct activity level (none, logged-in, played, freeze-used, broken),
   today is marked, and a legend explains the levels.
3. **Given** the player has not checked in today, **When** they tap Daily check-in, **Then**
   the login streak increments, today is marked active on the calendar, a success
   confirmation appears, and the action reflects that they have checked in.
4. **Given** the player has already checked in today, **When** they tap Daily check-in
   again, **Then** they see an "already checked in" message and the streak count does not
   increase.

---

### User Story 3 - Move between Rewards and Streaks and act from the app bar (Priority: P2)

A player switches between the Rewards and Streaks views using a shared app bar, opens the
notification popover, and uses the context-appropriate primary action.

**Why this priority**: Navigation and notifications tie the two screens into one product but
depend on Stories 1 and 2 existing first.

**Independent Test**: With both screens implemented, switch tabs from the app bar, open and
dismiss the notification popover, and confirm the primary action changes per screen.

**Acceptance Scenarios**:

1. **Given** the player is on either screen, **When** they select the other tab in the app
   bar, **Then** the view switches to that screen and the app-bar title and primary action
   update accordingly.
2. **Given** unread notifications, **When** the player opens the notification bell, **Then**
   a popover lists the notifications with an unread count badge, and clicking outside the
   popover dismisses it.
3. **Given** the active screen, **When** the player views the right-most app-bar action,
   **Then** it shows "Log out" on Rewards and "Daily check-in" on Streaks.

---

### Edge Cases

- **New player with no history**: empty leaderboard position, zero points, zero streaks, or
  no points-history entries MUST render a clear, on-brand empty state rather than broken
  layout or blank panels. (Preserves the existing friendly empty-state behavior.)
- **Data still loading**: each panel MUST show an explicit loading state, not a flash of
  empty or default content.
- **Data fails to load**: a panel that cannot load its data MUST show a human-readable error
  and MUST NOT leak technical details.
- **Reduced motion / paused tab / print**: the final visual state MUST be correct with no
  animation — entrance animations, count-ups, and confetti are opt-in and skipped when the
  user prefers reduced motion or the tab is hidden.
- **Narrow viewport**: multi-column rows collapse to a single column and the headline figures
  scale down at the documented breakpoints; tables scroll horizontally on overflow.
- **Check-in race / double tap**: repeated check-in taps in one day MUST NOT double-count the
  streak.
- **Stale data after re-login**: switching player or re-logging-in MUST show that player's
  fresh data, not a prior session's cached values. (Preserves existing behavior.)

## Requirements *(mandatory)*

### Functional Requirements

#### Visual fidelity & theming

- **FR-001**: Both screens MUST be recreated to match the Neon design handoff for color,
  typography, spacing, radii, shadows, and layout, using the exact design tokens specified
  in the handoff.
- **FR-002**: The product MUST apply the Neon accent direction only; the prototype's
  theme/swatch picker MUST be omitted.
- **FR-003**: Layout MUST be responsive: multi-column rows collapse to a single column and
  headline figures scale down at the documented breakpoints, and overflowing tables scroll
  horizontally.
- **FR-004**: All animation (card entrance, progress-bar growth, number count-ups, confetti)
  MUST be opt-in and MUST be skipped when the user prefers reduced motion or the tab is
  hidden, with the final static state rendering correctly without animation.

#### Rewards Dashboard

- **FR-005**: The Rewards Dashboard MUST present the tier hero: current tier and badge,
  monthly points as the headline figure, the multiplier, the next tier and points remaining,
  a progress bar to the next tier, and the stat tiles (global rank, this-month points,
  multiplier).
- **FR-006**: The dashboard MUST present the season leaderboard with ranked rows, medal
  treatment for the top three, plain numerals beyond, and a pinned, highlighted row for the
  signed-in player showing their rank and points.
- **FR-007**: The dashboard MUST present the tier-progression ladder showing all tiers with
  their thresholds and multipliers, visually distinguishing completed, current, and locked
  tiers, marking the player's current tier, and filling the track to the player's progress.
  This replaces the prior "Tier Timeline" presentation.
- **FR-008**: The dashboard MUST present the points-history ledger as a table with date,
  type (tagged/color-keyed by category), stakes, base points, multiplier, and earned points,
  including the per-row reason/type already surfaced today.
- **FR-009**: The points-history table MUST support pagination: a rows-per-page choice, a
  range-of-total indicator, and previous/next controls that clamp and disable at the bounds.

#### Streaks

- **FR-010**: The Streaks screen MUST present login and play streak counters with personal
  bests.
- **FR-011**: The Streaks screen MUST present the next login and play milestones with target,
  reward, current progress, and remaining-to-go, each with a progress bar.
- **FR-012**: The Streaks screen MUST present a monthly activity calendar with each day at its
  correct activity level (none, logged-in, played, freeze-used, broken), today marked, and a
  legend.
- **FR-013**: The Streaks screen MUST present streak-freeze protections: the available token
  count, used count, and explanatory copy of how freezes protect a missed day.
- **FR-014**: The Streaks screen MUST present the recent streak-rewards ledger (date, type,
  milestone, points).
- **FR-015**: The player MUST be able to perform a daily check-in; on the first check-in of
  the day the login streak increments, today is marked active on the calendar, and success
  feedback (toast and, when motion is enabled, confetti) is shown; subsequent same-day
  check-ins MUST show an "already checked in" message without double-counting.

#### Shared shell & navigation

- **FR-016**: A shared app bar MUST appear on both screens with the brand, a segmented
  control to move between Rewards and Streaks, a notification bell, and a context-appropriate
  primary action ("Log out" on Rewards, "Daily check-in" on Streaks).
- **FR-017**: Moving between Rewards and Streaks MUST switch the view and update the app-bar
  title and primary action; the player's current screen MUST be reachable directly (the
  redesign MUST NOT remove the ability to land on a specific screen).
- **FR-018**: The notification bell MUST show an unread-count badge and toggle a popover
  listing notifications; clicking outside the popover MUST dismiss it; dismissing a
  notification MUST update the unread count.

#### Data, parity & states

- **FR-019**: All displayed values MUST come from the existing rewards/streaks data sources;
  the redesign MUST NOT introduce mock or hard-coded player data into the shipped product.
- **FR-020**: Every panel MUST have explicit loading, empty, and error states; errors MUST be
  human-readable and MUST NOT expose internal/technical details.
- **FR-021**: The redesign MUST preserve existing behaviors: fresh per-player data after
  re-login, the friendly new-player empty state, and the transaction reason/type shown in
  history.
- **FR-022**: The redesigned screens MUST replace the current Rewards and Streaks UI; the
  superseded UI components for these screens MUST be removed rather than left as dead code.

### Key Entities *(include if feature involves data)*

- **Tier standing**: the player's current tier, monthly points, multiplier, next tier and
  threshold, and progress toward it.
- **Leaderboard entry**: a ranked player with display name/initials, rank, and points;
  includes the signed-in player's own pinned entry.
- **Tier ladder rung**: a tier with its name, minimum-points threshold, and multiplier, plus
  its state relative to the player (completed / current / locked).
- **Points-history entry**: a dated points event with type/category, stakes, base points,
  multiplier, and earned points.
- **Streak summary**: current and best login and play streaks.
- **Milestone**: a target streak length with its reward, the player's current progress, and
  remaining days.
- **Activity day**: a calendar day with an activity level (none, logged-in, played,
  freeze-used, broken) and a today marker.
- **Freeze balance**: available and used streak-freeze tokens.
- **Streak reward**: a dated reward for reaching a milestone (type, milestone, points).
- **Notification**: an unread/read item with a category, icon, and message, plus the unread
  count.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Both the Rewards Dashboard and Streaks screens visually match the Neon design
  handoff on color, typography, spacing, radii, shadows, and layout when reviewed side by
  side.
- **SC-002**: Every value shown on both screens reflects the signed-in player's real data,
  with no mock/placeholder data visible in the shipped product.
- **SC-003**: A player can switch between Rewards and Streaks and have the correct screen,
  title, and primary action appear every time.
- **SC-004**: A first daily check-in increments the login streak and marks today active, and
  a second same-day check-in never increases the count — verified across repeated attempts.
- **SC-005**: Points-history pagination shows the correct rows and range for every page size
  and page, and never allows paging past the first or last page.
- **SC-006**: With reduced-motion preferred or the tab hidden, both screens render their
  final, correct state with no animation and no missing or zeroed values.
- **SC-007**: At narrow widths both screens remain usable — content reflows to a single
  column, headline figures scale down, and no content is clipped or overlapping.
- **SC-008**: Each panel shows a clear loading, empty, or error state as appropriate, and no
  panel renders broken or blank when data is missing or fails to load.

## Assumptions

- The existing `rewards-frontend` application — which already hosts both the Rewards and
  Streaks screens and the data integration to the rewards/streaks services — is the target
  codebase; the redesign is recreated using its established component, styling, routing, and
  data primitives rather than copying the prototype's file structure or inline-React setup.
- The existing data layer and its endpoints (tier/points/rank, leaderboard, tier thresholds,
  paginated points history, streak summary, monthly activity, freeze balance, streak-reward
  ledger, notifications, and the check-in action) are reused as-is; no back-end/API changes
  are required for this redesign. Any new field the design implies but the data does not yet
  provide is treated as out of scope and shown via its empty state.
- Navigation between the two screens is preserved as directly reachable (route-driven tabs
  backed by the segmented control), keeping deep-linking and browser back/forward working;
  the handoff explicitly permits a route-driven implementation of the tab switch.
- Fonts and icons may be swapped for the codebase's bundled/library equivalents matched to
  the handoff specifications; confetti may be implemented with the prototype's dependency-free
  approach or the app's motion library.
- The Neon direction is the only theme shipped; the multi-direction theme switcher from the
  prototype is excluded.
- The separate `streaks-frontend` skeleton service is not the target of this work; both
  redesigned screens live in the consolidated `rewards-frontend` app as they do today.
- Authentication/session and the signed-in player context are unchanged and reused.
