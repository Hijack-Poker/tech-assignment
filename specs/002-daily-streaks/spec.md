# Feature Specification: Daily Streaks

**Feature Branch**: `002-daily-streaks`

**Created**: 2026-06-02

**Status**: Draft

**Input**: User description: "Add the Daily Streaks challenge (docs/challenge-streaks.md) on top of the existing Rewards Program so it integrates with it — login & play streaks, streak-preservation freezes, and milestone rewards that feed the rewards points system."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build a Daily Login Streak (Priority: P1)

A player checks in each day. The first check-in starts a login streak at 1; checking in on the
next calendar day increases it; checking in again the same day changes nothing; missing a day
(without protection) resets it. The system also remembers their best-ever login streak.

**Why this priority**: The login streak is the foundation of the engagement loop and the
simplest independently valuable slice — everything else (rewards, freezes, dashboard) reads
from streak state.

**Independent Test**: Check in across consecutive days → streak climbs; check in twice the
same day → no change; skip a day → streak resets to 1 on the next check-in; best streak is
retained.

**Acceptance Scenarios**:

1. **Given** a new player, **When** they check in for the first time, **Then** their login
   streak becomes 1 and their best login streak is 1.
2. **Given** a player with a login streak of 5 who last checked in yesterday (UTC), **When**
   they check in today, **Then** the streak becomes 6.
3. **Given** a player who already checked in today, **When** they check in again, **Then** the
   streak is unchanged (idempotent) and the same state is returned.
4. **Given** a player who last checked in 2+ days ago with no protection, **When** they check
   in, **Then** the login streak resets to 1.
5. **Given** a player whose current streak exceeds their previous best, **When** it increments,
   **Then** the best login streak updates to match.

---

### User Story 2 - Build a Play Streak from Hands (Priority: P1)

A player who is dealt into and completes at least one poker hand on a calendar day advances
their play streak, tracked independently from the login streak with its own best-ever record.

**Why this priority**: Play streaks reward actual game participation (the higher-value
behavior) and, like the login streak, are a prerequisite for rewards and the dashboard.

**Independent Test**: Record a completed hand on consecutive days → play streak climbs;
multiple hands the same day → only one increment; skip a day → reset.

**Acceptance Scenarios**:

1. **Given** a player who completed a hand yesterday (play streak 3), **When** they complete a
   hand today, **Then** the play streak becomes 4.
2. **Given** a player who already has a play-streak increment today, **When** another hand
   completes the same day, **Then** the play streak is unchanged (idempotent per day).
3. **Given** a player who completed no hand for a day with no protection, **When** they next
   complete a hand, **Then** the play streak resets to 1.

---

### User Story 3 - Earn Streak Rewards into the Rewards System (Priority: P1)

When a player's login or play streak reaches a milestone (3, 7, 14, 30, 60, 90 days), they
automatically earn bonus points. **These bonus points are credited into the existing Rewards
Program points balance** — increasing their monthly and lifetime points and counting toward
tier progression — and are recorded in the player's streak reward history.

**Why this priority**: This is the integration the feature exists for: streak engagement feeds
the rewards economy. It is the payoff that makes streaks valuable rather than cosmetic.

**Independent Test**: Drive a streak to each milestone → exactly one reward of the correct
value is granted per milestone, a bonus points transaction appears in the rewards ledger, and
the player's monthly/lifetime rewards points increase by that amount.

**Acceptance Scenarios**:

1. **Given** a player whose login streak reaches 7, **When** the milestone is hit, **Then** a
   150-point login-milestone reward is recorded and 150 bonus points are credited to their
   rewards balance (monthly + lifetime).
2. **Given** a player whose play streak reaches 30, **When** the milestone is hit, **Then** a
   2,000-point play-milestone reward is recorded and credited to rewards points.
3. **Given** a milestone already earned in the current streak cycle, **When** the streak passes
   that day count again without resetting, **Then** no duplicate reward is granted.
4. **Given** a streak that reset and climbs again past a milestone, **When** that milestone is
   reached in the new cycle, **Then** the reward is earned again (once per cycle).
5. **Given** bonus points are credited, **When** the rewards balance crosses a tier threshold,
   **Then** the player's rewards tier advances per the Rewards Program rules.

