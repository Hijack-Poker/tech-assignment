import type { StreakActivity } from '../../api/types';

/** Heat-map colors per activity state (FR-017). */
export const ACTIVITY_COLOR: Record<StreakActivity, string> = {
  none: '#21262D', // gray
  login_only: '#9BE9A8', // light green
  played: '#216E39', // dark green
  freeze: '#388BFD', // blue
  broken: '#F85149', // red
};

export const ACTIVITY_LABEL: Record<StreakActivity, string> = {
  none: 'No activity',
  login_only: 'Logged in',
  played: 'Played',
  freeze: 'Freeze used',
  broken: 'Streak broken',
};
