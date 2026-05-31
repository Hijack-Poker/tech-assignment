/**
 * Pure, side-effect-free rewards calculations (spec FR-002, FR-003, FR-007, FR-009).
 * These are the deterministic money-path functions covered by unit tests (Constitution II).
 */
import { TIERS, STAKES_BANDS, MIN_TIER, MAX_TIER, TierDef, MILESTONES } from './rewards.config';

/** Base points for a hand's big blind using contiguous lower-bound bands (FR-002). */
export function basePointsForBigBlind(bigBlind: number): number {
  if (!(bigBlind > 0)) {
    throw new Error('bigBlind must be greater than 0');
  }
  for (const band of STAKES_BANDS) {
    if (bigBlind >= band.minBigBlind) {
      return band.basePoints;
    }
  }
  // Unreachable given the smallest band covers >0, but keeps the function total.
  return 1;
}

/** The tier definition for a given monthly-point total (FR-007). */
export function tierForMonthlyPoints(monthlyPoints: number): TierDef {
  let result = TIERS[0];
  for (const tier of TIERS) {
    if (monthlyPoints >= tier.threshold) {
      result = tier;
    }
  }
  return result;
}

/** Tier definition by numeric value (1..4), clamped to valid range. */
export function tierByValue(value: number): TierDef {
  const clamped = Math.min(MAX_TIER, Math.max(MIN_TIER, value));
  return TIERS.find((t) => t.value === clamped) ?? TIERS[0];
}

/** The next tier above the current value, or null at Platinum (FR-014 progress). */
export function nextTier(currentValue: number): TierDef | null {
  return TIERS.find((t) => t.value === currentValue + 1) ?? null;
}

/** Multiplier for a tier value. */
export function multiplierForTier(tierValue: number): number {
  return tierByValue(tierValue).multiplier;
}

/** Earned points = base × multiplier (FR-003). */
export function earnedPoints(basePoints: number, multiplier: number): number {
  return basePoints * multiplier;
}

/** One-tier-drop floor at reset: max(Bronze, prevPeak - 1) (FR-009). */
export function floorTierAfterReset(prevPeakTier: number): number {
  return Math.max(MIN_TIER, prevPeakTier - 1);
}

/** UTC month key YYYY-MM for a date (FR-008). */
export function monthKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Milestones newly crossed moving from prevLifetime → newLifetime (FR-018). */
export function milestonesCrossed(prevLifetime: number, newLifetime: number): number[] {
  return MILESTONES.filter((m) => prevLifetime < m && newLifetime >= m);
}
