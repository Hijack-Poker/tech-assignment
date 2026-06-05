import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { rewardsApi } from '../../api/rewardsApi';
import ActivityHeatmap from './ActivityHeatmap';

function todayISO(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

const TODAY = todayISO();
const FIRST = `${TODAY.slice(0, 7)}-01`;

function mockFetch() {
  const days = [
    { date: FIRST, activity: 'played', loginStreak: 1, playStreak: 1 },
    { date: `${TODAY.slice(0, 7)}-02`, activity: 'login_only', loginStreak: 2, playStreak: 1 },
    { date: `${TODAY.slice(0, 7)}-03`, activity: 'freeze', loginStreak: 3, playStreak: 1 },
    { date: TODAY, activity: 'broken', loginStreak: 0, playStreak: 0 },
  ];
  return vi.fn(
    async () =>
      new Response(JSON.stringify({ data: { month: 'Test Month', days } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  ) as unknown as typeof fetch;
}

function renderHeatmap() {
  const store = configureStore({
    reducer: { [rewardsApi.reducerPath]: rewardsApi.reducer },
    middleware: (g) => g().concat(rewardsApi.middleware),
  });
  return render(
    <Provider store={store}>
      <ActivityHeatmap />
    </Provider>,
  );
}

describe('ActivityHeatmap', () => {
  beforeEach(() => {
    global.fetch = mockFetch();
  });
  afterEach(() => vi.restoreAllMocks());

  it('renders each day at its activity level and marks today', async () => {
    const { container } = renderHeatmap();
    await waitFor(() => expect(screen.getByLabelText('activity heat map')).toBeInTheDocument());

    expect(container.querySelector('[data-activity="played"]')).toBeTruthy();
    expect(container.querySelector('[data-activity="login_only"]')).toBeTruthy();
    expect(container.querySelector('[data-activity="freeze"]')).toBeTruthy();
    // today cell carries the today marker
    expect(container.querySelector('[data-today]')).toBeTruthy();
  });

  it('renders the legend', async () => {
    renderHeatmap();
    await waitFor(() => expect(screen.getByText('Streak broken')).toBeInTheDocument());
    expect(screen.getByText('Played')).toBeInTheDocument();
  });
});
