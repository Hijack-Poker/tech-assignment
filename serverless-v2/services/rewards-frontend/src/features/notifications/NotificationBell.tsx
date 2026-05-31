import { useState } from 'react';
import {
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Typography,
  Box,
  ListItemText,
  Divider,
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useGetNotificationsQuery, useDismissNotificationMutation } from '../../api/rewardsApi';

interface Props {
  unreadCount: number;
}

/** Notification bell with unread badge + dismissable list (FR-019/020). */
export function NotificationBell({ unreadCount }: Props) {
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const open = Boolean(anchor);
  const { data } = useGetNotificationsQuery({ unread: false }, { skip: !open });
  const [dismiss] = useDismissNotificationMutation();

  return (
    <>
      <IconButton color="inherit" onClick={(e) => setAnchor(e.currentTarget)} aria-label="notifications">
        <Badge badgeContent={unreadCount} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>
      <Menu anchorEl={anchor} open={open} onClose={() => setAnchor(null)}>
        <Box px={2} py={1}>
          <Typography variant="subtitle2" fontWeight={700}>
            Notifications
          </Typography>
        </Box>
        <Divider />
        {(!data || data.items.length === 0) && (
          <MenuItem disabled>
            <Typography color="text.secondary">No notifications</Typography>
          </MenuItem>
        )}
        {data?.items.map((n) => (
          <MenuItem
            key={n.notificationId}
            onClick={() => dismiss(n.notificationId)}
            sx={{ opacity: n.dismissed ? 0.5 : 1, whiteSpace: 'normal', maxWidth: 320 }}
          >
            <ListItemText
              primary={n.title}
              secondary={n.description}
              primaryTypographyProps={{ fontWeight: n.dismissed ? 400 : 700 }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export default NotificationBell;
