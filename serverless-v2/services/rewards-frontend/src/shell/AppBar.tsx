import type { ReactNode } from 'react';
import { Box, Stack, Typography, ToggleButtonGroup, ToggleButton } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import { neon } from '../theme/neonTokens';
import { BrandMark } from './BrandMark';
import NotificationBell from '../features/notifications/NotificationBell';

export type AppView = 'rewards' | 'streaks';

interface Props {
  active: AppView;
  playerId: string;
  unreadCount: number;
  onNavigate: (view: AppView) => void;
  primaryAction: ReactNode;
}

const TITLES: Record<AppView, string> = {
  rewards: 'Rewards Dashboard',
  streaks: 'Streaks',
};

/**
 * Shared app bar: brand + title, segmented Rewards/Streaks control, notification
 * bell, and a contextual primary-action slot. Presentational — navigation is
 * delegated to `onNavigate` so the page can drive routing.
 */
export function AppBar({ active, playerId, unreadCount, onNavigate, primaryAction }: Props) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      gap={2}
      mb="22px"
    >
      <Stack direction="row" alignItems="center" gap={1.5}>
        <BrandMark />
        <Box>
          <Typography
            component="h1"
            sx={{ fontFamily: neon.fontDisplay, fontWeight: 700, fontSize: 25, lineHeight: 1.1 }}
          >
            {TITLES[active]}
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: neon.inkMute }}>
            Hijack Poker · signed in as{' '}
            <Box component="span" sx={{ color: neon.accent, fontWeight: 600 }}>
              {playerId}
            </Box>
          </Typography>
        </Box>
      </Stack>

      <Stack direction="row" alignItems="center" gap={1.5}>
        <ToggleButtonGroup
          exclusive
          value={active}
          onChange={(_e, v: AppView | null) => v && v !== active && onNavigate(v)}
          aria-label="screen navigation"
          sx={{
            backgroundColor: neon.surface,
            border: `1px solid ${neon.line}`,
            borderRadius: '12px',
            p: '4px',
            '& .MuiToggleButton-root': {
              border: 0,
              borderRadius: '9px !important',
              px: 2,
              py: 1,
              color: neon.inkMute,
              fontSize: 13,
              fontWeight: 600,
              gap: 0.75,
              '&:hover': { backgroundColor: neon.surface2, color: neon.inkSoft },
              '&.Mui-selected': {
                background: neon.accentGradient,
                color: neon.bg0,
                boxShadow: `0 6px 18px -8px ${neon.accentGlow}`,
                '&:hover': { background: neon.accentGradient },
              },
            },
          }}
        >
          <ToggleButton value="rewards" aria-label="Rewards">
            <EmojiEventsIcon sx={{ fontSize: 16 }} /> Rewards
          </ToggleButton>
          <ToggleButton value="streaks" aria-label="Streaks">
            <LocalFireDepartmentIcon sx={{ fontSize: 16 }} /> Streaks
          </ToggleButton>
        </ToggleButtonGroup>

        <NotificationBell unreadCount={unreadCount} />
        {primaryAction}
      </Stack>
    </Stack>
  );
}

export default AppBar;
