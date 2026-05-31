# Feature Specification: Rewards Program

**Feature Branch**: `001-rewards-program`

**Created**: 2026-05-30

**Status**: Draft

**Input**: User description: "docs/challenge-rewards.md — Build a loyalty rewards system where players earn points from gameplay, progress through tiers, and view their status on a dashboard, with web and mobile-facing surfaces plus admin operations."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Earn Points from Gameplay (Priority: P1)

A player sits at a cash table and plays hands. For every hand they are dealt into, the
system credits loyalty points based on the table's stakes, scaled by the player's current
tier multiplier. Each credit is recorded as an immutable ledger entry, and the player's
monthly and lifetime totals grow accordingly.

**Why this priority**: Point earning is the foundation of the entire rewards program —
every other capability (tiers, dashboard, leaderboard, notifications) reads from the points
ledger. Without it there is no product.

**Independent Test**: Submit a series of qualifying gameplay events for a player at varying
stakes and verify each produces a correctly valued ledger entry and updates the player's
monthly and lifetime totals; submit a "sitting out" event and verify no points are awarded.

**Acceptance Scenarios**:

1. **Given** a Bronze player (1.0x), **When** a hand is recorded at a $5.00 big blind ($2/$5),
   **Then** a ledger entry of 5 base points × 1.0 = 5 earned points is created and the player's
   monthly and lifetime totals each increase by 5.
2. **Given** a Gold player (1.5x), **When** a hand is recorded at a $0.25 big blind, **Then**
   1 base point × 1.5 = 1.5 earned points is recorded with the multiplier captured on the entry.
3. **Given** a player who was dealt no cards (sitting out) for a hand, **When** that hand is
   recorded, **Then** no ledger entry is created and totals are unchanged.
4. **Given** any prior ledger entry, **When** new activity occurs, **Then** existing entries
   are never modified or deleted (append-only history is preserved).

---

### User Story 2 - Advance Through Reward Tiers (Priority: P1)

As a player accumulates monthly points, they advance through four tiers (Bronze, Silver,
Gold, Platinum), each unlocking a higher earning multiplier. Tiers reset at the start of
each calendar month, but a player is protected from dropping more than one tier from their
previous month's peak.

**Why this priority**: Tiers are the core motivational loop and they change how many points
each future hand is worth, so they are inseparable from the points engine in the MVP.

**Independent Test**: Drive a player's monthly points across each threshold and verify the
tier upgrades immediately; trigger a monthly reset for a Platinum player and verify they land
no lower than Gold.

**Acceptance Scenarios**:

1. **Given** a Bronze player with 480 monthly points, **When** activity brings them to 500,
   **Then** they immediately become Silver and subsequent earning uses the 1.25x multiplier.
2. **Given** a Silver player, **When** their monthly points reach 2,000, **Then** they
   immediately become Gold.
3. **Given** a Platinum player at month end, **When** the monthly reset runs, **Then** their
   monthly points return to 0 and their tier is set no lower than Gold (one-tier-drop floor).
4. **Given** a Bronze player at month end, **When** the monthly reset runs, **Then** they
   remain Bronze (cannot drop below the lowest tier).
5. **Given** any tier change (up or down), **When** it occurs, **Then** a notification record
   is created for the player describing the change.

---

### User Story 3 - View Personal Rewards Status (Priority: P2)

An authenticated player opens their dashboard (web) or mobile client and sees their current
tier, progress toward the next tier, recent point history, and how they rank. Players only
ever see their own rewards data.

**Why this priority**: This is the primary way players experience the value they have earned;
it depends on P1 data existing but is independently demonstrable once points and tiers work.

**Independent Test**: For a player with known ledger history, load the rewards summary and
history and verify every displayed value matches the underlying ledger and tier state, and
that another player's data is never returned.

**Acceptance Scenarios**:

1. **Given** an authenticated player, **When** they open their summary, **Then** they see
   current tier, monthly points, points remaining to the next tier, and a progress indicator.
2. **Given** a player with many transactions, **When** they view history with a page size and
   offset, **Then** they receive that page of transactions newest-first, each showing date,
   table stakes, base points, multiplier, and earned points.
