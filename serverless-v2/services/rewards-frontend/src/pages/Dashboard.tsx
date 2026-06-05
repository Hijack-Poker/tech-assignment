import { Box, Button } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import { Navigate, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, logout } from '../store';
import { useGetDashboardQuery, rewardsApi } from '../api/rewardsApi';
import AppShell from '../shell/AppShell';
import AppBar, { type AppView } from '../shell/AppBar';
import TierHero from '../features/tier/TierHero';
import Leaderboard from '../features/leaderboard/Leaderboard';
import TierLadder from '../features/tier/TierLadder';
import PointsHistory from '../features/history/PointsHistory';
import { LoadingState, ErrorState } from '../components/states';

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

  const onNavigate = (view: AppView) => {
    if (view === 'streaks') navigate('/streaks');
  };

  return (
    <AppShell>
      <AppBar
        active="rewards"
        playerId={playerId}
        unreadCount={data?.unreadNotifications ?? 0}
        onNavigate={onNavigate}
        primaryAction={
          <Button variant="outlined" startIcon={<LogoutIcon />} onClick={handleLogout}>
            Log out
          </Button>
        }
      />

      {isLoading && <LoadingState label="Loading your rewards…" />}
      {isError && (
        <ErrorState message="Could not load your rewards. Is the API running?" onRetry={() => refetch()} />
      )}

      {data && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <Box
            className="neon-rise"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1.32fr 1fr' },
              gap: '22px',
              alignItems: 'start',
            }}
          >
            <TierHero summary={data.summary} rank={data.ownRank?.rank ?? null} />
            <Leaderboard top={data.leaderboardTop} ownRank={data.ownRank} />
          </Box>
          <Box className="neon-rise" sx={{ animationDelay: '0.06s' }}>
            <TierLadder tierValue={data.summary.tier.value} monthlyPoints={data.summary.monthlyPoints} />
          </Box>
          <Box className="neon-rise" sx={{ animationDelay: '0.12s' }}>
            <PointsHistory />
          </Box>
        </Box>
      )}
    </AppShell>
  );
}

export default Dashboard;
