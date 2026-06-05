import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Leaderboard from './Leaderboard';

const top = [
  { rank: 1, displayName: 'Ace_High', tier: 4, monthlyPoints: 18000 },
  { rank: 2, displayName: 'RiverRat', tier: 4, monthlyPoints: 15200 },
  { rank: 3, displayName: 'Bluffer', tier: 3, monthlyPoints: 14000 },
  { rank: 4, displayName: 'TightPlay', tier: 3, monthlyPoints: 12000 },
];

describe('Leaderboard', () => {
  it('renders the top entries in order', () => {
    render(<Leaderboard top={top} ownRank={null} />);
    expect(screen.getByText('Ace_High')).toBeInTheDocument();
    expect(screen.getByText('TightPlay')).toBeInTheDocument();
  });

  it('pins the player own row when outside the top list (FR-006)', () => {
    render(
      <Leaderboard top={top} ownRank={{ rank: 49, displayName: 'You', tier: 2, monthlyPoints: 1125 }} />,
    );
    const you = screen.getByLabelText('your rank');
    expect(you).toHaveTextContent('49');
    expect(you).toHaveTextContent('You');
    expect(you).toHaveTextContent('1,125');
  });

  it('does not duplicate the own-rank row when already in the top', () => {
    render(
      <Leaderboard top={top} ownRank={{ rank: 1, displayName: 'Ace_High', tier: 4, monthlyPoints: 18000 }} />,
    );
    expect(screen.queryByLabelText('your rank')).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no ranked players', () => {
    render(<Leaderboard top={[]} ownRank={null} />);
    expect(screen.getByText(/No ranked players yet/)).toBeInTheDocument();
  });
});
