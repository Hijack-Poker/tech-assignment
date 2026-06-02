import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, it, expect } from 'vitest';
import { store } from '../../store';
import CalendarHeatMap from './CalendarHeatMap';

describe('CalendarHeatMap', () => {
  it('renders the heat-map container and legend', () => {
    render(
      <Provider store={store}>
        <CalendarHeatMap />
      </Provider>,
    );
    expect(screen.getByLabelText('activity heat map')).toBeInTheDocument();
    expect(screen.getByText('Streak broken')).toBeInTheDocument();
  });
});
