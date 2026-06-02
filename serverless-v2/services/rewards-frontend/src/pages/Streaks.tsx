import { Container, Typography, Box, Grid, Button, Alert, CircularProgress, Stack, Snackbar } from '@mui/material';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { useGetStreaksQuery, useCheckInMutation } from '../api/rewardsApi';
import StreakSummary from '../features/streaks/StreakSummary';
import MilestoneProgress from '../features/streaks/MilestoneProgress';
import CalendarHeatMap from '../features/streaks/CalendarHeatMap';
import FreezePanel from '../features/streaks/FreezePanel';
import StreakRewardLog from '../features/streaks/StreakRewardLog';

function Streaks() {
  const playerId = useSelector((s: RootState) => s.auth.playerId);
  const navigate = useNavigate();
  const { data, isLoading, isError } = useGetStreaksQuery(undefined, { skip: !playerId });
  const [checkIn, { isLoading: checkingIn }] = useCheckInMutation();
  const [toast, setToast] = useState<string | null>(null);

  if (!playerId) return <Navigate to="/login" replace />;

  const handleCheckIn = async () => {
    const res = await checkIn().unwrap();
    const earned = res.rewardsEarned.map((r) => `+${r.points} (${r.milestone}-day)`).join(', ');
    setToast(res.changed ? `Checked in! Login streak ${res.loginStreak}${earned ? ` — ${earned}` : ''}` : 'Already checked in today');
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <LocalFireDepartmentIcon sx={{ fontSize: 36, color: '#FF6B35' }} />
          <Typography variant="h4" fontWeight={800}>
            Streaks
          </Typography>
        </Box>
        <Stack direction="row" gap={1}>
          <Button variant="outlined" size="small" onClick={() => navigate('/')}>
            ← Rewards
          </Button>
          <Button variant="contained" onClick={handleCheckIn} disabled={checkingIn}>
            Daily check-in
          </Button>
        </Stack>
      </Stack>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}
      {isError && <Alert severity="error">Could not load your streaks. Is the API running?</Alert>}

      {data && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <StreakSummary state={data} />
          </Grid>
          <Grid item xs={12} md={6}>
            <MilestoneProgress state={data} />
          </Grid>
          <Grid item xs={12}>
            <CalendarHeatMap />
          </Grid>
          <Grid item xs={12} md={5}>
            <FreezePanel />
          </Grid>
          <Grid item xs={12} md={7}>
            <StreakRewardLog />
          </Grid>
        </Grid>
      )}

      <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast(null)} message={toast ?? ''} />
    </Container>
  );
}

export default Streaks;
