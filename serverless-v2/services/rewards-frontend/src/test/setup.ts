import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Stub fetch so RTK Query hooks resolve to empty payloads in jsdom (no real network).
global.fetch = vi.fn(
  async () =>
    new Response(JSON.stringify({ data: [], meta: { unreadCount: 0, total: 0 } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
) as unknown as typeof fetch;
