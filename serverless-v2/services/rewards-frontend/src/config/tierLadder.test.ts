import { describe, it, expect } from 'vitest';
import { TIER_LADDER, rungState, ladderTrackFillPct } from './tierLadder';

// Track-relative center (%) of rung i, mirroring ladderTrackFillPct geometry.
const n = TIER_LADDER.length;
const inset = 8;
const rungPos = (i: number) => (((i + 0.5) / n) * 100 - inset) / (100 - inset * 2) * 100;

describe('tierLadder', () => {
  it('classifies rung state relative to the current tier', () => {
    expect(rungState(1, 3)).toBe('completed');
    expect(rungState(3, 3)).toBe('current');
    expect(rungState(4, 3)).toBe('locked');
  });

  it('fills the track at least to the current tier node and not past the next', () => {
    // Gold (value 3) at 4143 pts: must reach the Gold node, stay below Platinum.
    const fill = ladderTrackFillPct(3, 4143);
    expect(fill).toBeGreaterThanOrEqual(rungPos(2)); // Gold node
    expect(fill).toBeLessThan(rungPos(3)); // Platinum node
  });

  it('lands exactly on the first node for a fresh Bronze player', () => {
    expect(ladderTrackFillPct(1, 0)).toBeCloseTo(rungPos(0), 5);
  });

  it('fills to the last node at the top tier', () => {
    expect(ladderTrackFillPct(4, 15000)).toBeCloseTo(rungPos(3), 5);
  });
});
