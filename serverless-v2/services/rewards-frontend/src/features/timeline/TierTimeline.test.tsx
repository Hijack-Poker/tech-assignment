import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, it, expect } from 'vitest';
import { store } from '../../store';
import TierTimeline from './TierTimeline';

describe('TierTimeline', () => {
  it('renders the timeline heading', () => {
    render(
      <Provider store={store}>
        <TierTimeline />
      </Provider>,
    );
    expect(screen.getByText('Tier Timeline')).toBeInTheDocument();
  });
});
