/**
 * Pure, UTC-based streak calculations (spec FR-001–FR-005, FR-024).
 * Deterministic and unit-tested — no side effects.
 */
import { MILESTONES } from './streaks.config';

const MS_PER_DAY = 86_400_000;

/** UTC day key YYYY-MM-DD. */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** UTC month key YYYY-MM. */
export function monthOf(date: Date): string {
  return date.toISOString().slice(0, 7);
}

function keyToMs(key: string): number {
  return Date.parse(`${key}T00:00:00.000Z`);
}

/** Whole UTC days from aKey to bKey (bKey - aKey); negative if bKey precedes aKey. */
export function daysBetween(aKey: string, bKey: string): number {
  return Math.round((keyToMs(bKey) - keyToMs(aKey)) / MS_PER_DAY);
}

/** Add n days to a day key. */
export function addDays(key: string, n: number): string {
  return new Date(keyToMs(key) + n * MS_PER_DAY).toISOString().slice(0, 10);
}

/** The day keys strictly between aKey and bKey (the missed days when gap > 1). */
export function missedDaysBetween(aKey: string, bKey: string): string[] {
  const gap = daysBetween(aKey, bKey);
  const out: string[] = [];
  for (let i = 1; i < gap; i++) out.push(addDays(aKey, i));
  return out;
}

export interface StreakTransition {
  streak: number;
  sameDay: boolean; // todayKey === lastKey → idempotent no-op
  usedFreeze: boolean; // a freeze preserved a single missed day
  broken: boolean; // streak reset
  missedDays: string[]; // missed days (for backfill / freeze history)
}

/**
 * Compute the next value of a streak given the last activity day and today (FR-001–005).
 * A single missed day (gap == 2) is preserved iff a freeze is available.
 */
export function nextStreak(
  prev: number,
  lastKey: string | null | undefined,
  todayKey: string,
  freezeAvailable: boolean,
): StreakTransition {
  if (!lastKey) {
    return { streak: 1, sameDay: false, usedFreeze: false, broken: false, missedDays: [] };
  }
  if (lastKey === todayKey) {
    return { streak: prev, sameDay: true, usedFreeze: false, broken: false, missedDays: [] };
  }
  const gap = daysBetween(lastKey, todayKey);
  const missedDays = missedDaysBetween(lastKey, todayKey);
  if (gap === 1) {
    return { streak: prev + 1, sameDay: false, usedFreeze: false, broken: false, missedDays: [] };
  }
  if (gap === 2 && freezeAvailable) {
    return { streak: prev + 1, sameDay: false, usedFreeze: true, broken: false, missedDays };
  }
  // gap >= 2 without (sufficient) freeze, or gap > 2 → reset.
  return { streak: 1, sameDay: false, usedFreeze: false, broken: true, missedDays };
}

/** The milestone hit when a streak reaches exactly a milestone value, else null (FR-007). */
export function milestoneHit(streak: number): number | null {
  return (MILESTONES as readonly number[]).includes(streak) ? streak : null;
}

/** Days remaining to the next milestone above `streak`, or null past the last one (FR-018). */
export function nextMilestone(streak: number): { days: number; daysRemaining: number } | null {
  const next = (MILESTONES as readonly number[]).find((m) => m > streak);
  return next ? { days: next, daysRemaining: next - streak } : null;
}
