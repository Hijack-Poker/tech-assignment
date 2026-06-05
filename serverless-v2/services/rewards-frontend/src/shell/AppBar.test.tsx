import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, it, expect, vi } from 'vitest';
import { store } from '../store';
import AppBar from './AppBar';

function renderBar(active: 'rewards' | 'streaks', onNavigate = vi.fn()) {
  render(
    <Provider store={store}>
      <AppBar
        active={active}
        playerId="p1-demo"
        unreadCount={3}
        onNavigate={onNavigate}
        primaryAction={<button>{active === 'rewards' ? 'Log out' : 'Daily check-in'}</button>}
      />
    </Provider>,
  );
  return onNavigate;
}

describe('AppBar', () => {
  it('shows the Rewards title and the unread bell badge', () => {
    renderBar('rewards');
    expect(screen.getByRole('heading', { name: 'Rewards Dashboard' })).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });

  it('shows the Streaks title and its primary action', () => {
    renderBar('streaks');
    expect(screen.getByRole('heading', { name: 'Streaks' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Daily check-in' })).toBeInTheDocument();
  });

  it('navigates to the other screen when the inactive segment is clicked', () => {
    const onNavigate = renderBar('rewards');
    fireEvent.click(screen.getByRole('button', { name: 'Streaks' }));
    expect(onNavigate).toHaveBeenCalledWith('streaks');
  });
});
