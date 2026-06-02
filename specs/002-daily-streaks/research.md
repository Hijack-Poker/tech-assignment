# Phase 0 Research: Daily Streaks

Decisions grounded in the implemented rewards-api (NestJS), the provisioned `streaks-*` tables,
the spec, and the constitution.

---

## D1. Integration seam with the Rewards Program

**Decision**: Streaks live as NestJS modules inside `rewards-api`. Add
`PointsService.creditBonus(playerId, points, meta)` to the existing points module; the streaks
service calls it when a milestone is earned. `creditBonus` reuses the award tail: append a
`bonus` ledger entry, increment monthly + lifetime counters, re-evaluate tier (notifying on
upgrade), and upsert the leaderboard projection.

**Rationale**: Directly satisfies FR-009/SC-004/SC-005 by reusing the tested points/tier code —
no duplication (constitution I) and no cross-service coupling. User selected this approach.

**Alternatives considered**: separate `streaks-api` writing the rewards tables (shared DB →
duplicated counter/tier logic unless extracted to a shared package); separate service + HTTP
call (availability/auth coupling). Both rejected.

---

## D2. Streak computation (pure functions)

**Decision**: A `streaks.rules.ts` module of pure functions: `dayKey(date)` → `YYYY-MM-DD`
(UTC), `daysBetween(aKey, bKey)`, and `nextStreak(prevStreak, lastDayKey, todayKey,
freezeAvailable)` returning `{ streak, used Freeze, broken }`. Streak transition:
- same day → unchanged (idempotent),
- exactly +1 day → increment,
- gap of 2 (one missed day) → if freeze available, preserve + consume freeze; else reset to 1,
- gap > 2 → reset to 1 (freeze covers one day only).

**Rationale**: Deterministic, unit-testable money/engagement logic (constitution II); UTC keys
avoid timezone bugs (edge cases). New player → streak 1.

---

## D3. Table topology (provisioned, no changes)

| Table | PK | SK | Use |
|-------|----|----|-----|
| `streaks-players` | playerId | — | profile: current/best login&play, last dates, freeze balance, monthly counters |
| `streaks-activity` | playerId | date (YYYY-MM-DD) | one row/day: flags + streak snapshots (drives heat map + calendar query) |
| `streaks-rewards` | playerId | rewardId (ULID) | immutable earned-milestone history |
| `streaks-freeze-history` | playerId | date | one row per freeze-protected day |

Calendar (FR-017) = `Query(PK=playerId, SK between month-start..month-end)` — single partition,
no Scan. Provisioned by `dynamodb-init` under the `rewards` profile already.

---

## D4. Play-streak signal source

**Decision**: Expose `POST /internal/streaks/hand-completed` (trusted caller) that updates the
play streak idempotently per UTC day. The same upstream that calls `POST /api/v1/points/award`
can also call this; the streak service treats it as "≥1 hand today" (first event of the day
advances the play streak; later same-day events are no-ops).

**Rationale**: Matches FR-002/FR-022 and the spec assumption of a shared hand signal, while
keeping points-award and streak-advance as separate, independently testable concerns.

**Alternatives considered**: piggy-backing streak advance inside `points/award` — rejected to
keep the award path single-purpose and let the streak event be idempotent on its own key.

---

## D5. Check-in idempotency & lazy evaluation

**Decision**: `POST /api/v1/player/streaks/check-in` is idempotent per UTC day (re-check-in
returns current state). On each check-in/hand event the service first performs **lazy
catch-up**: if `lastFreezeGrantMonth` ≠ current month, grant the free monthly freeze; then
apply the streak transition (which may consume a freeze and record a freeze/broken day) before
recording today's activity.

**Rationale**: Avoids schedulers (out of scope) while guaranteeing the same result a scheduled
job would produce (spec assumption). Idempotency via the per-day activity row.

---

## D6. Freeze logic

**Decision**: `freeze.service` owns: monthly grant (`freezesAvailable += 1` when month rolls,
tracked by `lastFreezeGrantMonth`), consumption (decrement balance, write a
`streaks-freeze-history` row with source, mark the activity day `freezeUsed`), and the rule that
a freeze protects exactly one missed day for **both** streaks simultaneously. Two consecutive
missed days reset even after one freeze.

**Rationale**: Matches FR-011–FR-015 and edge cases. Purchased balance is seedable; payment out
of scope.

---

## D7. Frontend (streak dashboard tab)

**Decision**: Add streaks endpoints to the existing RTK Query slice and a `/streaks` route with
feature components: StreakSummary (login/play + bests), CalendarHeatMap (30-day color grid per
FR-017 states), MilestoneProgress (next login/play milestone + days remaining), FreezePanel
(balance + history), StreakRewardLog. Reuse MUI + the rewards design language; link from the
rewards Dashboard header.

**Rationale**: One design system and data layer (constitution III); heat map is a small custom
grid keyed by activity state colors.

---

## D8. Testing strategy

**Decision**:
- **Unit (Jest)**: dayKey/daysBetween, streak transition (consecutive/missed/freeze/reset),
  milestone detection + once-per-cycle, monthly freeze grant.
- **Integration (Jest+supertest)**: check-in across days → streak; hand-completed → play
  streak; **milestone → `streaks-rewards` row AND a `bonus` entry in `rewards-transactions`
  with monthly/lifetime increase + tier re-eval** (the FR-009 linkage); freeze preserve vs reset.
- **Frontend (Vitest/RTL)**: StreakSummary, CalendarHeatMap, MilestoneProgress.

**Rationale**: Concentrates rigor on the streak math and the rewards-integration seam — the
parts most likely to be wrong and most valuable to prove.

---

## Resolved unknowns

| Unknown | Resolution |
|---------|------------|
| How streaks credit rewards points | D1 — `PointsService.creditBonus()` in rewards-api |
| Where streaks live | D1 — modules in rewards-api; UI tab in rewards-frontend |
| Streak math correctness | D2 — pure UTC functions |
| Tables/keys & calendar query | D3 — provisioned tables; month-partition query |
| Play-streak trigger | D4 — internal hand-completed endpoint, idempotent/day |
| Reset/freeze without scheduler | D5/D6 — lazy catch-up on next activity |
| UI approach | D7 — RTK Query + MUI tab, custom heat map |

No `NEEDS CLARIFICATION` remain.