**Reward schedule**:

| Milestone (days) | Login reward | Play reward |
|------------------|--------------|-------------|
| 3 | 50 | 100 |
| 7 | 150 | 300 |
| 14 | 400 | 800 |
| 30 | 1,000 | 2,000 |
| 60 | 2,500 | 5,000 |
| 90 | 5,000 | 10,000 |

---

### User Story 4 - Protect a Streak with a Freeze (Priority: P2)

A player can preserve a streak through one missed day using a freeze. Everyone receives one
free freeze each calendar month; additional freezes can be held (acquisition/payment is out of
scope). A freeze protects a single missed day and applies to both streaks at once.

**Why this priority**: Freezes improve retention and reduce frustration, but the core streak
loop and rewards work without them, so they rank below P1.

**Independent Test**: Miss one day with a freeze available → streak preserved and a freeze is
consumed; miss two consecutive days → streak resets after the single freeze is used.

**Acceptance Scenarios**:

1. **Given** a player with a freeze available who missed exactly one day, **When** they next
   act, **Then** the streak is preserved, one freeze is consumed, and the missed day is recorded
   as freeze-protected for both streaks.
2. **Given** a player with no freeze available who missed a day, **When** they next act, **Then**
   the streak resets.
3. **Given** a player who missed two consecutive days with one freeze, **When** they next act,
   **Then** the freeze covers only one day and the streak still resets.
4. **Given** a new calendar month, **When** it begins, **Then** each player receives one free
   freeze grant (not a rolling 30-day window).

---

### User Story 5 - View the Streak Dashboard (Priority: P2)

An authenticated player sees their streak status on a web dashboard: current login and play
streaks, personal bests, a 30-day activity heat map, progress to the next milestone, freeze
balance and usage, and a reward history log.

**Why this priority**: The dashboard is how players perceive and are motivated by their
streaks; it depends on P1 data but is independently demonstrable.

**Independent Test**: For a player with known activity, load the dashboard and verify every
streak figure, heat-map day color, milestone progress, freeze balance, and reward row matches
the underlying records.

**Acceptance Scenarios**:

1. **Given** a player with activity, **When** they open the dashboard, **Then** they see current
   login and play streaks and their personal bests.
2. **Given** a month of mixed activity, **When** the heat map renders, **Then** each day is
   colored by its activity: no activity, login-only, played, freeze-used, or streak-broken.
3. **Given** a player below a milestone, **When** they view progress, **Then** they see the next
   login and play milestones with days remaining and the reward value.
4. **Given** earned rewards, **When** they view the reward log, **Then** each entry shows date,
   milestone, type, and points.

---

### User Story 6 - Access Streaks from the Mobile Client (Priority: P3)

The Unity mobile client reads streak state and records daily check-ins through lean,
consistently shaped, player-scoped endpoints, and a trusted upstream records hand completions.

**Why this priority**: Mobile parity matters but layers on the same data and logic as the
dashboard, so it ranks last.

**Independent Test**: Through the mobile-facing interface, record a check-in and read streak
state, calendar, rewards, and freezes for a player; verify the shapes are stable and scoped to
that player.

**Acceptance Scenarios**:

1. **Given** an authenticated player, **When** they record a check-in via the mobile interface,
   **Then** it is idempotent for the day and returns the updated streak state.
2. **Given** a trusted upstream caller, **When** it reports a completed hand, **Then** the play
   streak updates idempotently for that calendar day.
3. **Given** a player, **When** they read calendar/rewards/freezes, **Then** each returns a lean,
   consistent payload scoped to that player only.

---

### Edge Cases

- **UTC-only boundaries**: all streak/day calculations use UTC; `2026-02-20T00:00:00Z` belongs
  to Feb 20 regardless of player local time.
- **Single increment per day**: multiple logins or hands in one calendar day increment a streak
  at most once.
- **Freeze covers one day only**: two consecutive missed days reset the streak even after a
  freeze is consumed.
- **Monthly freeze window**: the free freeze is granted on the 1st of each calendar month, not
  on a rolling 30-day cycle.
- **New player**: the first check-in sets the login streak to 1; the first completed hand sets
  the play streak to 1.
