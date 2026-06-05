import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import TierHero from './TierHero';

const summary = {
  tier: { value: 2, name: 'Silver', multiplier: 1.25 },
  monthlyPoints: 1125,
  pointsToNextTier: 875,
  progressPct: 56.25,
};

describe('TierHero', () => {
  it('shows tier name, multiplier, count-up headline and stat tiles', () => {
    render(<TierHero summary={summary} rank={49} />);
    expect(screen.getByText('Silver Tier')).toBeInTheDocument();
    expect(screen.getByLabelText('monthly points')).toHaveTextContent('1,125');
    expect(screen.getByText('#49')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'tier progress' })).toHaveAttribute('aria-valuenow', '56');
    // Next tier above Silver is Gold (from the real 4-tier ladder)
    expect(screen.getByText('Gold')).toBeInTheDocument();
  });

  it('renders an em-dash for rank when the player is unranked', () => {
    render(<TierHero summary={summary} rank={null} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('shows a top-tier message at the max tier', () => {
    render(
      <TierHero
        summary={{
          tier: { value: 4, name: 'Platinum', multiplier: 2 },
          monthlyPoints: 15000,
          pointsToNextTier: 0,
          progressPct: 100,
        }}
        rank={1}
      />,
    );
    expect(screen.getByText(/Top tier reached/)).toBeInTheDocument();
  });
});
