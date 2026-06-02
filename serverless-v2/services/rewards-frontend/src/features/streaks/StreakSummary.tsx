import type { ReactNode } from 'react';
import { Card, CardContent, Stack, Box, Typography } from '@mui/material';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import StyleIcon from '@mui/icons-material/Style';
import type { StreakState } from '../../api/types';

function StreakStat({ icon, label, value, best, color }: { icon: ReactNode; label: string; value: number; best: number; color: string }) {
  return (
    <Box flex={1} textAlign="center">
      <Box sx={{ color }}>{icon}</Box>
      <Typography variant="h3" fontWeight={800} aria-label={`${label} streak`}>
        {value}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {label} streak
      </Typography>
      <Typography variant="caption" color="text.secondary">
        best {best}
      </Typography>
    </Box>
  );
}

/** Current login/play streaks with personal bests (FR-016). */
export function StreakSummary({ state }: { state: StreakState }) {
  return (
    <Card>
      <CardContent>
        <Stack direction="row" spacing={2} divider={<Box sx={{ width: '1px', bgcolor: 'divider' }} />}>
          <StreakStat
            icon={<LocalFireDepartmentIcon sx={{ fontSize: 36 }} />}
            label="Login"
            value={state.loginStreak}
            best={state.bestLoginStreak}
            color="#FF6B35"
          />
          <StreakStat
            icon={<StyleIcon sx={{ fontSize: 36 }} />}
            label="Play"
            value={state.playStreak}
            best={state.bestPlayStreak}
            color="#6C63FF"
          />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default StreakSummary;