3. **Given** a player, **When** they request their rewards via the mobile-facing interface,
   **Then** they receive a lean, consistent payload covering tier, points, and progress.
4. **Given** Player A is authenticated, **When** they request rewards data, **Then** they can
   never retrieve Player B's rewards data.

---

### User Story 4 - Compete on the Monthly Leaderboard (Priority: P2)

Players can view a monthly leaderboard of the top point earners and always see where they
personally rank, even if they fall outside the top of the board.

**Why this priority**: Competition drives engagement, but it is a read-only view layered on
existing points data, so it ranks below earning and personal status.

**Independent Test**: Seed multiple players with known monthly totals and verify the
leaderboard returns the correct ordering and that a player outside the top still sees their
own correct rank.

**Acceptance Scenarios**:

1. **Given** a month with many players, **When** the leaderboard is requested, **Then** it
   returns the top 100 players ordered by monthly points, each showing rank, display name,
   tier, and monthly points.
2. **Given** a player ranked 250th, **When** they view the leaderboard, **Then** they see the
   top entries plus their own rank (250) and monthly points.
3. **Given** two players with equal monthly points, **When** ranked, **Then** ordering is
   deterministic (a stable, documented tie-break is applied).

---

### User Story 5 - Receive Reward Notifications (Priority: P3)

When meaningful events occur — a tier upgrade, a tier adjustment at reset, or reaching a
points milestone — the player receives an in-product notification they can read and dismiss,
with an unread count surfaced in the interface.

**Why this priority**: Notifications enhance engagement but the program is fully functional
without them; they are additive feedback on events defined in P1/P2.

**Independent Test**: Trigger each notification-producing event and verify a notification
record is created, retrievable, countable as unread, and dismissable.

**Acceptance Scenarios**:

1. **Given** a player upgrades to Gold, **When** the upgrade occurs, **Then** a "tier upgrade"
   notification is created and counts toward their unread total.
2. **Given** a player crosses a defined milestone, **When** it is reached, **Then** a
   "milestone" notification is created.
3. **Given** an unread notification, **When** the player dismisses it, **Then** it is marked
   dismissed and the unread count decreases accordingly.
4. **Given** a player requests only unread notifications, **When** they query, **Then** only
   non-dismissed notifications are returned.

---

### User Story 6 - Administer Player Rewards (Priority: P2)

A back-office operator can inspect any player's full rewards profile, manually credit or
debit points with a recorded reason, view an enriched leaderboard, and override a player's
tier for a limited time.

**Why this priority**: Operational control is required to run the program (corrections,
support), and the core grading criteria include admin view and adjustment, so it sits at P2.

**Independent Test**: As an operator, retrieve a known player's profile, apply a manual
points adjustment with a reason, and verify the adjustment appears as a ledger entry that
affects totals and (if applicable) tier.

**Acceptance Scenarios**:

1. **Given** an operator, **When** they request a player's rewards profile, **Then** they
   receive the player's full tier, points, and history view.
2. **Given** an operator, **When** they credit or debit points with a reason, **Then** an
   immutable adjustment ledger entry is created, totals update, and tier is re-evaluated.
3. **Given** an operator, **When** they override a player's tier with an expiry, **Then** the
   player reflects the overridden tier until the expiry, after which normal rules resume.
4. **Given** an operator, **When** they view the admin leaderboard, **Then** it includes the
   player-facing fields plus identifying fields (player ID, email) not shown to players.

---

### Edge Cases

- **No existing profile**: When the first point-award event arrives for an unknown player, a
  rewards profile is created at Bronze before points are applied.
- **Negative adjustment below zero**: A debit that would take monthly points below 0 floors
  the monthly total at 0; lifetime points are adjusted but never displayed as negative.
- **Threshold crossed by a single large award**: A player jumping past multiple thresholds in
  one award lands at the highest tier their new monthly total qualifies for.
- **Reset for a mid-tier player**: A Gold player at reset drops at most one tier (to Silver),
  never directly to Bronze.
- **Player outside the top 100**: The leaderboard still returns the player's own rank and
  points separately from the top-100 list.
