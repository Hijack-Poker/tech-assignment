import { Card, CardContent, Box, Stack, Typography } from '@mui/material';
import AdjustIcon from '@mui/icons-material/Adjust';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import StyleIcon from '@mui/icons-material/Style';
import type { ReactNode } from 'react';
import { neon } from '../../theme/neonTokens';
import ProgressBar from '../../components/ProgressBar';
import type { StreakState, MilestoneInfo } from '../../api/types';

function Row({
  label,
  icon,
  tint,
  milestone,
  gradient,
}: {
  label: string;
  icon: ReactNode;
  tint: string;
  milestone: MilestoneInfo | null;
  gradient: 'flame' | 'indigo';
}) {
  if (!milestone) {
    return (
      <Typography variant="body2" sx={{ color: neon.inkMute }}>
        {label}: all milestones reached 🎉
      </Typography>
    );
  }
  const current = milestone.days - milestone.daysRemaining;
  const pct = milestone.days > 0 ? Math.min(100, (current / milestone.days) * 100) : 0;
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: '8px',
              display: 'grid',
              placeItems: 'center',
              color: gradient === 'flame' ? neon.flameBright : '#9aa6ff',
              backgroundColor: tint,
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
          <Typography sx={{ fontSize: 14, whiteSpace: 'nowrap' }}>
            {label} → {milestone.days}-day · {milestone.reward} pts
          </Typography>
        </Stack>
        <Typography sx={{ fontSize: 13, color: neon.inkMute, whiteSpace: 'nowrap' }}>
          {milestone.daysRemaining} day{milestone.daysRemaining === 1 ? '' : 's'} to go
        </Typography>
      </Stack>
      <ProgressBar pct={pct} gradient={gradient} ariaLabel={`${label} milestone progress`} />
    </Box>
  );
}

/** Progress to the next login/play milestone (spec FR-011). */
export function NextMilestones({ state }: { state: StreakState }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: '26px' }}>
        <Stack direction="row" alignItems="center" gap={1} mb={2.5}>
          <AdjustIcon sx={{ color: neon.accent, fontSize: 20 }} />
          <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 600, fontSize: 18 }}>
            Next Milestones
          </Typography>
        </Stack>
        <Stack spacing={2.5}>
          <Row
            label="Login"
            icon={<LocalFireDepartmentIcon sx={{ fontSize: 16 }} />}
            tint="rgba(255,72,196,0.14)"
            milestone={state.nextLoginMilestone}
            gradient="flame"
          />
          <Row
            label="Play"
            icon={<StyleIcon sx={{ fontSize: 16 }} />}
            tint="rgba(123,92,255,0.16)"
            milestone={state.nextPlayMilestone}
            gradient="indigo"
          />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default NextMilestones;
