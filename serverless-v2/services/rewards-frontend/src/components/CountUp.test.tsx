import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import CountUp from './CountUp';

// jsdom reports no matchMedia match for prefers-reduced-motion: no-preference,
// so CountUp must render its final value synchronously.
describe('CountUp', () => {
  it('renders the final formatted value immediately under reduced motion', () => {
    render(<CountUp value={1125} ariaLabel="monthly points" />);
    expect(screen.getByLabelText('monthly points')).toHaveTextContent('1,125');
  });

  it('uses a custom formatter when provided', () => {
    render(<CountUp value={1.25} format={(n) => `${n.toFixed(2)}×`} ariaLabel="mult" />);
    expect(screen.getByLabelText('mult')).toHaveTextContent('1.25×');
  });
});