- **Dismissing an already-dismissed notification**: The operation is idempotent and the unread
  count does not go negative.
- **Reading rewards across a month boundary**: Monthly figures reflect the current calendar
  month (UTC); lifetime figures are continuous.

## Requirements *(mandatory)*

### Functional Requirements

**Points engine**

- **FR-001**: System MUST award points for each gameplay event in which the player was dealt
  cards, and MUST award no points for events where the player was sitting out.
- **FR-002**: System MUST derive base points from the hand's big blind using **contiguous
  lower-bound bands (no gaps)**: `bigBlind ≥ 10.00 → 10`, `≥ 2.00 → 5`, `≥ 0.50 → 2`,
  `> 0 → 1`. (Anchor stakes from the challenge: $0.25→1, $1.00→2, $5.00→5, $10+→10.) A
  `bigBlind ≤ 0` is invalid input.
- **FR-003**: System MUST compute earned points as base points × the player's current tier
  multiplier, and MUST record the multiplier value that applied at the time of earning.
- **FR-004**: System MUST record every point change (gameplay, adjustment, bonus) as an
  immutable, append-only ledger entry; entries MUST never be modified or deleted.
- **FR-005**: System MUST maintain, per player, a current-calendar-month point total (for
  tier progression) and a lifetime point total (for display).

**Tier system**

- **FR-006**: System MUST place every new player at Bronze.
- **FR-007**: System MUST upgrade a player's tier immediately when their monthly points reach
  a threshold (Silver 500, Gold 2,000, Platinum 10,000) and MUST apply the new multiplier to
  subsequent earnings (Bronze 1.0x, Silver 1.25x, Gold 1.5x, Platinum 2.0x).
- **FR-008**: System MUST treat monthly points as belonging to the current UTC calendar month.
  When a month boundary is crossed, the system MUST roll a player's monthly points to 0
  (applying the FR-009 floor) **either lazily on that player's next award/read or via an
  operator-invoked reset**. The result MUST be identical regardless of which path triggers it.
  Scheduled/clock-based triggering is out of scope (see Assumptions).
- **FR-009**: At monthly reset, System MUST set each player's tier no lower than one tier
  below their highest tier reached in the previous month (tier-floor protection), and never
  below Bronze.
- **FR-010**: System MUST create a player notification whenever a player's tier changes,
  whether by upgrade or by reset adjustment.

**Leaderboard**

- **FR-011**: System MUST provide a monthly leaderboard of the top 100 players ranked by
  monthly points, each entry exposing rank, display name, tier, and monthly points.
- **FR-012**: System MUST allow a player to see their own rank and monthly points even when
  they are not in the top 100.
- **FR-013**: System MUST apply a deterministic, documented tie-break when players have equal
  monthly points.

**Personal status (web + mobile)**

- **FR-014**: System MUST present an authenticated player a summary of current tier, monthly
  points, points remaining to the next tier, and progress toward it.
- **FR-015**: System MUST provide a player's point-transaction history newest-first with
  page-size and offset paging, each row showing date, table/stakes, base points, multiplier,
  and earned points.
- **FR-016**: System MUST expose lean, consistently shaped read interfaces suitable for a
  mobile client covering rewards status, history, leaderboard, and notifications.
- **FR-017**: System MUST present a tier timeline of the player's tier across the previous six
  months.

**Notifications**

- **FR-018**: System MUST create notification records for tier upgrades, tier downgrades at
  reset, and points milestones (a defined set of 3–5 milestones).
- **FR-019**: System MUST allow a player to retrieve their notifications, filter to unread
  only, and obtain an unread count.
- **FR-020**: System MUST allow a player to dismiss a notification, after which it is excluded
  from the unread count; dismissing is idempotent.

**Administration**

- **FR-021**: System MUST allow an operator to retrieve any player's full rewards profile.
- **FR-022**: System MUST allow an operator to manually credit or debit a player's points
  with a required reason, recording the change as an immutable ledger entry and re-evaluating
  tier.
- **FR-023**: System MUST allow an operator to override a player's tier with an expiry, after
  which normal tier rules resume.
