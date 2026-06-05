import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, it, expect } from 'vitest';
import { store } from '../../store';
import NotificationBell from './NotificationBell';

function renderBell(count = 3) {
  return render(
    <Provider store={store}>
      <NotificationBell unreadCount={count} />
    </Provider>,
  );
}

describe('NotificationBell', () => {
  it('renders the unread count in the badge', () => {
    renderBell(3);
    expect(screen.getByLabelText('notifications')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('toggles the popover open and closes it via the scrim', () => {
    renderBell();
    expect(screen.queryByRole('menu', { name: 'notifications list' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('notifications'));
    expect(screen.getByRole('menu', { name: 'notifications list' })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('notif-scrim'));
    expect(screen.queryByRole('menu', { name: 'notifications list' })).not.toBeInTheDocument();
  });
});
