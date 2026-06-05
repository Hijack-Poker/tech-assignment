import { dayKey, monthOf, daysBetween, addDays, missedDaysBetween, nextStreak, milestoneHit, nextMilestone } from './streaks.rules';

describe('date helpers (UTC)', () => {
  it('dayKey/monthOf use UTC boundaries', () => {
    expect(dayKey(new Date('2026-02-20T23:59:59.000Z'))).toBe('2026-02-20');
    expect(dayKey(new Date('2026-02-20T00:00:00.000Z'))).toBe('2026-02-20');
    expect(monthOf(new Date('2026-02-20T12:00:00.000Z'))).toBe('2026-02');
  });

  it('daysBetween / addDays / missedDaysBetween', () => {
    expect(daysBetween('2026-02-20', '2026-02-21')).toBe(1);
    expect(daysBetween('2026-02-20', '2026-02-23')).toBe(3);
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01'); // month rollover
    expect(missedDaysBetween('2026-02-20', '2026-02-23')).toEqual(['2026-02-21', '2026-02-22']);
    expect(missedDaysBetween('2026-02-20', '2026-02-21')).toEqual([]);
  });
});

describe('nextStreak (FR-001..005)', () => {
  it('new player → 1', () => {
    expect(nextStreak(0, null, '2026-02-20', false)).toMatchObject({ streak: 1, broken: false });
  });
  it('same day → idempotent no-op', () => {
    expect(nextStreak(5, '2026-02-20', '2026-02-20', false)).toMatchObject({ streak: 5, sameDay: true });
  });
  it('consecutive day → increment', () => {
    expect(nextStreak(5, '2026-02-19', '2026-02-20', false)).toMatchObject({ streak: 6, broken: false });
  });
  it('one missed day, no freeze → reset with the missed day recorded', () => {
    const t = nextStreak(5, '2026-02-18', '2026-02-20', false);
    expect(t).toMatchObject({ streak: 1, broken: true });
    expect(t.missedDays).toEqual(['2026-02-19']);
  });
  it('one missed day, freeze available → preserved + usedFreeze', () => {
    const t = nextStreak(5, '2026-02-18', '2026-02-20', true);
    expect(t).toMatchObject({ streak: 6, usedFreeze: true, broken: false });
    expect(t.missedDays).toEqual(['2026-02-19']);
  });
  it('two missed days even with freeze → reset (freeze covers one day)', () => {
    const t = nextStreak(5, '2026-02-17', '2026-02-20', true);
    expect(t).toMatchObject({ streak: 1, broken: true });
    expect(t.missedDays).toEqual(['2026-02-18', '2026-02-19']);
  });
});

describe('milestones (FR-007/018)', () => {
  it('milestoneHit only on exact milestone values', () => {
    [3, 7, 14, 30, 60, 90].forEach((m) => expect(milestoneHit(m)).toBe(m));
    [1, 2, 4, 8, 29, 91].forEach((n) => expect(milestoneHit(n)).toBeNull());
  });
  it('nextMilestone returns days remaining or null past 90', () => {
    expect(nextMilestone(5)).toEqual({ days: 7, daysRemaining: 2 });
    expect(nextMilestone(0)).toEqual({ days: 3, daysRemaining: 3 });
    expect(nextMilestone(90)).toBeNull();
  });
});
