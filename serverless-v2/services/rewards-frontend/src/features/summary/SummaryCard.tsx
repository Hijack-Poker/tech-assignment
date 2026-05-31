import { Card, CardContent, Box, Typography, LinearProgress, Chip, Stack } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { tierColor } from '../tierMeta';
import type { DashboardSummary } from '../../api/types';

interface Props {
  summary: DashboardSummary['summary'];
}

/** Current tier, monthly points, progress toward next tier (FR-014). */
export function SummaryCard({ summary }: Props) {
  const { tier, monthlyPoints, pointsToNextTier, progressPct } = summary;
  const atMax = pointsToNextTier === 0;
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Stack direction="row" alignItems="center" gap={1}>
            <EmojiEventsIcon sx={{ color: tierColor(tier.value) }} />
            <Typography variant="h6" fontWeight={700}>
              {tier.name} Tier
            </Typography>
          </Stack>
          <Chip
            label={`${tier.multiplier}× points`}
            size="small"
            sx={{ bgcolor: tierColor(tier.value), color: '#0D1117', fontWeight: 700 }}
          />
        </Stack>

        <Typography variant="h3" fontWeight={800} aria-label="monthly points">
          {monthlyPoints.toLocaleString(undefined, { maximumFractionDigits: 1 })}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          monthly points
        </Typography>

        <Box mt={2}>
          <LinearProgress
            variant="determinate"
            value={Math.max(0, Math.min(100, progressPct))}
            aria-label="tier progress"
            sx={{ height: 10, borderRadius: 5 }}
          />
          <Typography variant="caption" color="text.secondary">
            {atMax
              ? 'Top tier reached 🎉'
              : `${pointsToNextTier.toLocaleString(undefined, { maximumFractionDigits: 1 })} points to next tier`}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default SummaryCard;
