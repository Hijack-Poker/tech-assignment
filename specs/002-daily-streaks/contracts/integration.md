# Contract: Streaks → Rewards Integration Seam

The single coupling point between Daily Streaks and the Rewards Program (FR-009, SC-004/005).
This is an **in-process method call**, not an HTTP endpoint — streaks modules live in
`rewards-api` and call the points module directly.

---

## PointsService.creditBonus(playerId, points, reason)

**New method on the existing `PointsService`** (rewards-api `modules/points`). Reuses the award
tail so streak rewards behave exactly like other point gains.

**Signature (conceptual)**:
```ts
creditBonus(playerId: string, points: number, reason: string): Promise<{
  monthlyPoints: number;
  lifetimePoints: number;
  currentTier: number;
  tierChanged: boolean;
}>
```

**Behavior** (idempotency is the caller's responsibility — streaks guards milestone-once-per-cycle):
1. Load player (lazy month-rollover via TiersService, same as award).
2. Append an immutable `bonus` ledger entry to `rewards-transactions`:
   `{ type: 'bonus', basePoints: points, multiplier: 1, earnedPoints: points, reason, monthKey }`.
3. `monthlyPoints += points`, `lifetimePoints += points`; persist.
4. Re-evaluate tier (notify on upgrade) and upsert the leaderboard projection.
5. Return the updated rewards state.

**Reason convention**: `reason = "streak_<login|play>_milestone_<days>"` (e.g.
`streak_play_milestone_30`) so the rewards ledger/history is self-describing.

---

## Caller: StreaksService milestone handling

When a check-in or hand-completed event advances a streak past a milestone not yet earned in the
current cycle:
1. Write the `streaks-rewards` row (history, FR-010).
2. Call `PointsService.creditBonus(playerId, schedulePoints, reason)`.
3. Record the returned `bonusTxnTimestamp`/tier info; include the reward in the endpoint's
   `rewardsEarned` response array.
4. Add the milestone to `loginMilestonesThisCycle` / `playMilestonesThisCycle` (once-per-cycle,
   cleared on reset).

**Verification (integration test)**: after a milestone, assert (a) a `streaks-rewards` row
exists, (b) a `bonus` entry exists in `rewards-transactions`, (c) the player's rewards
`monthlyPoints`/`lifetimePoints` increased by exactly the reward, and (d) tier advanced if the
threshold was crossed (SC-004/SC-005).
