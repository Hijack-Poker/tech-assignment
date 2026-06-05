import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore, createSlice } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { rewardsApi } from '../api/rewardsApi';
import Streaks from './Streaks';

// Minimal auth slice mirroring store.ts so the page sees a signed-in player.
const authSlice = createSlice({
  name: 'auth',
  initialState: { playerId: 'p1-test', isAuthenticated: true },
  reducers: {},
});

const STREAK = {
  loginStreak: 3,
  playStreak: 7,
  bestLoginStreak: 3,
  bestPlayStreak: 7,
  freezesAvailable: 3,
  nextLoginMilestone: { days: 7, reward: 150, daysRemaining: 4 },
  nextPlayMilestone: { days: 14, reward: 800, daysRemaining: 7 },
  lastLoginDate: '2026-06-03',
  lastPlayDate: '2026-06-02',
};

let checkInCalls = 0;

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
    const method =
      init?.method ??
      (typeof input !== 'string' && !(input instanceof URL) ? (input as Request).method : 'GET');
    const json = (data: unknown, meta?: unknown) =>
      new Response(JSON.stringify(meta ? { data, meta } : { data }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

    if (url.includes('/streaks/check-in') && method === 'POST') {
      checkInCalls += 1;
      if (checkInCalls === 1) {
        return json({
          loginStreak: 4,
          playStreak: 7,
          changed: true,
          freezeConsumed: false,
          rewardsEarned: [{ type: 'login_milestone', milestone: 3, points: 50 }],
        });
      }
      return json({
        loginStreak: 4,
        playStreak: 7,
        changed: false,
        freezeConsumed: false,
        rewardsEarned: [],
      });
    }
    if (url.includes('/player/streaks/calendar')) return json({ month: 'June 2026', days: [] });
    if (url.includes('/player/streaks/rewards')) return json([]);
    if (url.includes('/player/streaks/freezes'))
      return json({ freezesAvailable: 3, freezesUsedThisMonth: 0, history: [] });
    if (url.includes('/player/streaks')) return json(STREAK);
    if (url.includes('/dashboard/summary'))
      return json({
        summary: {
          tier: { value: 2, name: 'Silver', multiplier: 1.25 },
          monthlyPoints: 1125,
          pointsToNextTier: 875,
          progressPct: 56,
        },
        leaderboardTop: [],
        ownRank: null,
        unreadNotifications: 0,
      });
    return json([], { total: 0, unreadCount: 0 });
  }) as unknown as typeof fetch;
}

function renderStreaks() {
  const store = configureStore({
    reducer: { auth: authSlice.reducer, [rewardsApi.reducerPath]: rewardsApi.reducer },
    middleware: (g) => g().concat(rewardsApi.middleware),
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/streaks']}>
        <Streaks />
      </MemoryRouter>
    </Provider>,
  );
}

describe('Streaks check-in', () => {
  beforeEach(() => {
    checkInCalls = 0;
    global.fetch = mockFetch();
  });
  afterEach(() => vi.restoreAllMocks());

  it('first check-in shows success and switches the action label', async () => {
    const user = userEvent.setup();
    renderStreaks();
    await waitFor(() => expect(screen.getByLabelText('Login streak')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /daily check-in/i }));
    await waitFor(() => expect(screen.getByText(/Checked in! Login streak 4/)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /checked in/i })).toBeInTheDocument();
    expect(checkInCalls).toBe(1);
  });

  it('a second same-day check-in shows "already checked in" without double-counting', async () => {
    const user = userEvent.setup();
    renderStreaks();
    await waitFor(() => expect(screen.getByLabelText('Login streak')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /daily check-in/i }));
    await waitFor(() => expect(screen.getByText(/Checked in! Login streak 4/)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /checked in/i }));
    await waitFor(() => expect(screen.getByText(/Already checked in today/)).toBeInTheDocument());
    expect(checkInCalls).toBe(2);
  });
});
