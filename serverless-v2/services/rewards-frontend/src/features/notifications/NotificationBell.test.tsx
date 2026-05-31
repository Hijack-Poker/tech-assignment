import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, it, expect } from 'vitest';
import { store } from '../../store';
import NotificationBell from './NotificationBell';

describe('NotificationBell', () => {
  it('renders the unread count in the badge', () => {
    render(
      <Provider store={store}>
        <NotificationBell unreadCount={3} />
      </Provider>,
    );
    expect(screen.getByLabelText('notifications')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});