- **FR-024**: System MUST provide operators a leaderboard view that adds identifying fields
  (player ID, email) beyond the player-facing fields.

**Access & integrity**

- **FR-025**: System MUST restrict each player to viewing and acting on only their own rewards
  data.
- **FR-026**: System MUST accept gameplay point-award events from a trusted upstream caller
  (the game processor) and create a player profile on first award if none exists.

### Key Entities *(include if feature involves data)*

- **Player Rewards Profile**: Represents a player's standing — current tier, monthly point
  total, lifetime point total, previous-month tier floor, and timestamps of key changes.
- **Points Ledger Entry**: An immutable record of a single point change — its type
  (gameplay, adjustment, bonus), base points, multiplier applied, earned points, originating
  table/stakes (when applicable), the month it belongs to, an optional reason, and time.
- **Leaderboard Entry**: A per-month, per-player ranking record — month, player, display name,
  tier, and monthly points used for ordering.
- **Notification**: A per-player message — its type (tier upgrade, tier downgrade, milestone),
  title, body, dismissed state, and time.
- **Tier Definition**: The reference mapping of tier → name, monthly threshold, and earning
  multiplier.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For any sequence of gameplay events, 100% of resulting points match the defined
  stakes-band and tier-multiplier rules when reconciled against the ledger.
- **SC-002**: A player who crosses a tier threshold sees their new tier reflected within the
  same interaction (no waiting period), and all subsequent earnings use the new multiplier.
- **SC-003**: The points ledger is verifiably append-only — across a full test run, no prior
  entry is ever altered or removed.
- **SC-004**: The monthly leaderboard ordering matches the ledger-derived ranking with 100%
  accuracy, and any player outside the top 100 can still retrieve their correct rank.
- **SC-005**: A player can view their current tier, points, progress, and recent history, with
  every displayed value matching underlying data, and the view loads in under 1 second under
  normal conditions.
- **SC-006**: Every tier change and every defined milestone produces exactly one notification,
  and the unread count always equals the number of non-dismissed notifications.
- **SC-007**: A monthly reset never drops any player by more than one tier and never below
  Bronze, verified across players at all four starting tiers.
- **SC-008**: An operator can locate a player, apply a points adjustment with a reason, and
  see the adjustment reflected in totals and tier within the same session.
- **SC-009**: No player can retrieve another player's rewards data in any tested scenario.
- **SC-010**: History paging returns each page with correct contents and ordering, with no
  duplicated or skipped transactions across consecutive pages.

## Assumptions

- **Milestones**: In the absence of a fixed list, the defined milestones are lifetime-points
  achievements at 500, 1,000, 2,500, and 5,000 points; each fires once when first crossed.
- **Authentication is stubbed**: A trusted identity is assumed to be supplied with each
  request; building a full sign-in/registration system is out of scope. Player-scoping
  (FR-025) is enforced against that supplied identity.
- **Trusted ingestion**: Gameplay point-award events originate from a trusted upstream caller;
  validating that the caller is the real game processor (signing, mutual auth) is out of scope.
- **Time basis**: All monthly boundaries and month keys use UTC.
- **Tie-break**: When monthly points are equal, the earlier-achieving player (earliest time
  reaching that total) ranks higher; this is the documented deterministic tie-break for FR-013.
- **Reset trigger**: Monthly reset behavior must be correct and invokable, but it may be
  triggered manually for evaluation rather than on a real scheduled clock. The same rollover
  must also occur lazily when a player acts after a month boundary, so correctness never
  depends on the manual reset having been run (FR-008).
- **Points precision**: Earned points may be fractional (e.g., 1 base × 1.25 = 1.25). The
  system stores exact values; tier thresholds are compared against the exact monthly total.
  Display MAY round to one decimal place. Negative values are never displayed (debits floor at 0).
- **Delivery out of scope**: Notifications are stored and exposed for retrieval only; email or
  mobile push delivery is out of scope.
- **Display names & email**: Player display names and emails are assumed available from
  existing player data for leaderboard and admin views.
- **Negative balances**: Monthly and displayed totals are never shown as negative; debits floor
  the visible monthly total at zero.
