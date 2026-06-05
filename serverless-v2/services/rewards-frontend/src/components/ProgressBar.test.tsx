import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ProgressBar from './ProgressBar';

describe('ProgressBar', () => {
  it('exposes the clamped value via aria attributes', () => {
    render(<ProgressBar pct={42} ariaLabel="tier progress" />);
    const bar = screen.getByRole('progressbar', { name: 'tier progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '42');
  });

  it('clamps values above 100', () => {
    render(<ProgressBar pct={250} ariaLabel="over" />);
    expect(screen.getByRole('progressbar', { name: 'over' })).toHaveAttribute('aria-valuenow', '100');
  });

  it('clamps negative values to 0', () => {
    render(<ProgressBar pct={-10} ariaLabel="under" />);
    expect(screen.getByRole('progressbar', { name: 'under' })).toHaveAttribute('aria-valuenow', '0');
  });
});
