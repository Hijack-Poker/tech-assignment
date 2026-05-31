import { Card, CardContent, Typography, Stack, Box } from '@mui/material';
import { useGetTimelineQuery } from '../../api/rewardsApi';
import { tierColor, tierName } from '../tierMeta';

/** Tier progression across the last 6 months (FR-017). */
export function TierTimeline() {
  const { data, isLoading } = useGetTimelineQuery();

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Tier Timeline
        </Typography>
        {isLoading && <Typography color="text.secondary">Loading…</Typography>}
        <Stack direction="row" spacing={1} justifyContent="space-between">
          {(data ?? []).map((m) => (
            <Box key={m.monthKey} textAlign="center" flex={1}>
              <Box
                sx={{
                  height: 48,
                  borderRadius: 1,
                  bgcolor: tierColor(m.tier),
                  opacity: m.tier ? 1 : 0.25,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0D1117',
                  fontWeight: 700,
                  fontSize: 12,
                }}
                title={`${m.name ?? 'No activity'} — ${m.monthlyPoints} pts`}
              >
                {m.tier ? tierName(m.tier)[0] : '·'}
              </Box>
              <Typography variant="caption" color="text.secondary">
                {m.monthKey.slice(5)}
              </Typography>
            </Box>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default TierTimeline;
