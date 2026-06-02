import { Card, CardContent, Typography, LinearProgress, Box, Stack } from '@mui/material';
import type { StreakState, MilestoneInfo } from '../../api/types';

function Row({ label, current, milestone }: { label: string; current: number; milestone: MilestoneInfo | null }) {
  if (!milestone) {
    return (
      <Box>
        <Typography variant="body2" fontWeight={600}>
          {label}: all milestones reached 🎉
        </Typography>
      </Box>
    );
  }
  const start = milestone.days - milestone.daysRemaining; // current streak
  const pct = Math.min(100, Math.round((start / milestone.days) * 100));
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between">
        <Typography variant="body2" fontWeight={600}>
          {label} → {milestone.days}-day ({milestone.reward} pts)
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {milestone.daysRemaining} day{milestone.daysRemaining === 1 ? '' : 's'} to go
        </Typography>
      </Stack>
      <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 4, mt: 0.5 }} aria-label={`${label} milestone progress`} />
    </Box>
  );
}

/** Progress to the next login/play milestone (FR-018). */
export function MilestoneProgress({ state }: { state: StreakState }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Next Milestones
        </Typography>
        <Stack spacing={2}>
          <Row label="Login" current={state.loginStreak} milestone={state.nextLoginMilestone} />
          <Row label="Play" current={state.playStreak} milestone={state.nextPlayMilestone} />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default MilestoneProgress;
