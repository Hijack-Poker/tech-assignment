/**
 * Single source of truth for rewards domain constants (spec FR-002, FR-007, FR-018).
 * Keep all tunable rules here — no copy-pasting thresholds/multipliers elsewhere.
 */

export interface TierDef {
  value: number; // 1..4
  name: string;
  threshold: number; // monthly points required to reach this tier
  multiplier: number;
}

export const TIERS: TierDef[] = [
  { value: 1, name: 'Bronze', threshold: 0, multiplier: 1.0 },
  { value: 2, name: 'Silver', threshold: 500, multiplier: 1.25 },
  { value: 3, name: 'Gold', threshold: 2000, multiplier: 1.5 },
  { value: 4, name: 'Platinum', threshold: 10000, multiplier: 2.0 },
];

export const MIN_TIER = 1;
export const MAX_TIER = 4;

/**
 * Stakes → base points via contiguous lower-bound bands (spec FR-002, remediation F1).
 * Evaluated high→low; first match wins. No gaps; bigBlind <= 0 is invalid.
 */
export const STAKES_BANDS: { minBigBlind: number; basePoints: number }[] = [
  { minBigBlind: 10.0, basePoints: 10 },
  { minBigBlind: 2.0, basePoints: 5 },
  { minBigBlind: 0.5, basePoints: 2 },
  { minBigBlind: 0.0000001, basePoints: 1 },
];

/** Lifetime-points milestones; each fires once (spec FR-018, Assumptions). */
export const MILESTONES: number[] = [500, 1000, 2500, 5000];

export const TABLES = {
  players: process.env.REWARDS_PLAYERS_TABLE || 'rewards-players',
  transactions: process.env.REWARDS_TRANSACTIONS_TABLE || 'rewards-transactions',
  leaderboard: process.env.REWARDS_LEADERBOARD_TABLE || 'rewards-leaderboard',
  notifications: process.env.REWARDS_NOTIFICATIONS_TABLE || 'rewards-notifications',
};
