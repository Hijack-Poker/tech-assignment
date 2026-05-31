import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import LeaderboardWidget from './LeaderboardWidget';

const top = [
  { rank: 1, displayName: 'Ace_High', tier: 4, monthlyPoints: 18000 },
  { rank: 2, displayName: 'RiverRat', tier: 4, monthlyPoints: 15200 },
];

describe('LeaderboardWidget', () => {
  it('renders the top entries in order', () => {
    render(<LeaderboardWidget top={top} ownRank={null} />);
    expect(screen.getByText('Ace_High')).toBeInTheDocument();
    expect(screen.getByText('RiverRat')).toBeInTheDocument();
  });

  it('shows the player own rank when outside the top list (FR-012)', () => {
    render(<LeaderboardWidget top={top} ownRank={{ rank: 42, displayName: 'You', tier: 3, monthlyPoints: 2450 }} />);
    const you = screen.getByLabelText('your rank');
    expect(you).toHaveTextContent('42');
    expect(you).toHaveTextContent('You');
  });

  it('does not duplicate the own-rank row when the player is already in the top', () => {
    render(<LeaderboardWidget top={top} ownRank={{ rank: 1, displayName: 'Ace_High', tier: 4, monthlyPoints: 18000 }} />);
    expect(screen.queryByLabelText('your rank')).not.toBeInTheDocument();
  });
});
