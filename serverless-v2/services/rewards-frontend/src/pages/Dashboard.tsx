import { Container, Typography, Box, Grid, Button, Alert, CircularProgress, Stack } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { Navigate, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, logout } from '../store';
import { useGetDashboardQuery, rewardsApi } from '../api/rewardsApi';
import SummaryCard from '../features/summary/SummaryCard';
import LeaderboardWidget from '../features/leaderboard/LeaderboardWidget';
import TierTimeline from '../features/timeline/TierTimeline';
import HistoryTable from '../features/history/HistoryTable';
import NotificationBell from '../features/notifications/NotificationBell';

function Dashboard() {
  const playerId = useSelector((s: RootState) => s.auth.playerId);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetDashboardQuery(undefined, { skip: !playerId });

  if (!playerId) return <Navigate to="/login" replace />;

  const handleLogout = () => {
    localStorage.removeItem('playerId');
    dispatch(logout());
    dispatch(rewardsApi.util.resetApiState()); // drop cached data for the previous identity
    navigate('/login');
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <EmojiEventsIcon sx={{ fontSize: 36, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>
              Rewards Dashboard
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Signed in as {playerId}
            </Typography>
          </Box>
        </Box>
        <Stack direction="row" alignItems="center" gap={1}>
          <Button variant="outlined" size="small" onClick={() => navigate('/streaks')}>
            🔥 Streaks
          </Button>
          <NotificationBell unreadCount={data?.unreadNotifications ?? 0} />
          <Button variant="outlined" size="small" onClick={handleLogout}>
            Log out
          </Button>
        </Stack>
      </Stack>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}
      {isError && (
        <Alert severity="error" action={<Button onClick={() => refetch()}>Retry</Button>}>
          Could not load your rewards. Is the API running at the configured URL?
        </Alert>
      )}

      {data && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <SummaryCard summary={data.summary} />
          </Grid>
          <Grid item xs={12} md={5}>
            <LeaderboardWidget top={data.leaderboardTop} ownRank={data.ownRank} />
          </Grid>
          <Grid item xs={12}>
            <TierTimeline />
          </Grid>
          <Grid item xs={12}>
            <HistoryTable />
          </Grid>
        </Grid>
      )}
    </Container>
  );
}

export default Dashboard;
