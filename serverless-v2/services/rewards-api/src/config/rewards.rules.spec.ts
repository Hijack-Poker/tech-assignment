import {
  basePointsForBigBlind,
  tierForMonthlyPoints,
  floorTierAfterReset,
  earnedPoints,
  multiplierForTier,
  nextTier,
  monthKey,
  milestonesCrossed,
} from './rewards.rules';

describe('basePointsForBigBlind (FR-002 contiguous bands)', () => {
  it.each([
    [0.1, 1],
    [0.25, 1],
    [0.49, 1],
    [0.5, 2],
    [1.0, 2],
    [1.99, 2],
    [2.0, 5],
    [5.0, 5],
    [9.99, 5],
    [10.0, 10],
    [100.0, 10],
  ])('bigBlind %p → %p base points', (bb, expected) => {
    expect(basePointsForBigBlind(bb)).toBe(expected);
  });

  it('rejects non-positive big blind', () => {
    expect(() => basePointsForBigBlind(0)).toThrow();
    expect(() => basePointsForBigBlind(-1)).toThrow();
  });
});

describe('tierForMonthlyPoints (FR-007 thresholds)', () => {
  it.each([
    [0, 1],
    [499, 1],
    [500, 2],
    [1999, 2],
    [2000, 3],
    [9999, 3],
    [10000, 4],
    [50000, 4],
  ])('%p monthly points → tier %p', (pts, tier) => {
    expect(tierForMonthlyPoints(pts).value).toBe(tier);
  });
});

describe('earnedPoints (FR-003) and multipliers', () => {
  it('applies tier multiplier, allowing fractional results', () => {
    expect(earnedPoints(5, multiplierForTier(1))).toBe(5); // Bronze 1.0
    expect(earnedPoints(1, multiplierForTier(2))).toBe(1.25); // Silver
    expect(earnedPoints(5, multiplierForTier(3))).toBe(7.5); // Gold
    expect(earnedPoints(10, multiplierForTier(4))).toBe(20); // Platinum
  });
});

describe('floorTierAfterReset (FR-009 one-tier-drop floor)', () => {
  it.each([
    [1, 1],
    [2, 1],
    [3, 2],
    [4, 3],
  ])('peak tier %p → floor %p', (peak, floor) => {
    expect(floorTierAfterReset(peak)).toBe(floor);
  });
});

describe('nextTier', () => {
  it('returns the next tier or null at Platinum', () => {
    expect(nextTier(1)?.value).toBe(2);
    expect(nextTier(3)?.value).toBe(4);
    expect(nextTier(4)).toBeNull();
  });
});

describe('monthKey (UTC)', () => {
  it('formats YYYY-MM in UTC', () => {
    expect(monthKey(new Date('2026-05-30T23:59:59.000Z'))).toBe('2026-05');
    expect(monthKey(new Date('2026-01-01T00:00:00.000Z'))).toBe('2026-01');
  });
});

describe('milestonesCrossed (FR-018)', () => {
  it('returns only milestones newly crossed', () => {
    expect(milestonesCrossed(0, 600)).toEqual([500]);
    expect(milestonesCrossed(400, 2600)).toEqual([500, 1000, 2500]);
    expect(milestonesCrossed(500, 999)).toEqual([]);
    expect(milestonesCrossed(5000, 6000)).toEqual([]);
  });
});
