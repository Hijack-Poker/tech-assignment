import { useState } from 'react';
import { Box, Button } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { Navigate, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { useGetStreaksQuery, useGetDashboardQuery, useCheckInMutation } from '../api/rewardsApi';
import AppShell from '../shell/AppShell';
import AppBar, { type AppView } from '../shell/AppBar';
import StreakHeroes from '../features/streaks/StreakHeroes';
import NextMilestones from '../features/streaks/NextMilestones';
import ActivityHeatmap from '../features/streaks/ActivityHeatmap';
import StreakFreezes from '../features/streaks/StreakFreezes';
import StreakRewards from '../features/streaks/StreakRewards';
import Toast, { type ToastData } from '../components/Toast';
import confetti from '../components/confetti';
import { LoadingState, ErrorState } from '../components/states';

function Streaks() {
  const playerId = useSelector((s: RootState) => s.auth.playerId);
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetStreaksQuery(undefined, { skip: !playerId });
  const { data: dashboard } = useGetDashboardQuery(undefined, { skip: !playerId });
  const [checkIn, { isLoading: checkingIn }] = useCheckInMutation();
  const [toast, setToast] = useState<ToastData | null>(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [toastSeq, setToastSeq] = useState(0);

  if (!playerId) return <Navigate to="/login" replace />;

  const showToast = (title: string, sub?: string) => {
    setToastSeq((n) => {
      const id = n + 1;
      setToast({ id, title, sub });
      return id;
    });
  };

  const handleCheckIn = async () => {
    try {
      const res = await checkIn().unwrap();
      if (res.changed) {
        setCheckedIn(true);
        confetti.fire();
        const earned = res.rewardsEarned.map((r) => `+${r.points} · ${r.milestone}-day`).join(', ');
        showToast(`Checked in! Login streak ${res.loginStreak}`, earned || undefined);
      } else {
        showToast('Already checked in today', 'Come back tomorrow to extend your streak');
      }
    } catch {
      showToast('Check-in failed', 'Please try again in a moment');
    }
  };

  const onNavigate = (view: AppView) => {
    if (view === 'rewards') navigate('/');
  };

  return (
    <AppShell>
      <AppBar
        active="streaks"
        playerId={playerId}
        unreadCount={dashboard?.unreadNotifications ?? 0}
        onNavigate={onNavigate}
        primaryAction={
          <Button
            variant="contained"
            startIcon={<CheckCircleIcon />}
            onClick={handleCheckIn}
            disabled={checkingIn}
          >
            {checkedIn ? 'Checked in' : 'Daily check-in'}
          </Button>
        }
      />

      {isLoading && <LoadingState label="Loading your streaks…" />}
      {isError && (
        <ErrorState message="Could not load your streaks. Is the API running?" onRetry={() => refetch()} />
      )}

      {data && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <Box
            className="neon-rise"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '0.9fr 1.4fr' },
              gap: '22px',
              alignItems: 'start',
            }}
          >
            <StreakHeroes state={data} />
            <NextMilestones state={data} />
          </Box>
          <Box className="neon-rise" sx={{ animationDelay: '0.06s' }}>
            <ActivityHeatmap />
          </Box>
          <Box
            className="neon-rise"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1.5fr' },
              gap: '22px',
              alignItems: 'start',
              animationDelay: '0.12s',
            }}
          >
            <StreakFreezes />
            <StreakRewards />
          </Box>
        </Box>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </AppShell>
  );
}

export default Streaks;
