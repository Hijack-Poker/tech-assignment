import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import SummaryCard from './SummaryCard';

describe('SummaryCard', () => {
  it('shows tier name, multiplier, monthly points and points-to-next', () => {
    render(
      <SummaryCard
        summary={{
          tier: { value: 3, name: 'Gold', multiplier: 1.5 },
          monthlyPoints: 2450,
          pointsToNextTier: 7550,
          progressPct: 24.5,
        }}
      />,
    );
    expect(screen.getByText('Gold Tier')).toBeInTheDocument();
    expect(screen.getByText('1.5× points')).toBeInTheDocument();
    expect(screen.getByLabelText('monthly points')).toHaveTextContent('2,450');
    expect(screen.getByText(/7,550 points to next tier/)).toBeInTheDocument();
  });

  it('shows a top-tier message when at the max tier', () => {
    render(
      <SummaryCard
        summary={{
          tier: { value: 4, name: 'Platinum', multiplier: 2 },
          monthlyPoints: 15000,
          pointsToNextTier: 0,
          progressPct: 100,
        }}
      />,
    );
    expect(screen.getByText(/Top tier reached/)).toBeInTheDocument();
  });
});
