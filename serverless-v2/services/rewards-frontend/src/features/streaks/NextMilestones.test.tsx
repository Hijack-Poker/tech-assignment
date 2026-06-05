import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import NextMilestones from './NextMilestones';
import type { StreakState } from '../../api/types';

const base: StreakState = {
  loginStreak: 3,
  playStreak: 7,
  bestLoginStreak: 3,
  bestPlayStreak: 7,
  freezesAvailable: 3,
  nextLoginMilestone: { days: 7, reward: 150, daysRemaining: 4 },
  nextPlayMilestone: { days: 14, reward: 800, daysRemaining: 7 },
  lastLoginDate: '2026-06-04',
  lastPlayDate: '2026-06-02',
};

describe('NextMilestones', () => {
  it('renders progress and remaining days for each milestone', () => {
    render(<NextMilestones state={base} />);
    // Login: current 3 of 7 → ~43%
    const login = screen.getByRole('progressbar', { name: 'Login milestone progress' });
    expect(login).toHaveAttribute('aria-valuenow', '43');
    expect(screen.getByText(/4 days to go/)).toBeInTheDocument();
    // Play: current 7 of 14 → 50%
    const play = screen.getByRole('progressbar', { name: 'Play milestone progress' });
    expect(play).toHaveAttribute('aria-valuenow', '50');
  });

  it('shows a maxed message when a milestone is null', () => {
    render(<NextMilestones state={{ ...base, nextLoginMilestone: null }} />);
    expect(screen.getByText(/Login: all milestones reached/)).toBeInTheDocument();
  });
});