- **Display cap**: streaks are displayed up to a maximum of 365 days.
- **Reward idempotency**: a milestone yields exactly one reward per streak cycle; resetting and
  re-reaching it earns it again.
- **Reward reversal**: if rewards points are later adjusted, streak reward history remains an
  immutable record of what was earned.
- **Heat map of missed days**: a missed day that breaks a streak is backfilled as streak-broken
  (red); a missed day protected by a freeze is recorded as freeze-used (blue); a day with no
  activity and no reset is absent (rendered as no-activity / gray).
- **Freeze on one streak only**: if a player keeps their login streak but misses a single play
  day, one available freeze protects the play streak's one-day gap; that same freeze would also
  cover a login one-day gap on the same missed day (one freeze per missed day, both streaks).

## Requirements *(mandatory)*

### Functional Requirements

**Activity tracking**

- **FR-001**: System MUST increment a player's login streak when they check in on a new UTC
  calendar day, and MUST be idempotent for repeated check-ins within the same day.
- **FR-002**: System MUST increment a player's play streak when they complete at least one
  poker hand on a new UTC calendar day, idempotently per day.
- **FR-003**: System MUST reset a streak to 1 on the player's next activity after a missed day
  that was not protected by a freeze.
- **FR-004**: System MUST track both the current and the longest-ever value for each streak
  type, and MUST cap displayed streak values at 365.
- **FR-005**: System MUST start a new player's streak at 1 on their first qualifying activity.
- **FR-006**: System MUST record a daily activity entry per player per day capturing whether
  they logged in, played, used a freeze, or broke a streak, plus the streak values at that day.
  When a streak resets or a freeze is consumed for one or more missed days, the System MUST
  backfill an activity entry for each affected missed day (marked streak-broken or freeze-used)
  so the calendar heat map reflects them; a day with no activity and no reset remains absent.

**Streak rewards & rewards-system integration**

- **FR-007**: System MUST grant milestone rewards when a streak reaches 3, 7, 14, 30, 60, or 90
  days, using the defined login/play reward values.
- **FR-008**: System MUST grant each milestone at most once per streak cycle; a reset starts a
  new cycle in which milestones can be earned again.
- **FR-009**: System MUST credit each earned streak reward as bonus points into the player's
  existing Rewards Program balance, increasing monthly and lifetime points and triggering tier
  re-evaluation per the Rewards Program rules.
- **FR-010**: System MUST record each streak reward in a reward history with its type
  (login/play milestone), milestone day count, points, the streak value at earning, and time.

**Streak protection (freeze)**

- **FR-011**: System MUST grant each player one free freeze at the start of each calendar month.
- **FR-012**: System MUST allow a freeze to protect a single missed day, applying to both the
  login and play streaks simultaneously.
- **FR-013**: System MUST track a player's freeze balance and additional (purchased) freezes as
  a balance; payment/acquisition is out of scope.
- **FR-014**: System MUST consume an available freeze to preserve a streak across exactly one
  missed day; a freeze covers only one day, so two consecutive missed days still reset the
  streak. A freeze is consumed **at most once per missed calendar day**, and that single
  consumption protects any streak (login and/or play) whose one-day gap ends on that same missed
  day — the player never pays two freezes for one missed day. A streak whose gap exceeds one day
  resets regardless of freeze balance. Lazy evaluation on the player's next activity is acceptable.
- **FR-015**: System MUST track freezes used in the current month and a history of freeze
  consumptions (date and source: free-monthly or purchased). When both a free monthly freeze and
  purchased freezes are available, the free monthly freeze is consumed first, and the
  consumption's source is recorded accordingly.

**Dashboard (web)**

- **FR-016**: System MUST present current login and play streaks and personal bests.
- **FR-017**: System MUST present a 30-day activity heat map coloring each day by its activity
  state: no activity, login-only, played, freeze-used, or streak-broken. Days absent from the
  activity records (no activity, no reset) MUST render as "no activity".
- **FR-018**: System MUST present progress to the next login and play milestone, including days
  remaining and the reward value.
- **FR-019**: System MUST present freeze balance and freeze usage history.
- **FR-020**: System MUST present the player's streak reward history.

