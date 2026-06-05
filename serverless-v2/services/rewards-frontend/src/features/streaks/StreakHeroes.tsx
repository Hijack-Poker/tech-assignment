import type { ReactNode } from 'react';
import { Card, CardContent, Box, Stack, Typography } from '@mui/material';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import StyleIcon from '@mui/icons-material/Style';
import { neon } from '../../theme/neonTokens';
import type { StreakState } from '../../api/types';

function Hero({
  icon,
  label,
  value,
  best,
  color,
  tint,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  best: number;
  color: string;
  tint: string;
}) {
  return (
    <Box flex={1} sx={{ textAlign: 'center', px: 3, py: '30px' }}>
      <Box
        sx={{
          width: 56,
          height: 56,
          mx: 'auto',
          mb: 1.5,
          borderRadius: '14px',
          display: 'grid',
          placeItems: 'center',
          color,
          backgroundColor: tint,
        }}
      >
        {icon}
      </Box>
      <Typography
        sx={{ fontFamily: neon.fontDisplay, fontWeight: 700, fontSize: 52, lineHeight: 1, color }}
        className="tabular"
        aria-label={`${label} streak`}
      >
        {value}
      </Typography>
      <Typography sx={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', mt: 0.5 }}>
        {label} streak
      </Typography>
      <Typography sx={{ fontSize: 12, color: neon.inkFaint }}>personal best {best}</Typography>
    </Box>
  );
}

/** Login & play streak heroes split by a divider, color-coded (spec FR-010). */
export function StreakHeroes({ state }: { state: StreakState }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
        <Stack direction="row" divider={<Box sx={{ width: '1px', backgroundColor: neon.line }} />}>
          <Hero
            icon={<LocalFireDepartmentIcon sx={{ fontSize: 28 }} />}
            label="Login"
            value={state.loginStreak}
            best={state.bestLoginStreak}
            color={neon.flameBright}
            tint="rgba(255,72,196,0.14)"
          />
          <Hero
            icon={<StyleIcon sx={{ fontSize: 28 }} />}
            label="Play"
            value={state.playStreak}
            best={state.bestPlayStreak}
            color="#9aa6ff"
            tint="rgba(123,92,255,0.16)"
          />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default StreakHeroes;
