import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  Envelope,
  EnvelopeWithMeta,
  DashboardSummary,
  HistoryRow,
  HistoryMeta,
  TimelineEntry,
  NotificationItem,
  NotificationsMeta,
  StreakState,
  StreakActionResult,
  StreakCalendar,
  StreakReward,
  FreezeInfo,
} from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/** RTK Query slice — single typed gateway to the rewards API (T017). */
export const rewardsApi = createApi({
  reducerPath: 'rewardsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_URL}/api/v1`,
    prepareHeaders: (headers) => {
      const playerId = localStorage.getItem('playerId');
      if (playerId) headers.set('X-Player-Id', playerId);
      return headers;
    },
  }),
  tagTypes: ['Dashboard', 'Notifications', 'Streaks'],
  endpoints: (builder) => ({
    getDashboard: builder.query<DashboardSummary, void>({
      query: () => '/dashboard/summary',
      transformResponse: (r: Envelope<DashboardSummary>) => r.data,
      providesTags: ['Dashboard', 'Notifications'],
    }),
    getHistory: builder.query<{ rows: HistoryRow[]; meta: HistoryMeta }, { limit: number; offset: number }>({
      query: ({ limit, offset }) => `/player/rewards/history?limit=${limit}&offset=${offset}`,
      transformResponse: (r: EnvelopeWithMeta<HistoryRow[], HistoryMeta>) => ({ rows: r.data, meta: r.meta }),
    }),
    getTimeline: builder.query<TimelineEntry[], void>({
      query: () => '/player/rewards/timeline',
      transformResponse: (r: Envelope<TimelineEntry[]>) => r.data,
    }),
    getNotifications: builder.query<{ items: NotificationItem[]; meta: NotificationsMeta }, { unread: boolean }>({
      query: ({ unread }) => `/player/notifications?unread=${unread}`,
      transformResponse: (r: EnvelopeWithMeta<NotificationItem[], NotificationsMeta>) => ({ items: r.data, meta: r.meta }),
      providesTags: ['Notifications'],
    }),
    dismissNotification: builder.mutation<{ unreadCount: number }, string>({
      query: (id) => ({ url: `/player/notifications/${id}/dismiss`, method: 'PATCH' }),
      transformResponse: (r: Envelope<{ unreadCount: number }>) => r.data,
      invalidatesTags: ['Notifications', 'Dashboard'],
    }),

    // --- Daily Streaks ---
    getStreaks: builder.query<StreakState, void>({
      query: () => '/player/streaks',
      transformResponse: (r: Envelope<StreakState>) => r.data,
      providesTags: ['Streaks'],
    }),
    checkIn: builder.mutation<StreakActionResult, void>({
      query: () => ({ url: '/player/streaks/check-in', method: 'POST' }),
      transformResponse: (r: Envelope<StreakActionResult>) => r.data,
      invalidatesTags: ['Streaks', 'Dashboard'],
    }),
    getStreakCalendar: builder.query<StreakCalendar, string | void>({
      query: (month) => `/player/streaks/calendar${month ? `?month=${month}` : ''}`,
      transformResponse: (r: Envelope<StreakCalendar>) => r.data,
      providesTags: ['Streaks'],
    }),
    getStreakRewards: builder.query<StreakReward[], void>({
      query: () => '/player/streaks/rewards',
      transformResponse: (r: Envelope<StreakReward[]>) => r.data,
      providesTags: ['Streaks'],
    }),
    getFreezes: builder.query<FreezeInfo, void>({
      query: () => '/player/streaks/freezes',
      transformResponse: (r: Envelope<FreezeInfo>) => r.data,
      providesTags: ['Streaks'],
    }),
  }),
});

export const {
  useGetDashboardQuery,
  useGetHistoryQuery,
  useGetTimelineQuery,
  useGetNotificationsQuery,
  useDismissNotificationMutation,
  useGetStreaksQuery,
  useCheckInMutation,
  useGetStreakCalendarQuery,
  useGetStreakRewardsQuery,
  useGetFreezesQuery,
} = rewardsApi;
