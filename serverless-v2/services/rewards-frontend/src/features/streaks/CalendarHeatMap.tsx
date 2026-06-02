import { Card, CardContent, Typography, Box, Tooltip, Stack } from '@mui/material';
import { useGetStreakCalendarQuery } from '../../api/rewardsApi';
import { ACTIVITY_COLOR, ACTIVITY_LABEL } from './streakColors';
import type { StreakActivity } from '../../api/types';

const LEGEND: StreakActivity[] = ['none', 'login_only', 'played', 'freeze', 'broken'];

/** 30-day activity heat map (FR-017). */
export function CalendarHeatMap() {
  const { data, isLoading } = useGetStreakCalendarQuery();

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Activity {data ? `— ${data.month}` : ''}
        </Typography>
        {isLoading && <Typography color="text.secondary">Loading…</Typography>}
        <Box display="flex" flexWrap="wrap" gap={0.75} aria-label="activity heat map">
          {(data?.days ?? []).map((d) => (
            <Tooltip key={d.date} title={`${d.date}: ${ACTIVITY_LABEL[d.activity]}`}>
              <Box
                sx={{ width: 22, height: 22, borderRadius: '4px', bgcolor: ACTIVITY_COLOR[d.activity] }}
                data-activity={d.activity}
              />
            </Tooltip>
          ))}
        </Box>
        <Stack direction="row" spacing={1.5} mt={1.5} flexWrap="wrap">
          {LEGEND.map((a) => (
            <Stack key={a} direction="row" alignItems="center" spacing={0.5}>
              <Box sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: ACTIVITY_COLOR[a] }} />
              <Typography variant="caption" color="text.secondary">
                {ACTIVITY_LABEL[a]}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default CalendarHeatMap;
