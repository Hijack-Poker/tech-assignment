import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import TierLadder from './TierLadder';

describe('TierLadder', () => {
  it('renders the four real tiers and never a Diamond tier', () => {
    render(<TierLadder tierValue={2} monthlyPoints={1125} />);
    const ladder = screen.getByLabelText('tier ladder');
    expect(ladder).toHaveTextContent('Bronze');
    expect(ladder).toHaveTextContent('Silver');
    expect(ladder).toHaveTextContent('Gold');
    expect(ladder).toHaveTextContent('Platinum');
    expect(ladder).not.toHaveTextContent('Diamond');
  });

  it('marks exactly one rung as current, with lower completed and higher locked', () => {
    const { container } = render(<TierLadder tierValue={2} monthlyPoints={1125} />);
    expect(container.querySelectorAll('[data-state="current"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-state="completed"]')).toHaveLength(1); // Bronze
    expect(container.querySelectorAll('[data-state="locked"]')).toHaveLength(2); // Gold, Platinum
  });
});
