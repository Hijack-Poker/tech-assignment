import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import StreakSummary from './StreakSummary';
import type { StreakState } from '../../api/types';

const state: StreakState = {
  loginStreak: 12,
  playStreak: 5,
  bestLoginStreak: 45,
  bestPlayStreak: 22,
  freezesAvailable: 2,
  nextLoginMilestone: { days: 14, reward: 400, daysRemaining: 2 },
  nextPlayMilestone: { days: 7, reward: 300, daysRemaining: 2 },
  lastLoginDate: '2026-06-02',
  lastPlayDate: '2026-06-01',
};

describe('StreakSummary', () => {
  it('shows current login/play streaks and bests', () => {
    render(<StreakSummary state={state} />);
    expect(screen.getByLabelText('Login streak')).toHaveTextContent('12');
    expect(screen.getByLabelText('Play streak')).toHaveTextContent('5');
    expect(screen.getByText('best 45')).toBeInTheDocument();
    expect(screen.getByText('best 22')).toBeInTheDocument();
  });
});
