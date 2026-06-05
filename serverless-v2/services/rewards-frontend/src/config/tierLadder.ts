/**
 * Client-side tier ladder.
 *
 * SOURCE OF TRUTH: `serverless-v2/services/rewards-api/src/config/rewards.config.ts`.
 * The rewards API exposes the player's *current* tier (via the dashboard summary) but
 * not the full ladder of thresholds/multipliers, and this redesign makes no back-end
 * changes — so the ladder is mirrored here. Keep these four rungs in sync with the API
 * config. There are exactly FOUR tiers (Bronze/Silver/Gold/Platinum); the Neon
 * prototype's fifth "Diamond" tier is design fiction and is intentionally not shipped.
 */

export interface TierRung {
  value: number;
  name: string;
  /** Minimum monthly points to hold this tier. */
  threshold: number;
  multiplier: number;
  /** Accent hex used for the rung node / initial. */
  color: string;
}

export const TIER_LADDER: TierRung[] = [
  { value: 1, name: 'Bronze', threshold: 0, multiplier: 1.0, color: '#c98a5e' },
  { value: 2, name: 'Silver', threshold: 500, multiplier: 1.25, color: '#cdd3da' },
  { value: 3, name: 'Gold', threshold: 2000, multiplier: 1.5, color: '#e7c873' },
  { value: 4, name: 'Platinum', threshold: 10000, multiplier: 2.0, color: '#8fe3d4' },
];

export type RungState = 'completed' | 'current' | 'locked';

/** A rung's state relative to the player's current tier value. */
export function rungState(rungValue: number, currentTierValue: number): RungState {
  if (rungValue < currentTierValue) return 'completed';
  if (rungValue === currentTierValue) return 'current';
  return 'locked';
}

/** Horizontal inset (%) of the ladder track from each card edge — mirrors TierLadder. */
export const LADDER_TRACK_INSET = 8;

/**
 * Percent (0–100) to fill the ladder's progress *track*, aligned to the evenly
 * spaced rung nodes (NOT linear by points). The fill lands on the player's current
 * tier node and extends toward the next node by the player's within-tier progress,
 * so a Gold player always visually reaches the Gold rung. Top tier fills to the
 * last node.
 */
export function ladderTrackFillPct(tierValue: number, monthlyPoints: number): number {
  const n = TIER_LADDER.length;
  if (n === 0) return 0;
  const idx = Math.max(0, TIER_LADDER.findIndex((t) => t.value === tierValue));
  const trackLen = 100 - LADDER_TRACK_INSET * 2;
  // Track-relative position (%) of rung i's center within the inset track.
  const rungPos = (i: number) => (((i + 0.5) / n) * 100 - LADDER_TRACK_INSET) / trackLen * 100;

  const cur = TIER_LADDER[idx];
  const next = TIER_LADDER[idx + 1];
  let intra = 0;
  if (next) {
    const span = next.threshold - cur.threshold;
    intra = span > 0 ? Math.max(0, Math.min(1, (monthlyPoints - cur.threshold) / span)) : 0;
  }
  const from = rungPos(idx);
  const to = next ? rungPos(idx + 1) : rungPos(n - 1);
  return Math.max(0, Math.min(100, from + intra * (to - from)));
}

export function tierColor(value: number | null): string {
  const rung = value ? TIER_LADDER.find((t) => t.value === value) : undefined;
  return rung ? rung.color : '#555';
}

export function tierName(value: number | null): string {
  const rung = value ? TIER_LADDER.find((t) => t.value === value) : undefined;
  return rung ? rung.name : '—';
}