**Access & integration surface**

- **FR-021**: System MUST expose player-scoped read access to streak state, monthly calendar
  activity, reward history, and freeze status, plus an idempotent daily check-in action.
- **FR-022**: System MUST accept hand-completion events from a trusted upstream caller and use
  them to update the play streak idempotently per calendar day.
- **FR-023**: System MUST restrict each player to viewing and acting on only their own streak
  data.
- **FR-024**: System MUST perform all date and streak calculations on UTC calendar-day
  boundaries.

### Key Entities *(include if feature involves data)*

- **Player Streak Profile**: A player's streak standing — current and best login/play streaks,
  last login/play dates, freeze balance, freezes used this month, and last free-grant month.
- **Daily Activity Record**: One per player per day — flags for logged-in, played, freeze-used,
  streak-broken, and the login/play streak snapshot for that day (drives the heat map).
- **Streak Reward**: An immutable record of an earned milestone — type, milestone day count,
  points awarded, the streak value at earning, and time.
- **Freeze Consumption Record**: One per protected day — the date covered and the source of the
  freeze (free-monthly or purchased).
- **Rewards Points Ledger (existing)**: Streak rewards append `bonus` entries here, linking the
  streak feature into the Rewards Program economy and tier progression.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across any sequence of check-ins, login-streak values match the
  consecutive/missed-day rules with 100% accuracy when reconciled against the daily activity
  records.
- **SC-002**: Repeated check-ins or multiple hands within the same UTC day never increment a
  streak more than once.
- **SC-003**: Each milestone yields exactly one reward per streak cycle, of the correct value,
  for both login and play streaks.
- **SC-004**: 100% of streak rewards appear as bonus points in the player's rewards balance, and
  the player's monthly and lifetime rewards points increase by exactly the reward amount.
- **SC-005**: When a streak reward pushes a player's monthly rewards points across a tier
  threshold, the player's rewards tier advances within the same interaction.
- **SC-006**: A freeze preserves a streak across exactly one missed day and is reflected as a
  freeze-used day; two consecutive missed days reset the streak in every tested case.
- **SC-007**: The 30-day heat map shows the correct activity color for every day when compared
  to the underlying activity records.
- **SC-008**: The dashboard loads a player's full streak status (streaks, bests, heat map,
  milestone progress, freezes, rewards) in under 1 second under normal conditions.
- **SC-009**: No player can read or act on another player's streak data in any tested scenario.
- **SC-010**: A new player's first qualifying activity produces a streak of exactly 1 for that
  streak type.

## Assumptions

- **Rewards integration is full, not parallel**: Streak rewards credit the existing Rewards
  Program points ledger as `bonus` transactions, so they increase monthly and lifetime points
  and count toward rewards-tier progression (rather than being a separate, isolated currency).
  This realizes the "integrate well into the rewards system" intent.
- **Shared hand signal**: The same trusted hand-completion signal that drives rewards points
  may also drive the play streak; the streak feature treats it as one completed-hand event per
  player per day and is idempotent on it.
- **Authentication is stubbed**: A trusted player identity is supplied with each request; no
  sign-in/registration system is built. Player scoping (FR-023) is enforced against it.
- **Freeze acquisition out of scope**: Purchased-freeze balances may be seeded/adjusted, but
  payment processing is out of scope; only the free monthly grant is generated by the system.
- **Lazy freeze/reset evaluation**: Streak resets and freeze consumption may be computed lazily
  on the player's next activity rather than by a real scheduled job; the result must match a
  scheduled evaluation.
- **Time basis**: All dates and boundaries are UTC; day keys are `YYYY-MM-DD`.
- **Reward history immutability**: Streak reward records are append-only; later rewards-points
  adjustments do not rewrite streak history.
- **Reuses rewards player identity**: A player's streak profile and rewards profile are keyed by
  the same player identifier; display name/email come from existing player data.
- **Trusted internal signal**: the hand-completion endpoint is an internal, trusted-caller
  surface (same trust model as the rewards points-award ingestion); validating the caller's
  identity (signing/mutual auth) is out of scope.
- **Display cap on read**: the 365-day cap (FR-004) is applied when streak values are returned
  for display; stored values may exceed it.
