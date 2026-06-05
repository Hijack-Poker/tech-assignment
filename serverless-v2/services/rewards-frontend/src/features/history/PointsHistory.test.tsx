import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { rewardsApi } from '../../api/rewardsApi';
import PointsHistory from './PointsHistory';

const TOTAL = 62;

/** Fetch mock that returns a page of synthetic history rows honoring limit/offset. */
function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    // fetchBaseQuery passes a Request object — read its .url, not String(input).
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
    const params = new URL(url, 'http://x').searchParams;
    const limit = Number(params.get('limit') ?? 10);
    const offset = Number(params.get('offset') ?? 0);
    const count = Math.max(0, Math.min(limit, TOTAL - offset));
    const rows = Array.from({ length: count }, (_, i) => ({
      timestamp: offset + i,
      date: '2026-06-02',
      type: 'gameplay',
      tableStakes: '5/10',
      basePoints: 10,
      multiplier: 1.25,
      earnedPoints: 12.5,
    }));
    return new Response(JSON.stringify({ data: rows, meta: { limit, offset, total: TOTAL } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as unknown as typeof fetch;
}

function renderWithStore() {
  const store = configureStore({
    reducer: { [rewardsApi.reducerPath]: rewardsApi.reducer },
    middleware: (gdm) => gdm().concat(rewardsApi.middleware),
  });
  return render(
    <Provider store={store}>
      <PointsHistory />
    </Provider>,
  );
}

describe('PointsHistory', () => {
  beforeEach(() => {
    global.fetch = mockFetch();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the first page range and disables prev at the start', async () => {
    renderWithStore();
    await waitFor(() => expect(screen.getByLabelText('page range')).toHaveTextContent('1–10 of 62'));
    expect(screen.getByLabelText('previous page')).toBeDisabled();
    expect(screen.getByLabelText('next page')).not.toBeDisabled();
  });

  it('advances to the next page and updates the range label', async () => {
    renderWithStore();
    await waitFor(() => expect(screen.getByLabelText('page range')).toHaveTextContent('1–10 of 62'));
    fireEvent.click(screen.getByLabelText('next page'));
    await waitFor(() => expect(screen.getByLabelText('page range')).toHaveTextContent('11–20 of 62'));
    expect(screen.getByLabelText('previous page')).not.toBeDisabled();
  });

  it('resets to the first page when rows-per-page changes', async () => {
    const user = userEvent.setup();
    renderWithStore();
    await waitFor(() => expect(screen.getByLabelText('page range')).toHaveTextContent('1–10 of 62'));
    await user.click(screen.getByLabelText('next page'));
    await waitFor(() => expect(screen.getByLabelText('page range')).toHaveTextContent('11–20 of 62'));

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));
    await waitFor(() => expect(screen.getByLabelText('page range')).toHaveTextContent('1–25 of 62'));
  });
});
