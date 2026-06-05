import { useState } from 'react';
import { IconButton, Badge, Box, Typography, Stack } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import RedeemIcon from '@mui/icons-material/Redeem';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import { neon } from '../../theme/neonTokens';
import { useGetNotificationsQuery, useDismissNotificationMutation } from '../../api/rewardsApi';
import type { NotificationItem } from '../../api/types';

interface Props {
  unreadCount: number;
}

function iconFor(type: NotificationItem['type']) {
  if (type === 'tier_upgrade' || type === 'tier_downgrade')
    return { icon: <EmojiEventsIcon sx={{ fontSize: 18 }} />, tint: neon.accent };
  if (type === 'milestone')
    return { icon: <LocalFireDepartmentIcon sx={{ fontSize: 18 }} />, tint: neon.flame };
  return { icon: <RedeemIcon sx={{ fontSize: 18 }} />, tint: neon.felt };
}

/**
 * Notification bell with unread badge and a 320px popover. A full-viewport
 * transparent scrim closes the popover on any outside click (spec FR-018).
 */
export function NotificationBell({ unreadCount }: Props) {
  const [open, setOpen] = useState(false);
  const { data } = useGetNotificationsQuery({ unread: false }, { skip: !open });
  const [dismiss] = useDismissNotificationMutation();
  const items = data?.items ?? [];

  return (
    <Box sx={{ position: 'relative' }}>
      <IconButton
        onClick={() => setOpen((o) => !o)}
        aria-label="notifications"
        sx={{
          width: 44,
          height: 44,
          backgroundColor: neon.surface,
          border: `1px solid ${neon.line}`,
          borderRadius: '12px',
          color: neon.inkSoft,
          '&:hover': { backgroundColor: neon.surface2 },
        }}
      >
        <Badge
          badgeContent={unreadCount}
          sx={{ '& .MuiBadge-badge': { backgroundColor: neon.crimson, color: '#fff' } }}
        >
          <NotificationsIcon />
        </Badge>
      </IconButton>

      {open && (
        <>
          {/* Transparent full-viewport scrim — closes on outside click. */}
          <Box
            data-testid="notif-scrim"
            onClick={() => setOpen(false)}
            sx={{ position: 'fixed', inset: 0, zIndex: 1200 }}
          />
          <Box
            role="menu"
            aria-label="notifications list"
            sx={{
              position: 'absolute',
              right: 0,
              mt: 1,
              width: 320,
              zIndex: 1300,
              backgroundColor: neon.surface,
              border: `1px solid ${neon.lineStrong}`,
              borderRadius: `${neon.radiusMd}px`,
              boxShadow: neon.shadowPop,
              p: 1.5,
            }}
          >
            <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 700, mb: 1, px: 0.5 }}>
              Notifications
            </Typography>
            {items.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ px: 0.5, py: 1 }}>
                No notifications
              </Typography>
            )}
            <Stack spacing={1}>
              {items.map((n) => {
                const { icon, tint } = iconFor(n.type);
                return (
                  <Stack
                    key={n.notificationId}
                    role="menuitem"
                    direction="row"
                    gap={1.25}
                    onClick={() => dismiss(n.notificationId)}
                    sx={{
                      p: 1,
                      borderRadius: `${neon.radiusSm}px`,
                      cursor: 'pointer',
                      opacity: n.dismissed ? 0.5 : 1,
                      '&:hover': { backgroundColor: neon.surface2 },
                    }}
                  >
                    <Box
                      sx={{
                        flexShrink: 0,
                        width: 32,
                        height: 32,
                        borderRadius: '9px',
                        display: 'grid',
                        placeItems: 'center',
                        color: tint,
                        backgroundColor: `${tint}22`,
                      }}
                    >
                      {icon}
                    </Box>
                    <Box>
                      <Typography variant="body2" fontWeight={700}>
                        {n.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {n.description}
                      </Typography>
                    </Box>
                  </Stack>
                );
              })}
            </Stack>
          </Box>
        </>
      )}
    </Box>
  );
}

export default NotificationBell;
